const { PrismaClient } = require("@prisma/client");
const {
  calculatePromotionDiscount,
  validatePromotionCode,
} = require("../services/promotionService");
const {
  resolveProductVariantSelection,
  uniqueOptions,
} = require("../services/productVariantService");

const prisma = new PrismaClient();

const productCartSelect = {
  id: true,
  name: true,
  slug: true,
  price: true,
  compareAtPrice: true,
  images: true,
  stock: true,
  sizes: true,
  colors: true,
  variants: true,
  status: true,
  isActive: true,
  sku: true,
  variantRecords: {
    orderBy: [{ size: "asc" }, { color: "asc" }, { createdAt: "asc" }],
  },
};

const normalizeOptionValue = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

const optionEquals = (left, right) => normalizeOptionValue(left) === normalizeOptionValue(right);

const normalizeOptionList = (value) =>
  Array.isArray(value)
    ? value.map((entry) => (typeof entry === "string" ? entry.trim() : "")).filter(Boolean)
    : [];

const localizeProductName = (value) => {
  if (typeof value === "string") {
    return value;
  }

  if (value && typeof value === "object") {
    return value.en || value.ar || value.fr || Object.values(value).find(Boolean) || "Product";
  }

  return "Product";
};

const formatCartItem = (item) => {
  const product = item.product;
  const resolvedVariant = product
    ? resolveProductVariantSelection(product, {
        variantId: item.variantId,
        size: item.size,
        color: item.color,
        quantity: item.quantity,
      })
    : null;

  const unitPrice = resolvedVariant?.valid ? resolvedVariant.unitPrice : Number(product?.price) || 0;
  const compareAtPrice =
    resolvedVariant?.valid && Number.isFinite(resolvedVariant.compareAtPrice)
      ? resolvedVariant.compareAtPrice
      : Number(product?.compareAtPrice) || null;
  const sizes = resolvedVariant?.availableSizes?.length
    ? resolvedVariant.availableSizes
    : uniqueOptions(product?.sizes || []);
  const colors = resolvedVariant?.availableColors?.length
    ? resolvedVariant.availableColors
    : uniqueOptions(product?.colors || []);

  return {
    id: item.id,
    productId: item.productId,
    variantId: resolvedVariant?.valid ? resolvedVariant.variantId : item.variantId,
    variantSku: resolvedVariant?.valid ? resolvedVariant.variantSku : item.variant?.sku || null,
    quantity: item.quantity,
    size: resolvedVariant?.valid ? resolvedVariant.size : item.size,
    color: resolvedVariant?.valid ? resolvedVariant.color : item.color,
    unitPrice,
    compareAtPrice,
    lineTotal: unitPrice * item.quantity,
    product: product
      ? {
          id: product.id,
          name: localizeProductName(product.name),
          slug: product.slug,
          price: Number(product.price) || 0,
          compareAtPrice: Number(product.compareAtPrice) || null,
          image:
            (resolvedVariant?.valid && resolvedVariant.images?.[0]) ||
            product.images?.[0] ||
            "",
          images:
            resolvedVariant?.valid && resolvedVariant.images?.length
              ? resolvedVariant.images
              : Array.isArray(product.images)
                ? product.images
                : [],
          stock: resolvedVariant?.valid ? resolvedVariant.stock : Number(product.stock) || 0,
          sizes,
          colors,
          variants: resolvedVariant?.variants || [],
          sku: product.sku || null,
          status: product.status,
        }
      : null,
  };
};

const formatCart = (cart) => {
  const items = Array.isArray(cart?.items) ? cart.items.map(formatCartItem) : [];

  return {
    id: cart.id,
    userId: cart.userId,
    items,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + item.lineTotal, 0),
  };
};

const loadUserCart = async (userId) =>
  prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        include: {
          product: {
            select: productCartSelect,
          },
          variant: true,
        },
      },
    },
  });

