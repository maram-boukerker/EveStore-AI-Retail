const { PrismaClient } = require('@prisma/client');
const config = require('../config');
const fs = require('fs');
const {
  calculatePromotionDiscount,
  usePromotionCode,
  validatePromotionCode,
} = require('../services/promotionService');
const {
  calculateExpectedDeliveryDate,
  calculateShipping,
  getShippingConfig,
} = require('../services/shippingService');
const { resolveProductVariantSelection } = require('../services/productVariantService');
const { createShipment } = require('../services/externalDeliveryService');
const {
  generateInvoiceForOrder,
  getInvoiceFilePath,
  loadOrderForInvoice,
} = require('../services/invoiceService');
const notificationService = require('../services/notificationService');
const { maybeSendEmail, CHANNEL } = require('../services/notificationEmailBridge');
const NT = require('../constants/notificationTypes');
const { sendEmail } = require('../utils/emailService');

const prisma = new PrismaClient();
const STAFF_ORDER_ROLES = ['admin', 'delivery_manager', 'finance_manager'];

const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());

const escapeCsvValue = (value) => {
  const stringValue = value == null ? '' : String(value);
  const escapedValue = stringValue.replace(/"/g, '""');
  return `"${escapedValue}"`;
};

const parseOptionalDate = (value) => {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getOrders = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const userRole = req.user?.role;
    const { page = 1, limit = 20, status } = req.query;
    const canViewAllOrders = STAFF_ORDER_ROLES.includes(userRole);

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const where = canViewAllOrders ? {} : userId ? { userId } : {};

    if (status) {
      where.status = status;
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  images: true,
                },
              },
              variant: true,
            },
          },
          shippingAddress: true,
          promotion: true,
          payment: true,
        },
      }),
      prisma.order.count({ where }),
    ]);

    res.json({
      data: orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / take),
      },
    });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;
    const userRole = req.user?.role;
    const canViewAllOrders = STAFF_ORDER_ROLES.includes(userRole);

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                images: true,
              },
            },
            variant: true,
          },
        },
        shippingAddress: true,
        promotion: true,
        payment: true,
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (!canViewAllOrders && order.userId && order.userId !== userId) {
      return res.status(403).json({ error: 'Not authorized to view this order' });
    }

    res.json(order);
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const createOrder = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const { items, shippingAddress, contactEmail, paymentMethod, deliveryMethod = 'standard', notes, promoCode } =
      req.body;

    if (!items || !items.length) {
      return res.status(400).json({ error: 'Order items are required' });
    }

    if (!shippingAddress) {
      return res.status(400).json({ error: 'Shipping address is required' });
    }

    if (!paymentMethod) {
      return res.status(400).json({ error: 'Payment method is required' });
    }

    if (deliveryMethod !== 'standard') {
      return res.status(400).json({ error: 'Only standard delivery is currently available.' });
    }

    const trimmedEmail = String(contactEmail || '').trim().toLowerCase();

    if (!isValidEmail(trimmedEmail)) {
      return res.status(400).json({ error: 'A valid email address is required.' });
    }

    const normalizedWilaya = String(shippingAddress.wilaya || '').trim();
    const normalizedCommune = String(shippingAddress.commune || '').trim();
    const normalizedAddressLine = String(shippingAddress.addressLine || '').trim();
    const normalizedPhone = String(shippingAddress.phone || '').trim();
    const normalizedFullName = String(shippingAddress.fullName || '').trim();

    if (
      !normalizedFullName ||
      !normalizedPhone ||
      !normalizedWilaya ||
      !normalizedCommune ||
      !normalizedAddressLine
    ) {
      return res.status(400).json({
        error: 'Full name, phone, wilaya, commune, and address line are required.',
      });
    }

    let subtotal = 0;
    const orderItems = [];
    const validatedProducts = [];

    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
        include: {
          variantRecords: {
            orderBy: [{ size: 'asc' }, { color: 'asc' }, { createdAt: 'asc' }],
          },
        },
      });

      if (!product || product.status !== 'published' || !product.isActive) {
        return res.status(400).json({ error: `Product ${item.productId} not found` });
      }

      const quantity = Math.max(1, Number(item.quantity) || 1);
      const resolvedVariant = resolveProductVariantSelection(product, {
        variantId: item.variantId,
        size: item.size,
        color: item.color,
        quantity,
      });

      if (!resolvedVariant.valid) {
        return res.status(400).json({ error: resolvedVariant.error });
      }

      subtotal += resolvedVariant.unitPrice * quantity;
      validatedProducts.push({
        id: product.id,
        variantId: resolvedVariant.variantId || null,
        quantity,
      });

      orderItems.push({
        productId: item.productId,
        variantId: resolvedVariant.variantId || null,
        variantSku: resolvedVariant.variantSku || null,
        title: typeof product.name === 'object' ? product.name.en : product.name,
        size: resolvedVariant.size,
        color: resolvedVariant.color,
        quantity,
        price: resolvedVariant.unitPrice,
      });
    }

    const shippingConfig = await getShippingConfig(prisma);
    const deliveryFee = calculateShipping(
      subtotal,
      {
        deliveryMethod,
        wilaya: normalizedWilaya,
      },
      shippingConfig
    );

    let promotion = null;
    let discountAmount = 0;

    if (promoCode) {
      const promotionValidation = await validatePromotionCode(prisma, promoCode, subtotal);

      if (!promotionValidation.valid) {
        return res.status(400).json({ error: promotionValidation.error });
      }

      promotion = promotionValidation.promotion;
      discountAmount = calculatePromotionDiscount(subtotal, promotion);
    }

    const total = Math.max(0, subtotal - discountAmount + deliveryFee);

    const orderNumber = `EVE-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const order = await prisma.$transaction(async (tx) => {
      let addressId = shippingAddress.id || null;

      if (!addressId && userId) {
        const address = await tx.address.create({
          data: {
            userId,
            label: shippingAddress.label || 'Shipping',
            fullName: normalizedFullName,
            phone: normalizedPhone,
            wilaya: normalizedWilaya,
            commune: normalizedCommune,
            addressLine: normalizedAddressLine,
            postalCode: shippingAddress.postalCode,
            isDefault: shippingAddress.isDefault || false,
          },
        });
        addressId = address.id;
      }

      for (const item of validatedProducts) {
        if (item.variantId) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: {
              stock: {
                decrement: item.quantity,
              },
            },
          });
        }

        const productWithVariants = await tx.product.findUnique({
          where: { id: item.id },
          include: {
            variantRecords: {
              select: {
                stock: true,
              },
            },
          },
        });

        if (productWithVariants) {
          const nextStock = productWithVariants.variantRecords.length
            ? productWithVariants.variantRecords.reduce(
                (sum, variant) => sum + Math.max(0, Number(variant.stock) || 0),
                0
              )
            : Math.max(0, Number(productWithVariants.stock || 0) - item.quantity);

          await tx.product.update({
            where: { id: item.id },
            data: {
              stock: nextStock,
            },
          });
        }
      }

      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          userId: userId || null,
          status: 'pending',
          subtotal,
          discountAmount,
          deliveryFee,
          total,
          promotionId: promotion?.id || null,
          paymentMethod,
          paymentStatus: 'pending',
          deliveryMethod: 'standard',
          addressId,
          notes,
          expectedDelivery: calculateExpectedDeliveryDate(shippingConfig),
          estimatedDeliveryDate: calculateExpectedDeliveryDate(shippingConfig),
          items: {
            create: orderItems,
          },
        },
        include: {
          items: true,
          shippingAddress: true,
          promotion: true,
          payment: true,
        },
      });

      await tx.payment.upsert({
        where: { orderId: createdOrder.id },
        update: {
          provider: paymentMethod === 'edahabia' ? 'chargily' : 'manual',
          method: paymentMethod,
          amount: total,
          status: paymentMethod === 'cod' ? 'pending' : 'pending',
        },
        create: {
          orderId: createdOrder.id,
          provider: paymentMethod === 'edahabia' ? 'chargily' : 'manual',
          method: paymentMethod,
          amount: total,
          status: paymentMethod === 'cod' ? 'pending' : 'pending',
        },
      });

      if (promotion) {
        await usePromotionCode(tx, promotion.code);
      }

      return tx.order.findUnique({
        where: { id: createdOrder.id },
        include: {
          items: true,
          shippingAddress: true,
          promotion: true,
          payment: true,
        },
      });
    });

    const finalizedOrder =
      paymentMethod === 'cod' ? await generateInvoiceForOrder(prisma, order.id, { force: true }) : order;

    await notificationService.notifyRole(
      'delivery_manager',
      NT.NEW_ORDER_READY,
      'New Order Placed',
      `Order #${orderNumber} was placed and is awaiting confirmation`,
      { orderId: order.id, orderNumber, total }
    );

    await notificationService.notifyRole(
      'admin',
      NT.NEW_ORDER_CREATED,
      'New Order Created',
      `New order #${orderNumber} placed`,
      { orderId: order.id, orderNumber, total }
    );

    if (paymentMethod !== 'cod') {
      await notificationService.notifyRole(
        'finance_manager',
        NT.FINANCE_PAYMENT_PENDING,
        'Payment confirmation needed',
        `Order #${orderNumber} was placed with online payment and requires payment-status follow-up.`,
        { orderId: order.id, orderNumber, total, paymentMethod, href: '/finance/payments' }
      );
    }

    if (userId) {
      const isCod = paymentMethod === 'cod';
      if (isCod) {
        await notificationService.notifyUser(
          userId,
          NT.ORDER_PLACED,
          'Order Placed',
          `Your order #${orderNumber} was received and is waiting for confirmation`,
          { orderId: order.id, orderNumber, href: `/track/${orderNumber}` }
        );
      } else {
        await notificationService.notifyUser(
          userId,
          NT.ORDER_PLACED,
          'Order Placed',
          `Your order #${orderNumber} is pending payment. Complete checkout to confirm.`,
          { orderId: order.id, orderNumber, href: `/order-confirmation?orderId=${order.id}` }
        );
      }

      try {
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (user?.email) {
          await maybeSendEmail(userId, CHANNEL.TRANSACTIONAL, () =>
            sendEmail({
              to: user.email,
              subject: isCod
                ? `Order #${orderNumber} Received - EveStore`
                : `Order #${orderNumber} — Complete payment - EveStore`,
              html: isCod
                ? `<p>Dear ${user.firstName || 'Customer'},</p>
<p>We've received your order #${orderNumber}. It is waiting for confirmation from our team.</p>
<p>Order Total: ${total.toLocaleString()} DA</p>
<p>We'll notify you when your order is confirmed and shipped.</p>
<p>Best regards,<br>EveStore Team</p>`
                : `<p>Dear ${user.firstName || 'Customer'},</p>
<p>We've received your order #${orderNumber}. Please complete payment to confirm.</p>
<p>Order Total: ${total.toLocaleString()} DA</p>
<p>Best regards,<br>EveStore Team</p>`,
            })
          );
        }
      } catch (emailError) {
        console.error('Failed to send order confirmation email:', emailError);
      }
    }

    res.status(201).json(finalizedOrder);
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    console.log('[DEBUG] updateOrderStatus called:', { id, newStatus: status });

    const existingOrder = await prisma.order.findUnique({
      where: { id },
      select: { status: true, userId: true },
    });

    if (!existingOrder) {
      console.log('[DEBUG] Order not found:', id);
      return res.status(404).json({ error: 'Order not found' });
    }

    console.log('[DEBUG] Existing order status:', existingOrder.status, 'userId:', existingOrder.userId);

    if (existingOrder.status === status) {
      console.log('[DEBUG] No status change, skipping notifications');
      const order = await prisma.order.findUnique({
        where: { id },
        include: {
          items: true,
          shippingAddress: true,
          promotion: true,
          payment: true,
        },
      });
      return res.json(order);
    }

    console.log('[DEBUG] Status change detected:', existingOrder.status, '->', status);

    const nextData = {
      status,
    };

    if (status === 'shipped') {
      nextData.shippedAt = new Date();
      nextData.externalStatus = 'shipped';
    }

    if (status === 'delivered') {
      nextData.externalStatus = 'delivered';
    }

    const order = await prisma.order.update({
      where: { id },
      data: nextData,
      include: {
        items: true,
        shippingAddress: true,
        promotion: true,
        payment: true,
      },
    });

    console.log('[DEBUG] Order updated:', order.orderNumber);

    const user = existingOrder.userId
      ? await prisma.user.findUnique({ where: { id: existingOrder.userId } })
      : null;

    if (status === 'confirmed' && existingOrder.status !== 'confirmed') {
      if (existingOrder.userId) {
        await notificationService.notifyUser(
          existingOrder.userId,
          NT.ORDER_CONFIRMED,
          'Order Confirmed',
          `Your order #${order.orderNumber} has been confirmed and is being prepared`,
          {
            orderId: order.id,
            orderNumber: order.orderNumber,
            href: `/track/${order.orderNumber}`,
          }
        );

        if (user?.email) {
          try {
            await maybeSendEmail(existingOrder.userId, CHANNEL.TRANSACTIONAL, () =>
              sendEmail({
                to: user.email,
                subject: `Order #${order.orderNumber} Confirmed - EveStore`,
                html: `<p>Dear ${user.firstName || 'Customer'},</p>
<p>Your order #${order.orderNumber} has been confirmed and is being prepared.</p>
<p>Order Total: ${order.total.toLocaleString()} DA</p>
<p>Track your order: <a href="${config.frontendUrl}/track/${order.orderNumber}">${config.frontendUrl}/track/${order.orderNumber}</a></p>
<p>Best regards,<br>EveStore Team</p>`,
              })
            );
          } catch (emailError) {
            console.error('Failed to send order confirmed email:', emailError);
          }
        }
      }

      await notificationService.notifyRole(
        'delivery_manager',
        NT.NEW_ORDER_READY,
        'Order Ready for Fulfillment',
        `Order #${order.orderNumber} is confirmed and ready for delivery`,
        { orderId: order.id, orderNumber: order.orderNumber, total: order.total }
      );
    }

    if (status === 'shipped') {
      if (existingOrder.userId) {
        console.log('[DEBUG] Sending shipped notification to user:', existingOrder.userId);
        const userNotif = await notificationService.notifyUser(
          existingOrder.userId,
          NT.ORDER_SHIPPED,
          'Order Shipped',
          `Your order #${order.orderNumber} has been shipped`,
          {
            orderId: order.id,
            orderNumber: order.orderNumber,
            trackingNumber: order.trackingNumber,
            href: `/track/${order.orderNumber}`,
          }
        );
        console.log('[DEBUG] User notification result:', userNotif);

        if (user?.email) {
          try {
            const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3002';
            await maybeSendEmail(existingOrder.userId, CHANNEL.TRANSACTIONAL, () =>
              sendEmail({
                to: user.email,
                subject: `Your Order #${order.orderNumber} Has Been Shipped - EveStore`,
                html: `<p>Dear ${user.firstName || 'Customer'},</p>
<p>Great news! Your order #${order.orderNumber} has been shipped.</p>
${order.trackingNumber ? `<p><strong>Tracking Number:</strong> ${order.trackingNumber}</p>` : ''}
<p>Track your order: <a href="${frontendUrl}/track/${order.orderNumber}">${frontendUrl}/track/${order.orderNumber}</a></p>
<p>We'll notify you once it's delivered.</p>
<p>Best regards,<br>EveStore Team</p>`,
              })
            );
            console.log('[DEBUG] Shipping email sent to:', user.email);
          } catch (emailError) {
            console.error('Failed to send shipping email:', emailError);
          }
        }
      }

      console.log('[DEBUG] Sending shipped notification to delivery_manager role');
      const dmNotif = await notificationService.notifyRole(
        'delivery_manager',
        NT.ORDER_SHIPPED,
        'Order Shipped',
        `Order #${order.orderNumber} has been shipped`,
        { orderId: order.id, orderNumber: order.orderNumber }
      );
      console.log('[DEBUG] Delivery manager notification result:', dmNotif);
    }

    if (status === 'delivered') {
      if (existingOrder.userId) {
        console.log('[DEBUG] Sending delivered notification to user:', existingOrder.userId);
        const userNotif = await notificationService.notifyUser(
          existingOrder.userId,
          NT.ORDER_DELIVERED,
          'Order Delivered',
          `Your order #${order.orderNumber} has been delivered`,
          { orderId: order.id, orderNumber: order.orderNumber, href: `/track/${order.orderNumber}` }
        );
        console.log('[DEBUG] User notification result:', userNotif);

        if (user?.email) {
          try {
            await maybeSendEmail(existingOrder.userId, CHANNEL.TRANSACTIONAL, () =>
              sendEmail({
                to: user.email,
                subject: `Your Order #${order.orderNumber} Has Been Delivered - EveStore`,
                html: `<p>Dear ${user.firstName || 'Customer'},</p>
<p>Your order #${order.orderNumber} has been delivered!</p>
<p>We hope you enjoy your purchase. Thank you for shopping with EveStore.</p>
<p>Best regards,<br>EveStore Team</p>`,
              })
            );
            console.log('[DEBUG] Delivery email sent to:', user.email);
          } catch (emailError) {
            console.error('Failed to send delivery email:', emailError);
          }
        }
      }

      console.log('[DEBUG] Sending delivered notification to delivery_manager role');
      const dmNotif = await notificationService.notifyRole(
        'delivery_manager',
        NT.ORDER_DELIVERED,
        'Delivery Completed',
        `Order #${order.orderNumber} has been delivered`,
        { orderId: order.id, orderNumber: order.orderNumber }
      );
      console.log('[DEBUG] Delivery manager notification result:', dmNotif);

      if (order.paymentMethod !== 'cod') {
        await notificationService.notifyRole(
          'finance_manager',
          NT.FINANCE_DELIVERY_PAYMENT_REVIEW,
          'Delivered order needs payment review',
          `Order #${order.orderNumber} was delivered. Confirm and update payment status if needed.`,
          {
            orderId: order.id,
            orderNumber: order.orderNumber,
            paymentMethod: order.paymentMethod,
            paymentStatus: order.paymentStatus,
            href: '/finance/payments',
          }
        );
      }
    }

    res.json(order);
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const updateOrderTracking = async (req, res) => {
  try {
    const { id } = req.params;
    const requestedProvider = String(req.body?.deliveryProvider || '').trim();
    const requestedTrackingNumber = String(req.body?.trackingNumber || '').trim();
    const requestedExternalStatus = String(req.body?.externalStatus || '').trim();

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        shippingAddress: true,
        promotion: true,
        payment: true,
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (!requestedProvider && !requestedTrackingNumber && !requestedExternalStatus) {
      return res.status(400).json({
        error: 'Delivery provider, tracking number, or external status is required.',
      });
    }

    let shipment = null;
    if (requestedProvider) {
      shipment = await createShipment({
        ...order,
        orderId: order.id,
        provider: requestedProvider,
        trackingNumber: requestedTrackingNumber || null,
      });
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        deliveryProvider: requestedProvider || order.deliveryProvider || shipment?.provider || null,
        trackingNumber:
          requestedTrackingNumber || shipment?.trackingNumber || order.trackingNumber || null,
        externalStatus:
          requestedExternalStatus ||
          shipment?.externalStatus ||
          order.externalStatus ||
          null,
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                images: true,
              },
            },
            variant: true,
          },
        },
        shippingAddress: true,
        promotion: true,
        payment: true,
      },
    });

    res.json(updatedOrder);
  } catch (error) {
    console.error('Update order tracking error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const updateOrderDelivery = async (req, res) => {
  try {
    const { id } = req.params;
    const requestedTrackingNumber = String(req.body?.trackingNumber || '').trim();
    const requestedProvider = String(req.body?.deliveryProvider || '').trim();
    const requestedExternalStatus = String(req.body?.externalStatus || '').trim();
    const parsedEstimatedDate = parseOptionalDate(req.body?.estimatedDeliveryDate);

    if (req.body?.estimatedDeliveryDate && !parsedEstimatedDate) {
      return res.status(400).json({ error: 'Estimated delivery date is invalid.' });
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                images: true,
              },
            },
            variant: true,
          },
        },
        shippingAddress: true,
        promotion: true,
        payment: true,
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    let shipment = null;
    if (requestedProvider || requestedTrackingNumber) {
      shipment = await createShipment({
        ...order,
        orderId: order.id,
        provider: requestedProvider || order.deliveryProvider || 'manual',
        trackingNumber: requestedTrackingNumber || order.trackingNumber || null,
      });
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        estimatedDeliveryDate: parsedEstimatedDate || order.estimatedDeliveryDate || null,
        trackingNumber:
          requestedTrackingNumber || shipment?.trackingNumber || order.trackingNumber || null,
        deliveryProvider:
          requestedProvider || shipment?.provider || order.deliveryProvider || null,
        externalStatus:
          requestedExternalStatus || shipment?.externalStatus || order.externalStatus || null,
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                images: true,
              },
            },
            variant: true,
          },
        },
        shippingAddress: true,
        promotion: true,
        payment: true,
      },
    });

    res.json(updatedOrder);
  } catch (error) {
    console.error('Update order delivery error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.userId && order.userId !== userId) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    if (['shipped', 'delivered'].includes(order.status)) {
      return res.status(400).json({ error: 'Cannot cancel shipped or delivered orders' });
    }

    for (const item of order.items) {
      if (item.variantId) {
        await prisma.productVariant.update({
          where: { id: item.variantId },
          data: {
            stock: {
              increment: item.quantity,
            },
          },
        });
      }

      const productWithVariants = await prisma.product.findUnique({
        where: { id: item.productId },
        include: {
          variantRecords: {
            select: {
              stock: true,
            },
          },
        },
      });

      if (productWithVariants) {
        const nextStock = productWithVariants.variantRecords.length
          ? productWithVariants.variantRecords.reduce(
              (sum, variant) => sum + Math.max(0, Number(variant.stock) || 0),
              0
            )
          : Math.max(0, Number(productWithVariants.stock || 0) + item.quantity);

        await prisma.product.update({
          where: { id: item.productId },
          data: {
            stock: nextStock,
          },
        });
      }
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: { status: 'cancelled' },
      include: {
        items: true,
        shippingAddress: true,
        promotion: true,
        payment: true,
      },
    });

    res.json(updatedOrder);
  } catch (error) {
    console.error('Cancel order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const refundOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { refundAmount, refundReason } = req.body;

    const order = await prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const amount = refundAmount ? parseInt(refundAmount) : order.total;

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        paymentStatus: 'refunded',
        refundAmount: amount,
        refundReason,
        refundedAt: new Date(),
      },
      include: {
        items: true,
        shippingAddress: true,
        promotion: true,
        payment: true,
      },
    });

    res.json(updatedOrder);
  } catch (error) {
    console.error('Refund order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const downloadOrderInvoice = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;
    const userRole = req.user?.role;
    const canViewAllOrders = STAFF_ORDER_ROLES.includes(userRole) || userRole === 'admin';

    const order = await loadOrderForInvoice(prisma, id);

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (!canViewAllOrders && order.userId && order.userId !== userId) {
      return res.status(403).json({ error: 'Not authorized to view this invoice' });
    }

    if (order.paymentMethod !== 'cod' && !['validated', 'paid'].includes(order.paymentStatus)) {
      return res.status(400).json({ error: 'Invoice is available after payment confirmation.' });
    }

    const refreshedOrder = await generateInvoiceForOrder(prisma, order.id);
    const filePath = getInvoiceFilePath(refreshedOrder.orderNumber);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Invoice file not found.' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="invoice-${refreshedOrder.orderNumber}.pdf"`
    );

    return res.sendFile(filePath);
  } catch (error) {
    console.error('Download invoice error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const exportOrders = async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        shippingAddress: true,
        payment: true,
      },
    });

    const header = [
      'orderId',
      'orderReference',
      'customerName',
      'customerEmail',
      'phone',
      'wilaya',
      'commune',
      'addressLine',
      'status',
      'paymentMethod',
      'paymentStatus',
      'deliveryFee',
      'discountAmount',
      'total',
      'trackingNumber',
      'deliveryProvider',
      'externalStatus',
      'estimatedDeliveryDate',
      'expectedDelivery',
      'createdAt',
    ];

    const rows = orders.map((order) => {
      const customerName =
        order.shippingAddress?.fullName ||
        [order.user?.firstName, order.user?.lastName].filter(Boolean).join(' ').trim();

      return [
        order.id,
        order.orderNumber || order.id,
        customerName,
        order.user?.email || '',
        order.shippingAddress?.phone || '',
        order.shippingAddress?.wilaya || '',
        order.shippingAddress?.commune || '',
        order.shippingAddress?.addressLine || '',
        order.status,
        order.paymentMethod,
        order.paymentStatus,
        order.deliveryFee,
        order.discountAmount,
        order.total,
        order.trackingNumber || '',
        order.deliveryProvider || '',
        order.externalStatus || '',
        order.estimatedDeliveryDate ? order.estimatedDeliveryDate.toISOString() : '',
        order.expectedDelivery ? order.expectedDelivery.toISOString() : '',
        order.createdAt.toISOString(),
      ]
        .map(escapeCsvValue)
        .join(',');
    });

    const csv = [header.map(escapeCsvValue).join(','), ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="orders_export_${new Date().toISOString().slice(0, 10)}.csv"`
    );
    res.send(csv);
  } catch (error) {
    console.error('Export orders error:', error);
    res.status(500).json({ error: 'Failed to export orders' });
  }
};

module.exports = {
  getOrders,
  getOrderById,
  createOrder,
  exportOrders,
  downloadOrderInvoice,
  updateOrderStatus,
  updateOrderDelivery,
  updateOrderTracking,
  cancelOrder,
  refundOrder,
};
