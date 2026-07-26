const { PrismaClient } = require("@prisma/client");
const { resolveProductVariantSelection } = require("../services/productVariantService");

const prisma = new PrismaClient();

const LAYER_ORDER = [
  "avatar_base",
  "bottoms",
  "dresses",
  "tops",
  "jackets",
  "shoes",
  "bags",
  "accessories",
];

const normalizeLayer = (value = "") => {
  const raw = String(value || "").trim().toLowerCase().replace(/\s+/g, "_");
  if (!raw) return "accessories";
  return LAYER_ORDER.includes(raw) ? raw : "accessories";
};

const inferLayerFromCategory = (categoryName = "", categorySlug = "") => {
  const value = `${String(categoryName || "")} ${String(categorySlug || "")}`.toLowerCase();
  if (value.includes("dress")) return "dresses";
  if (value.includes("jacket") || value.includes("coat") || value.includes("outer")) return "jackets";
  if (value.includes("shoe") || value.includes("heel") || value.includes("sneaker")) return "shoes";
  if (value.includes("bag")) return "bags";
  if (value.includes("top") || value.includes("shirt") || value.includes("blouse")) return "tops";
  if (value.includes("pant") || value.includes("jean") || value.includes("skirt") || value.includes("bottom")) {
    return "bottoms";
  }
  if (value.includes("accessor") || value.includes("jewel") || value.includes("belt") || value.includes("hat")) {
    return "accessories";
  }
  return "accessories";
};

const parseItemsInput = (items) => (Array.isArray(items) ? items : []);

const loadOutfitById = async (id, userId) =>
  prisma.outfit.findFirst({
    where: { id, userId },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              price: true,
              images: true,
              dressingRoomImage: true,
              dressingRoomAssetType: true,
              dressingRoomOverlayImage: true,
              dressingRoomUpperImage: true,
              dressingRoomLowerImage: true,
              dressingRoomAccessoryImage: true,
              dressingRoomLayer: true,
              dressingRoomPosition: true,
              dressingRoomScale: true,
              stock: true,
              status: true,
              isActive: true,
              category: { select: { id: true, name: true, slug: true } },
              variantRecords: true,
              variants: true,
              sizes: true,
              colors: true,
            },
          },
          variant: true,
        },
      },
    },
  });

const serializeOutfit = (outfit) => ({
  id: outfit.id,
  name: outfit.name,
  avatarId: outfit.avatarId,
  totalPrice: outfit.totalPrice || 0,
  previewImage: outfit.previewImage || "",
  createdAt: outfit.createdAt,
  updatedAt: outfit.updatedAt,
  items: (outfit.items || [])
    .map((item) => ({
      id: item.id,
      productId: item.productId,
      variantId: item.variantId || null,
      category: item.category || "",
      layer: item.layer || "accessories",
      position: item.position || null,
            product: item.product
        ? {
            id: item.product.id,
            name:
              typeof item.product.name === "string"
                ? item.product.name
                : item.product.name?.en || item.product.name?.fr || item.product.name?.ar || "Product",
            slug: item.product.slug,
            price: Number(item.product.price) || 0,
            image: item.product.images?.[0] || "",
            images: Array.isArray(item.product.images) ? item.product.images : [],
            category: item.product.category
              ? {
                  id: item.product.category.id,
                  slug: item.product.category.slug || "",
                  name: item.product.category.name || null,
                }
              : null,
            dressingRoomImage: item.product.dressingRoomImage || "",
            dressingRoomAssetType: item.product.dressingRoomAssetType || null,
            dressingRoomOverlayImage: item.product.dressingRoomOverlayImage || "",
            dressingRoomUpperImage: item.product.dressingRoomUpperImage || "",
            dressingRoomLowerImage: item.product.dressingRoomLowerImage || "",
            dressingRoomAccessoryImage: item.product.dressingRoomAccessoryImage || "",
            dressingRoomLayer: item.product.dressingRoomLayer || null,
            dressingRoomPosition:
              item.product.dressingRoomPosition && typeof item.product.dressingRoomPosition === "object"
                ? item.product.dressingRoomPosition
                : null,
            dressingRoomScale:
              item.product.dressingRoomScale === null || item.product.dressingRoomScale === undefined
                ? null
                : Number(item.product.dressingRoomScale),
            stock: Number(item.product.stock) || 0,
          }
        : null,
    }))
    .sort((a, b) => LAYER_ORDER.indexOf(a.layer) - LAYER_ORDER.indexOf(b.layer)),
});

