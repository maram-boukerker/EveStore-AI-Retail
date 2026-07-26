const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const INVOICE_DIRECTORY = path.resolve(__dirname, '../../storage/invoices');

const formatMoney = (value) => `${Number(value || 0).toLocaleString()} DA`;

const ensureInvoiceDirectory = async () => {
  await fs.promises.mkdir(INVOICE_DIRECTORY, { recursive: true });
};

const getInvoiceFilePath = (orderNumber) =>
  path.join(INVOICE_DIRECTORY, `invoice-${orderNumber}.pdf`);

const loadOrderForInvoice = async (prisma, orderId) =>
  prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          product: {
            select: {
              name: true,
            },
          },
          variant: true,
        },
      },
      shippingAddress: true,
      user: true,
      promotion: true,
      payment: true,
    },
  });

const writeInvoicePdf = async (order) => {
  await ensureInvoiceDirectory();
  const filePath = getInvoiceFilePath(order.orderNumber);

  await new Promise((resolve, reject) => {
    const document = new PDFDocument({ margin: 50 });
    const stream = fs.createWriteStream(filePath);

    stream.on('finish', resolve);
    stream.on('error', reject);
    document.on('error', reject);

    document.pipe(stream);

    document.fontSize(22).text('EveStore Invoice', { align: 'center' });
    document.moveDown();
    document.fontSize(11);
    document.text(`Invoice for order: ${order.orderNumber}`);
    document.text(`Created at: ${new Date(order.createdAt).toLocaleString('en-GB')}`);
    document.text(`Payment method: ${order.paymentMethod}`);
    document.text(`Payment status: ${order.paymentStatus}`);
    document.text(`Order status: ${order.status}`);
    document.moveDown();

    document.fontSize(14).text('Customer');
    document.fontSize(11);
    document.text(
      order.shippingAddress?.fullName ||
        `${order.user?.firstName || ''} ${order.user?.lastName || ''}`.trim() ||
        order.user?.email ||
        'Guest customer'
    );
    if (order.user?.email) {
      document.text(order.user.email);
    }
    if (order.shippingAddress?.phone) {
      document.text(order.shippingAddress.phone);
    }
    if (order.shippingAddress) {
      document.text(
        `${order.shippingAddress.addressLine}, ${order.shippingAddress.commune}, ${order.shippingAddress.wilaya}`
      );
      if (order.shippingAddress.postalCode) {
        document.text(order.shippingAddress.postalCode);
      }
    }

    document.moveDown();
    document.fontSize(14).text('Items');
    document.moveDown(0.5);
    document.fontSize(11);

    order.items.forEach((item) => {
      const variantParts = [item.variantSku, item.size, item.color].filter(Boolean).join(' / ');
      const lineLabel = variantParts ? `${item.title} (${variantParts})` : item.title;
      document.text(`${lineLabel} x${item.quantity}`, { continued: true });
      document.text(formatMoney(item.price * item.quantity), { align: 'right' });
    });

    document.moveDown();
    document.text(`Subtotal: ${formatMoney(order.subtotal)}`);
    document.text(`Shipping: ${formatMoney(order.deliveryFee)}`);
    document.text(`Discount: -${formatMoney(order.discountAmount)}`);
    document.font('Helvetica-Bold').text(`Total: ${formatMoney(order.total)}`);
    document.font('Helvetica');

    if (order.promotion?.code) {
      document.moveDown(0.5);
      document.text(`Promotion applied: ${order.promotion.code}`);
    }

    document.moveDown(2);
    document.text('Thank you for shopping with EveStore.', { align: 'center' });

    document.end();
  });

  return filePath;
};

const generateInvoiceForOrder = async (prisma, orderId, { force = false } = {}) => {
  const order = await loadOrderForInvoice(prisma, orderId);

  if (!order) {
    throw new Error('Order not found for invoice generation.');
  }

  const filePath = getInvoiceFilePath(order.orderNumber);
  const invoiceUrl = `/api/orders/${order.id}/invoice`;

  if (!force && fs.existsSync(filePath) && order.invoiceUrl) {
    return order;
  }

  await writeInvoicePdf(order);

  return prisma.order.update({
    where: { id: order.id },
    data: {
      invoiceUrl,
      invoiceGeneratedAt: new Date(),
    },
    include: {
      items: true,
      shippingAddress: true,
      promotion: true,
      payment: true,
    },
  });
};

module.exports = {
  INVOICE_DIRECTORY,
  getInvoiceFilePath,
  loadOrderForInvoice,
  generateInvoiceForOrder,
};
