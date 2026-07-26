const fs = require('fs');
const { PrismaClient } = require('@prisma/client');
const { runAiTryOn, hasUsableProductImageForTryOn } = require('../services/aiTryOnService');
const {
  productNeedsCloudinaryForTryOn,
} = require('../services/garmentImageForProvider');
const { isCloudinaryConfigured } = require('../utils/cloudinary');

const prisma = new PrismaClient();

const cleanupUploadedFile = async (filePath = '') => {
  if (!filePath) {
    return;
  }

  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      console.warn('Failed to remove temporary AI try-on upload:', error.message);
    }
  }
};

const createTryOn = async (req, res) => {
  let attempt = null;
  try {
    const { productId, image } = req.body;

    if (!productId) {
      return res.status(400).json({ error: 'Product ID is required' });
    }

    if (!req.file && !(typeof image === 'string' && image.trim())) {
      return res.status(400).json({ error: 'Please upload a photo to continue' });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        aiTryOnEnabled: true,
        aiTryOnProvider: true,
        aiTryOnEndpoint: true,
        images: true,
      },
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    if (!product.aiTryOnEnabled) {
      return res.status(400).json({ error: 'AI Try-On is not enabled for this product' });
    }

    if (!hasUsableProductImageForTryOn(product)) {
      return res.status(422).json({
        error: 'This product is missing a usable image for AI Try-On. Please ask the AR manager to update product imagery.',
        retryGuidance: 'Try another AR-enabled product for now.',
      });
    }

    if (productNeedsCloudinaryForTryOn(product) && !isCloudinaryConfigured()) {
      return res.status(422).json({
        error: 'AI Try-On needs Cloudinary or another direct public image URL for garment images.',
        code: 'AI_GARMENT_IMAGE_NOT_PUBLIC',
        retryGuidance:
          'Configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET on the backend, or use a product image already hosted on Cloudinary.',
      });
    }

    if (req.user?.userId) {
      attempt = await prisma.aiTryOn.create({
        data: {
          userId: req.user.userId,
          productId: product.id,
          originalImage: req.file?.filename || (typeof image === 'string' ? image.slice(0, 300) : 'uploaded_image'),
          provider: String(product.aiTryOnProvider || 'fashn').toLowerCase(),
          status: 'pending',
        },
      });
    }

    const result = await runAiTryOn({
      product,
      uploadedFilePath: req.file?.path,
      fallbackImage: image,
    });

    if (attempt) {
      await prisma.aiTryOn.update({
        where: { id: attempt.id },
        data: {
          generatedImage: result.imageUrl,
          status: 'completed',
          completedAt: new Date(),
          error: null,
          provider: result.provider,
        },
      });
    }

    return res.json(result);
  } catch (error) {
    console.error('AI try-on error:', error);
    if (attempt) {
      await prisma.aiTryOn.update({
        where: { id: attempt.id },
        data: {
          status: 'failed',
          completedAt: new Date(),
          error: String(error?.message || 'AI try-on request failed').slice(0, 500),
        },
      });
    }
    const statusCode = Number(error?.statusCode) || 500;
    const friendlyMessage =
      statusCode >= 500
        ? 'AI Try-On could not generate the result right now. Please retry with another photo in a moment.'
        : error?.message || 'Failed to process AI try-on request';
    return res.status(statusCode).json({
      error: friendlyMessage,
      code: error?.code || undefined,
      retryGuidance: 'Use a clear front-facing photo with good lighting, then try again.',
    });
  } finally {
    await cleanupUploadedFile(req.file?.path);
  }
};

module.exports = {
  createTryOn,
};