const getOutfits = async (req, res) => {
  try {
    const userId = req.user.userId;
    const outfits = await prisma.outfit.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                price: true,
                images: true,
                stock: true,
                dressingRoomImage: true,
                dressingRoomAssetType: true,
                dressingRoomOverlayImage: true,
                dressingRoomUpperImage: true,
                dressingRoomLowerImage: true,
                dressingRoomAccessoryImage: true,
                dressingRoomLayer: true,
                dressingRoomPosition: true,
                dressingRoomScale: true,
                category: { select: { id: true, name: true, slug: true } },
              },
            },
          },
        },
      },
    });
    return res.json({ data: outfits.map(serializeOutfit) });
  } catch (error) {
    console.error("Get outfits error:", error);
    return res.status(500).json({ error: "Failed to fetch outfits." });
  }
};

const createOutfit = async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      name = "My Outfit",
      avatarId = "default",
      items = [],
      previewImage = null,
      totalPrice = 0,
    } = req.body || {};

    const inputItems = parseItemsInput(items);
    if (!inputItems.length) {
      return res.status(400).json({ error: "Outfit must contain at least one item." });
    }

    const productIds = [...new Set(inputItems.map((item) => item.productId).filter(Boolean))];
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, status: "published", isActive: true },
      include: { category: true },
    });
    const productMap = new Map(products.map((product) => [product.id, product]));

    const normalizedItems = [];
    for (const item of inputItems) {
      const product = productMap.get(item.productId);
      if (!product) {
        continue;
      }
      const inferredLayer = inferLayerFromCategory(product.category?.name?.en || "", product.category?.slug || "");
      normalizedItems.push({
        productId: product.id,
        variantId: item.variantId || null,
        category: item.category || product.category?.slug || "",
        layer: normalizeLayer(item.layer || inferredLayer),
        position: item.position && typeof item.position === "object" ? item.position : null,
      });
    }

    if (!normalizedItems.length) {
      return res.status(400).json({ error: "No valid products found for outfit items." });
    }

    const created = await prisma.outfit.create({
      data: {
        userId,
        name: String(name || "My Outfit").trim().slice(0, 120),
        avatarId: String(avatarId || "default").trim().slice(0, 60),
        previewImage: previewImage ? String(previewImage).slice(0, 1000) : null,
        totalPrice: Number(totalPrice) || 0,
        items: { create: normalizedItems },
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                price: true,
                images: true,
                dressingRoomImage: true,
                dressingRoomAssetType: true,
                dressingRoomOverlayImage: true,
                dressingRoomUpperImage: true,
                dressingRoomLowerImage: true,
                dressingRoomAccessoryImage: true,
                dressingRoomLayer: true,
                dressingRoomPosition: true,
                dressingRoomScale: true,
                stock: true,
                category: { select: { id: true, name: true, slug: true } },
              },
            },
          },
        },
      },
    });

    return res.status(201).json({ data: serializeOutfit(created) });
  } catch (error) {
    console.error("Create outfit error:", error);
    return res.status(500).json({ error: "Failed to create outfit." });
  }
};

const getOutfitById = async (req, res) => {
  try {
    const userId = req.user.userId;
    const outfit = await loadOutfitById(req.params.id, userId);
    if (!outfit) {
      return res.status(404).json({ error: "Outfit not found." });
    }
    return res.json({ data: serializeOutfit(outfit) });
  } catch (error) {
    console.error("Get outfit error:", error);
    return res.status(500).json({ error: "Failed to fetch outfit." });
  }
};

const updateOutfit = async (req, res) => {
  try {
    const userId = req.user.userId;
    const existing = await prisma.outfit.findFirst({
      where: { id: req.params.id, userId },
      include: { items: true },
    });
    if (!existing) {
      return res.status(404).json({ error: "Outfit not found." });
    }

    const { name, avatarId, items, previewImage, totalPrice } = req.body || {};
    const updateData = {};
    if (name !== undefined) updateData.name = String(name || "My Outfit").trim().slice(0, 120);
    if (avatarId !== undefined) updateData.avatarId = String(avatarId || "default").trim().slice(0, 60);
    if (previewImage !== undefined) updateData.previewImage = previewImage ? String(previewImage).slice(0, 1000) : null;
    if (totalPrice !== undefined) updateData.totalPrice = Number(totalPrice) || 0;

    if (items !== undefined) {
      const inputItems = parseItemsInput(items);
      const productIds = [...new Set(inputItems.map((item) => item.productId).filter(Boolean))];
      const products = await prisma.product.findMany({
        where: { id: { in: productIds }, status: "published", isActive: true },
        include: { category: true },
      });
      const productMap = new Map(products.map((product) => [product.id, product]));
      const normalizedItems = inputItems
        .map((item) => {
          const product = productMap.get(item.productId);
          if (!product) return null;
          const inferredLayer = inferLayerFromCategory(product.category?.name?.en || "", product.category?.slug || "");
          return {
            productId: product.id,
            variantId: item.variantId || null,
            category: item.category || product.category?.slug || "",
            layer: normalizeLayer(item.layer || inferredLayer),
            position: item.position && typeof item.position === "object" ? item.position : null,
          };
        })
        .filter(Boolean);

      if (!normalizedItems.length) {
        return res.status(400).json({ error: "Outfit must contain at least one valid item." });
      }

      await prisma.$transaction([
        prisma.outfitItem.deleteMany({ where: { outfitId: existing.id } }),
        prisma.outfit.update({
          where: { id: existing.id },
          data: { ...updateData, items: { create: normalizedItems } },
        }),
      ]);
    } else {
      await prisma.outfit.update({ where: { id: existing.id }, data: updateData });
    }

    const updated = await loadOutfitById(existing.id, userId);
    return res.json({ data: serializeOutfit(updated) });
  } catch (error) {
    console.error("Update outfit error:", error);
    return res.status(500).json({ error: "Failed to update outfit." });
  }
};

