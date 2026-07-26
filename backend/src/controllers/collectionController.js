const { PrismaClient } = require("@prisma/client");
const { resolveAssetArray, resolveAssetUrl } = require("../utils/assetUrls");

const prisma = new PrismaClient();

const normalizeNullableString = (value) => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  return String(value);
};

const slugify = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const getLocalizedName = (value) => {
  if (typeof value === "string") {
    return value;
  }

  if (value && typeof value === "object") {
    return value.en || value.fr || value.ar || Object.values(value).find(Boolean) || "Collection";
  }

  return "Collection";
};

const serializeCollection = (collection = {}) => ({
  ...collection,
  image: resolveAssetUrl(collection.image),
  products: Array.isArray(collection.products)
    ? collection.products.map((product) => ({
        ...product,
        images: resolveAssetArray(product.images),
      }))
    : collection.products,
});

const getCollections = async (req, res) => {
  try {
    const { active } = req.query;
    const canViewAll = ["admin", "catalogue_manager"].includes(req.user?.role);
    const where = {};

    if (active === "true") {
      where.isActive = true;
    } else if (active === "false") {
      where.isActive = false;
    } else if (!canViewAll) {
      where.isActive = true;
    }

    const collections = await prisma.collection.findMany({
      where,
      include: {
        products: {
          select: {
            id: true,
            name: true,
            slug: true,
            price: true,
            images: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(collections.map(serializeCollection));
  } catch (error) {
    console.error("Get collections error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const getCollectionBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    const collection = await prisma.collection.findUnique({
      where: { slug },
      include: {
        products: {
          include: {
            category: true,
          },
        },
      },
    });

    if (!collection) {
      return res.status(404).json({ error: "Collection not found" });
    }

    res.json(serializeCollection(collection));
  } catch (error) {
    console.error("Get collection error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const createCollection = async (req, res) => {
  try {
    const { name, slug, description, image, isActive, startDate, endDate } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Name is required" });
    }

    const localizedName = getLocalizedName(name);
    const nextSlug = slugify(slug || localizedName);

    if (!nextSlug) {
      return res.status(400).json({ error: "A valid slug could not be generated." });
    }

    const existingCollection = await prisma.collection.findUnique({
      where: { slug: nextSlug },
    });

    if (existingCollection) {
      return res.status(400).json({ error: "Collection with this slug already exists" });
    }

    const collection = await prisma.collection.create({
      data: {
        name,
        slug: nextSlug,
        description: description || null,
        image: normalizeNullableString(image),
        isActive: isActive === undefined ? true : Boolean(isActive),
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
      },
      include: {
        products: {
          select: {
            id: true,
            name: true,
            slug: true,
            price: true,
            images: true,
          },
        },
      },
    });

    res.status(201).json(serializeCollection(collection));
  } catch (error) {
    console.error("Create collection error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const updateCollection = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, slug, description, image, isActive, startDate, endDate } = req.body;

    const existingCollection = await prisma.collection.findUnique({
      where: { id },
    });

    if (!existingCollection) {
      return res.status(404).json({ error: "Collection not found" });
    }

    const nextSlug =
      req.body.slug !== undefined
        ? slugify(slug || getLocalizedName(name || existingCollection.name))
        : existingCollection.slug;

    if (nextSlug !== existingCollection.slug) {
      const conflictingCollection = await prisma.collection.findFirst({
        where: {
          slug: nextSlug,
          NOT: { id },
        },
      });

      if (conflictingCollection) {
        return res.status(400).json({ error: "Collection with this slug already exists" });
      }
    }

    const collection = await prisma.collection.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(slug !== undefined ? { slug: nextSlug } : {}),
        ...(description !== undefined ? { description: description || null } : {}),
        ...(image !== undefined ? { image: normalizeNullableString(image) } : {}),
        ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
        ...(startDate !== undefined ? { startDate: startDate ? new Date(startDate) : null } : {}),
        ...(endDate !== undefined ? { endDate: endDate ? new Date(endDate) : null } : {}),
      },
      include: {
        products: {
          select: {
            id: true,
            name: true,
            slug: true,
            price: true,
            images: true,
          },
        },
      },
    });

    res.json(serializeCollection(collection));
  } catch (error) {
    console.error("Update collection error:", error);
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Collection not found" });
    }
    res.status(500).json({ error: "Internal server error" });
  }
};

const deleteCollection = async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.collection.delete({
      where: { id },
    });

    res.json({ message: "Collection deleted successfully" });
  } catch (error) {
    console.error("Delete collection error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = {
  createCollection,
  deleteCollection,
  getCollectionBySlug,
  getCollections,
  updateCollection,
};