const getCart = async (req, res) => {
  try {
    const userId = req.user.userId;
    let cart = await loadUserCart(userId);

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId },
        include: {
          items: {
            include: {
              product: {
                select: productCartSelect,
              },
              variant: true,
            },
          },
        },
      });
    }

    res.json({ data: formatCart(cart) });
  } catch (error) {
    console.error("Get cart error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const addItem = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { productId, quantity = 1, size, color, variantId } = req.body;

    if (!productId) {
      return res.status(400).json({ error: "Product ID is required" });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: productCartSelect,
    });

    if (!product || product.status !== "published" || !product.isActive) {
      return res.status(404).json({ error: "Product not found" });
    }

    const requestedQuantity = Math.max(1, Number(quantity) || 1);
    const resolvedVariant = resolveProductVariantSelection(product, {
      variantId,
      size,
      color,
      quantity: requestedQuantity,
    });

    if (!resolvedVariant.valid) {
      return res.status(400).json({ error: resolvedVariant.error });
    }

    let cart = await prisma.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId },
      });
    }

    const existingItem = await prisma.cartItem.findFirst({
      where: {
        cartId: cart.id,
        productId,
        size: resolvedVariant.size || null,
        color: resolvedVariant.color || null,
      },
    });

    let cartItem;
    if (existingItem) {
      const newQuantity = existingItem.quantity + requestedQuantity;
      const mergedVariant = resolveProductVariantSelection(product, {
        variantId: resolvedVariant.variantId,
        size: resolvedVariant.size,
        color: resolvedVariant.color,
        quantity: newQuantity,
      });

      if (!mergedVariant.valid) {
        return res.status(400).json({ error: mergedVariant.error });
      }

      cartItem = await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: {
          quantity: newQuantity,
          variantId: mergedVariant.variantId || null,
        },
      });
    } else {
      cartItem = await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          variantId: resolvedVariant.variantId || null,
          quantity: requestedQuantity,
          size: resolvedVariant.size || null,
          color: resolvedVariant.color || null,
        },
      });
    }

    const updatedCart = await loadUserCart(userId);
    const formattedCart = formatCart(updatedCart);
    const formattedItem = formattedCart.items.find((entry) => entry.id === cartItem.id);

    res.status(201).json({
      data: {
        id: formattedItem?.id || cartItem.id,
        productId: formattedItem?.productId || cartItem.productId,
        variantId: formattedItem?.variantId || cartItem.variantId || null,
        quantity: formattedItem?.quantity || cartItem.quantity,
        size: formattedItem?.size || cartItem.size,
        color: formattedItem?.color || cartItem.color,
        unitPrice: formattedItem?.unitPrice || resolvedVariant.unitPrice,
        product: formattedItem?.product || null,
        cart: {
          itemCount: formattedCart.itemCount,
          subtotal: formattedCart.subtotal,
        },
      },
    });
  } catch (error) {
    console.error("Add to cart error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const updateItem = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    const { quantity, size, color, variantId } = req.body;

    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: { items: true },
    });

    if (!cart) {
      return res.status(404).json({ error: "Cart not found" });
    }

    const cartItem = cart.items.find((item) => item.id === id);
    if (!cartItem) {
      return res.status(404).json({ error: "Cart item not found" });
    }

    const product = await prisma.product.findUnique({
      where: { id: cartItem.productId },
      select: productCartSelect,
    });

    if (!product || product.status !== "published" || !product.isActive) {
      return res.status(404).json({ error: "Product not found" });
    }

    const newQuantity = quantity !== undefined ? Math.max(1, Number(quantity) || 1) : cartItem.quantity;
    const resolvedVariant = resolveProductVariantSelection(product, {
      variantId: variantId !== undefined ? variantId : cartItem.variantId,
      size: size !== undefined ? size : cartItem.size,
      color: color !== undefined ? color : cartItem.color,
      quantity: newQuantity,
    });

    if (!resolvedVariant.valid) {
      return res.status(400).json({ error: resolvedVariant.error });
    }

    const conflictingItem = cart.items.find((item) => {
      if (item.id === id || item.productId !== cartItem.productId) {
        return false;
      }

      const sameSize = optionEquals(item.size || "", resolvedVariant.size || "");
      const sameColor = optionEquals(item.color || "", resolvedVariant.color || "");
      return sameSize && sameColor;
    });

    if (conflictingItem) {
      const mergedQuantity = conflictingItem.quantity + newQuantity;
      const mergedVariant = resolveProductVariantSelection(product, {
        variantId: resolvedVariant.variantId,
        size: resolvedVariant.size,
        color: resolvedVariant.color,
        quantity: mergedQuantity,
      });

      if (!mergedVariant.valid) {
        return res.status(400).json({ error: mergedVariant.error });
      }

      await prisma.$transaction([
        prisma.cartItem.update({
          where: { id: conflictingItem.id },
          data: {
            quantity: mergedQuantity,
            variantId: mergedVariant.variantId || null,
          },
        }),
        prisma.cartItem.delete({
          where: { id },
        }),
      ]);
    } else {
      await prisma.cartItem.update({
        where: { id },
        data: {
          quantity: newQuantity,
          variantId: resolvedVariant.variantId || null,
          size: resolvedVariant.size || null,
          color: resolvedVariant.color || null,
        },
      });
    }

    const refreshedCart = await loadUserCart(userId);
    res.json({ data: formatCart(refreshedCart) });
  } catch (error) {
    console.error("Update cart item error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const removeItem = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: { items: true },
    });

    if (!cart) {
      return res.status(404).json({ error: "Cart not found" });
    }

    const cartItem = cart.items.find((item) => item.id === id);
    if (!cartItem) {
      return res.status(404).json({ error: "Cart item not found" });
    }

    await prisma.cartItem.delete({
      where: { id },
    });

    res.json({ message: "Item removed from cart" });
  } catch (error) {
    console.error("Remove cart item error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const clearCart = async (req, res) => {
  try {
    const userId = req.user.userId;

    const cart = await prisma.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      return res.status(404).json({ error: "Cart not found" });
    }

    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id },
    });

    res.json({ message: "Cart cleared" });
  } catch (error) {
    console.error("Clear cart error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const validatePromo = async (req, res) => {
  try {
    const { promoCode, subtotal = 0 } = req.body;

    const validation = await validatePromotionCode(prisma, promoCode, Number(subtotal) || 0);

    if (!validation.valid) {
      return res.status(200).json({
        valid: false,
        message: validation.error,
      });
    }

    const discountAmount = calculatePromotionDiscount(subtotal, validation.promotion);
    const promotionType = validation.promotion.type;
    const newSubtotal = Math.max(0, (Number(subtotal) || 0) - discountAmount);

    res.json({
      valid: true,
      promoCode: validation.promotion.code,
      promotionId: validation.promotion.id,
      promotionType,
      promotionValue: validation.promotion.value,
      discountAmount,
      newSubtotal,
      message: "Promo applied",
    });
  } catch (error) {
    console.error("Validate promo error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = {
  addItem,
  clearCart,
  getCart,
  removeItem,
  updateItem,
  validatePromo,
};