const deleteOutfit = async (req, res) => {
  try {
    const userId = req.user.userId;
    const existing = await prisma.outfit.findFirst({ where: { id: req.params.id, userId } });
    if (!existing) {
      return res.status(404).json({ error: "Outfit not found." });
    }
    await prisma.outfit.delete({ where: { id: existing.id } });
    return res.json({ message: "Outfit deleted." });
  } catch (error) {
    console.error("Delete outfit error:", error);
    return res.status(500).json({ error: "Failed to delete outfit." });
  }
};

const addOutfitToCart = async (req, res) => {
  try {
    const userId = req.user.userId;
    const outfit = await loadOutfitById(req.params.id, userId);
    if (!outfit) {
      return res.status(404).json({ error: "Outfit not found." });
    }

    let cart = await prisma.cart.findUnique({ where: { userId } });
    if (!cart) {
      cart = await prisma.cart.create({ data: { userId } });
    }

    const addedItems = [];
    const unavailableItems = [];

    for (const outfitItem of outfit.items || []) {
      const product = outfitItem.product;
      if (!product || product.status !== "published" || !product.isActive) {
        unavailableItems.push({
          productId: outfitItem.productId,
          name:
            typeof product?.name === "string"
              ? product.name
              : product?.name?.en || product?.name?.fr || product?.name?.ar || "Product",
          reason: "Product is unavailable.",
        });
        continue;
      }

      const resolvedVariant = resolveProductVariantSelection(product, {
        variantId: outfitItem.variantId,
        quantity: 1,
      });
      if (!resolvedVariant.valid) {
        unavailableItems.push({
          productId: outfitItem.productId,
          name:
            typeof product.name === "string"
              ? product.name
              : product.name?.en || product.name?.fr || product.name?.ar || "Product",
          reason: resolvedVariant.error || "Out of stock.",
        });
        continue;
      }

      const existingItem = await prisma.cartItem.findFirst({
        where: {
          cartId: cart.id,
          productId: product.id,
          size: resolvedVariant.size || null,
          color: resolvedVariant.color || null,
        },
      });

      if (existingItem) {
        const mergedVariant = resolveProductVariantSelection(product, {
          variantId: resolvedVariant.variantId,
          size: resolvedVariant.size,
          color: resolvedVariant.color,
          quantity: 1,
        });
        if (!mergedVariant.valid) {
          unavailableItems.push({
            productId: product.id,
            name:
              typeof product.name === "string"
                ? product.name
                : product.name?.en || product.name?.fr || product.name?.ar || "Product",
            reason: mergedVariant.error || "Not enough stock.",
          });
          continue;
        }
        await prisma.cartItem.update({
          where: { id: existingItem.id },
          data: {
            quantity: 1,
            variantId: mergedVariant.variantId || null,
            size: mergedVariant.size || null,
            color: mergedVariant.color || null,
          },
        });
      } else {
        await prisma.cartItem.create({
          data: {
            cartId: cart.id,
            productId: product.id,
            variantId: resolvedVariant.variantId || null,
            quantity: 1,
            size: resolvedVariant.size || null,
            color: resolvedVariant.color || null,
          },
        });
      }

      addedItems.push({
        productId: product.id,
        name:
          typeof product.name === "string"
            ? product.name
            : product.name?.en || product.name?.fr || product.name?.ar || "Product",
      });
    }

    return res.json({
      data: {
        outfitId: outfit.id,
        addedItems,
        unavailableItems,
      },
    });
  } catch (error) {
    console.error("Add outfit to cart error:", error);
    return res.status(500).json({ error: "Failed to add outfit to cart." });
  }
};

module.exports = {
  getOutfits,
  createOutfit,
  getOutfitById,
  updateOutfit,
  deleteOutfit,
  addOutfitToCart,
};
