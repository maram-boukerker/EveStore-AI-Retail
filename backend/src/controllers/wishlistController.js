const { PrismaClient } = require('@prisma/client');
const { v4: uuidv4 } = require('uuid');

const prisma = new PrismaClient();

const wishlistProductSelect = {
  id: true,
  name: true,
  slug: true,
  price: true,
  images: true,
  colors: true,
  sizes: true,
  stock: true,
  categoryId: true,
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
};

const getWishlist = async (req, res) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const items = await prisma.wishlistItem.findMany({
      where: { userId },
      include: {
        product: {
          select: wishlistProductSelect,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(items);
  } catch (error) {
    console.error('Get wishlist error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const addToWishlist = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const { productId } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!productId) {
      return res.status(400).json({ error: 'Product ID is required' });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const existingItem = await prisma.wishlistItem.findUnique({
      where: {
        userId_productId: {
          userId,
          productId,
        },
      },
    });

    if (existingItem) {
      return res.status(400).json({ error: 'Product already in wishlist' });
    }

    const item = await prisma.wishlistItem.create({
      data: {
        userId,
        productId,
        shareToken: uuidv4(),
      },
      include: {
        product: {
          select: wishlistProductSelect,
        },
      },
    });

    res.status(201).json(item);
  } catch (error) {
    console.error('Add to wishlist error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const removeFromWishlist = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const { productId } = req.params;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    await prisma.wishlistItem.deleteMany({
      where: {
        userId,
        productId,
      },
    });

    res.json({ message: 'Removed from wishlist' });
  } catch (error) {
    console.error('Remove from wishlist error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const checkWishlist = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const { productId } = req.params;

    if (!userId) {
      return res.json({ inWishlist: false });
    }

    const item = await prisma.wishlistItem.findUnique({
      where: {
        userId_productId: {
          userId,
          productId,
        },
      },
    });

    res.json({ inWishlist: !!item });
  } catch (error) {
    console.error('Check wishlist error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getSharedWishlist = async (req, res) => {
  try {
    const { token } = req.params;

    const item = await prisma.wishlistItem.findFirst({
      where: { shareToken: token },
      include: {
        product: {
          select: wishlistProductSelect,
        },
      },
    });

    if (!item) {
      return res.status(404).json({ error: 'Wishlist not found' });
    }

    const items = await prisma.wishlistItem.findMany({
      where: {
        userId: item.userId,
        shareToken: { not: null },
      },
      include: {
        product: {
          select: wishlistProductSelect,
        },
      },
    });

    res.json(items);
  } catch (error) {
    console.error('Get shared wishlist error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  checkWishlist,
  getSharedWishlist,
};
