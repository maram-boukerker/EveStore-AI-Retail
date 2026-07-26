const { PrismaClient } = require("@prisma/client");
const { resolveAssetUrl } = require("../utils/assetUrls");

const prisma = new PrismaClient();
const managerRoles = new Set(["admin", "catalogue_manager"]);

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
    return value.en || value.fr || value.ar || Object.values(value).find(Boolean) || "Category";
  }

  return "Category";
};

const normalizeCategoryName = (value) => getLocalizedName(value).trim().toLowerCase();
const canViewAllCategories = (req) => managerRoles.has(req.user?.role);
const buildArchivedSlug = (slug, id) => {
  const suffix = `${Date.now().toString(36)}-${String(id || "").slice(0, 8)}`;
  return `${slug || "category"}-archived-${suffix}`.slice(0, 120);
};

const serializeCategory = (category = {}) => ({
  ...category,
  image: resolveAssetUrl(category.image),
  parent: category.parent
    ? {
        ...category.parent,
        image: resolveAssetUrl(category.parent.image),
      }
    : category.parent,
  children: Array.isArray(category.children)
    ? category.children.map((child) => ({
        ...child,
        image: resolveAssetUrl(child.image),
      }))
    : category.children,
});

const findCategoryConflicts = async ({ slug, name, excludeId = null }) => {
  const categories = await prisma.category.findMany({
    where: {
      isActive: true,
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
    select: {
      id: true,
      slug: true,
      name: true,
    },
  });

  const normalizedName = normalizeCategoryName(name);

  return categories.reduce(
    (accumulator, category) => {
      if (!accumulator.slugConflict && category.slug === slug) {
        accumulator.slugConflict = category;
      }

      if (!accumulator.nameConflict && normalizeCategoryName(category.name) === normalizedName) {
        accumulator.nameConflict = category;
      }

      return accumulator;
    },
    { slugConflict: null, nameConflict: null }
  );
};

const releaseInactiveSlugConflict = async ({ slug, excludeId = null }) => {
  const archivedCategory = await prisma.category.findFirst({
    where: {
      slug,
      isActive: false,
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
    select: {
      id: true,
      slug: true,
    },
  });

  if (!archivedCategory) {
    return null;
  }

  return prisma.category.update({
    where: { id: archivedCategory.id },
    data: {
      slug: buildArchivedSlug(archivedCategory.slug, archivedCategory.id),
    },
  });
};

const getCategories = async (req, res) => {
  try {
    const { tree = "false", active } = req.query;
    const canViewAll = canViewAllCategories(req);
    const baseWhere = {};

    if (active === "all" && canViewAll) {
      // keep all categories visible for privileged dashboards
    } else if (active === "false" && canViewAll) {
      baseWhere.isActive = false;
    } else {
      baseWhere.isActive = true;
    }

    if (tree === "true") {
      const categories = await prisma.category.findMany({
        where: {
          ...baseWhere,
          parentId: null,
        },
        include: {
          children: {
            where: active === "all" && canViewAll ? undefined : baseWhere,
            include: {
              children: {
                where: active === "all" && canViewAll ? undefined : baseWhere,
                include: {
                  products: {
                    select: { id: true },
                  },
                },
              },
              products: {
                select: { id: true },
              },
            },
          },
          products: {
            select: { id: true },
          },
        },
      });

      return res.json(
        categories
          .sort((left, right) =>
            getLocalizedName(left.name).localeCompare(getLocalizedName(right.name))
          )
          .map(serializeCategory)
      );
    }

    const categories = await prisma.category.findMany({
      where: baseWhere,
      include: {
        parent: true,
        children: true,
        _count: {
          select: { products: true },
        },
      },
    });

    res.json(
      categories
        .sort((left, right) =>
          getLocalizedName(left.name).localeCompare(getLocalizedName(right.name))
        )
        .map(serializeCategory)
    );
  } catch (error) {
    console.error("Get categories error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const getCategoryBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const where = { slug };

    if (!canViewAllCategories(req)) {
      where.isActive = true;
    }

    const category = await prisma.category.findFirst({
      where,
      include: {
        parent: true,
        children: true,
        products: true,
      },
    });

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    res.json(serializeCategory(category));
  } catch (error) {
    console.error("Get category error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const createCategory = async (req, res) => {
  try {
    const { name, slug, image, parentId } = req.body;

    const localizedName = getLocalizedName(name);

    if (!localizedName.trim()) {
      return res.status(400).json({ error: "Category name is required" });
    }

    const nextSlug = slugify(slug || localizedName);

    if (!nextSlug) {
      return res.status(400).json({ error: "A valid slug could not be generated." });
    }

    await releaseInactiveSlugConflict({ slug: nextSlug });

    const { slugConflict, nameConflict } = await findCategoryConflicts({
      slug: nextSlug,
      name,
    });

    if (slugConflict) {
      return res.status(400).json({ error: "Category slug already exists" });
    }

    if (nameConflict) {
      return res.status(400).json({ error: "Category name already exists" });
    }

    const category = await prisma.category.create({
      data: {
        name,
        slug: nextSlug,
        image: normalizeNullableString(image),
        isActive: true,
        parentId: normalizeNullableString(parentId),
      },
      include: {
        parent: true,
        children: true,
        _count: {
          select: { products: true },
        },
      },
    });

    res.status(201).json(serializeCategory(category));
  } catch (error) {
    console.error("Create category error:", error);
    if (error.code === "P2003") {
      return res.status(400).json({ error: "Selected parent category does not exist" });
    }
    if (error.code === "P2002") {
      return res.status(400).json({ error: "Category slug already exists" });
    }
    res.status(500).json({ error: "Internal server error" });
  }
};

const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, slug, image, parentId } = req.body;

    const existingCategory = await prisma.category.findUnique({
      where: { id },
    });

    if (!existingCategory) {
      return res.status(404).json({ error: "Category not found" });
    }

    if (name !== undefined && !getLocalizedName(name).trim()) {
      return res.status(400).json({ error: "Category name is required" });
    }

    const nextSlug = Object.prototype.hasOwnProperty.call(req.body, "slug")
      ? slugify(slug || getLocalizedName(name || existingCategory.name))
      : existingCategory.slug;

    if (nextSlug !== existingCategory.slug) {
      await releaseInactiveSlugConflict({ slug: nextSlug, excludeId: id });

      const { slugConflict } = await findCategoryConflicts({
        slug: nextSlug,
        name: name || existingCategory.name,
        excludeId: id,
      });

      if (slugConflict) {
        return res.status(400).json({ error: "Category slug already exists" });
      }
    }

    if (name !== undefined) {
      const { nameConflict } = await findCategoryConflicts({
        slug: nextSlug,
        name,
        excludeId: id,
      });

      if (nameConflict) {
        return res.status(400).json({ error: "Category name already exists" });
      }
    }

    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(slug !== undefined ? { slug: nextSlug } : {}),
        ...(image !== undefined ? { image: normalizeNullableString(image) } : {}),
        ...(req.body.isActive !== undefined ? { isActive: Boolean(req.body.isActive) } : {}),
        ...(parentId !== undefined ? { parentId: normalizeNullableString(parentId) } : {}),
      },
      include: {
        parent: true,
        children: true,
        _count: {
          select: { products: true },
        },
      },
    });

    res.json(serializeCategory(category));
  } catch (error) {
    console.error("Update category error:", error);
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Category not found" });
    }
    if (error.code === "P2003") {
      return res.status(400).json({ error: "Selected parent category does not exist" });
    }
    if (error.code === "P2002") {
      return res.status(400).json({ error: "Category slug already exists" });
    }
    res.status(500).json({ error: "Internal server error" });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const wantsHardDelete =
      req.user?.role === "admin" &&
      (req.query.hard === "true" || req.query.mode === "hard");

    const existingCategory = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            children: true,
            products: true,
          },
        },
      },
    });

    if (!existingCategory) {
      return res.status(404).json({ error: "Category not found" });
    }

    if (wantsHardDelete) {
      await prisma.category.delete({
        where: { id },
      });

      return res.json({ message: "Category permanently deleted", hardDeleted: true });
    }

    if (!existingCategory.isActive) {
      return res.json({
        message: "Category already archived",
        softDeleted: true,
        category: serializeCategory(existingCategory),
      });
    }

    const category = await prisma.category.update({
      where: { id },
      data: {
        isActive: false,
        slug: buildArchivedSlug(existingCategory.slug, existingCategory.id),
      },
      include: {
        parent: true,
        children: true,
        _count: {
          select: { products: true },
        },
      },
    });

    res.json({
      message: "Category archived successfully",
      softDeleted: true,
      category: serializeCategory(category),
    });
  } catch (error) {
    console.error("Delete category error:", error);
    if (error.code === "P2003") {
      return res.status(400).json({
        error: "This category still has related records. Archive it instead of permanently deleting it.",
      });
    }
    res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = {
  createCategory,
  deleteCategory,
  getCategories,
  getCategoryBySlug,
  updateCategory,
};
