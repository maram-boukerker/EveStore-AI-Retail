require('dotenv').config();

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const DEFAULT_AR_MODEL_URL = '/images/AqnrpagIw5Nzg13H1O4l8_model.glb';
const DEFAULT_GLASSES_MODEL_URL = '/images/glasses3d.glb';
const DEFAULT_REALTIME_URL = 'https://mywebar.com/pi/879765';

const getLocalizedName = (value) => {
  if (!value) {
    return '';
  }

  if (typeof value === 'string') {
    return value;
  }

  return value.en || value.fr || value.ar || '';
};

const inferRealtimeMode = (product) => {
  if (product.realtimeMode && product.realtimeMode !== 'none') {
    return product.realtimeMode;
  }

  if (product.features?.virtualTryOn) {
    return 'virtual_try_on';
  }

  if (product.features?.seeInSpace) {
    return 'space';
  }

  const haystack = [
    product.slug,
    product.category?.slug,
    getLocalizedName(product.name),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (
    haystack.includes('glasses') ||
    haystack.includes('eyewear') ||
    haystack.includes('lunettes') ||
    haystack.includes('accessories')
  ) {
    return 'virtual_try_on';
  }

  return 'space';
};

const buildUpdate = (product, accessoryCategoryId) => {
  const update = {};
  const nameText = getLocalizedName(product.name).toLowerCase();
  const isGlassesProduct = product.slug === 'glasses' || nameText.includes('glasses');

  if (product.arLevel === 'basic' || product.arLevel === 'advanced') {
    if (!product.aiTryOnEnabled) {
      update.aiTryOnEnabled = true;
    }

    if (!product.aiTryOnProvider) {
      update.aiTryOnProvider = 'Gemini';
    }

    if (!product.aiTryOnEndpoint) {
      update.aiTryOnEndpoint = '/api/ai-try-on';
    }

    if (product.has3DModel && !product.modelUrl) {
      update.modelUrl = isGlassesProduct ? DEFAULT_GLASSES_MODEL_URL : DEFAULT_AR_MODEL_URL;
    }
  }

  if (product.arLevel === 'advanced') {
    const realtimeMode = inferRealtimeMode(product);
    if (product.realtimeMode !== realtimeMode) {
      update.realtimeMode = realtimeMode;
    }

    if (!product.realtimeProvider) {
      update.realtimeProvider = 'MyWebAR';
    }

    if (!product.realtimeEmbedUrl && !product.realtimeLaunchUrl) {
      update.realtimeEmbedUrl = DEFAULT_REALTIME_URL;
      update.realtimeLaunchUrl = DEFAULT_REALTIME_URL;
    } else if (!product.realtimeEmbedUrl && product.realtimeLaunchUrl) {
      update.realtimeEmbedUrl = product.realtimeLaunchUrl;
    } else if (product.realtimeEmbedUrl && !product.realtimeLaunchUrl) {
      update.realtimeLaunchUrl = product.realtimeEmbedUrl;
    }

    if (!product.realtimeAssetId) {
      update.realtimeAssetId =
        realtimeMode === 'virtual_try_on'
          ? 'placeholder-virtual-try-on-demo'
          : 'placeholder-space-demo';
    }
  }

  if (isGlassesProduct) {
    if (product.arLevel === 'none') {
      update.arLevel = 'advanced';
    }

    if (!product.has3DModel) {
      update.has3DModel = true;
    }

    if (!product.modelUrl) {
      update.modelUrl = DEFAULT_GLASSES_MODEL_URL;
    }

    if (!product.aiTryOnEnabled) {
      update.aiTryOnEnabled = true;
    }

    if (!product.aiTryOnProvider) {
      update.aiTryOnProvider = 'Gemini';
    }

    if (!product.aiTryOnEndpoint) {
      update.aiTryOnEndpoint = '/api/ai-try-on';
    }

    if (product.realtimeMode !== 'virtual_try_on') {
      update.realtimeMode = 'virtual_try_on';
    }

    if (!product.realtimeProvider) {
      update.realtimeProvider = 'MyWebAR';
    }

    if (!product.realtimeEmbedUrl) {
      update.realtimeEmbedUrl = DEFAULT_REALTIME_URL;
    }

    if (!product.realtimeLaunchUrl) {
      update.realtimeLaunchUrl = DEFAULT_REALTIME_URL;
    }

    if (!product.realtimeAssetId) {
      update.realtimeAssetId = 'placeholder-virtual-try-on-demo';
    }

    if (!product.images?.length) {
      update.images = ['/images/glasses.jpg', '/images/glasses2.jpg', '/images/glasses3.jpg', '/images/glasses4.jpg'];
    }

    if (!product.sizes?.length) {
      update.sizes = ['One Size'];
    }

    if (!product.colors?.length) {
      update.colors = ['Black', 'Brown'];
    }

    if (!product.categoryId && accessoryCategoryId) {
      update.categoryId = accessoryCategoryId;
    }
  }

  return update;
};

async function main() {
  const accessoriesCategory = await prisma.category.findUnique({
    where: { slug: 'accessories' },
  });

  const products = await prisma.product.findMany({
    include: { category: true },
  });

  let updatedCount = 0;

  for (const product of products) {
    const update = buildUpdate(product, accessoriesCategory?.id || null);

    if (Object.keys(update).length === 0) {
      continue;
    }

    await prisma.product.update({
      where: { id: product.id },
      data: update,
    });

    updatedCount += 1;
    console.log(`Updated ${product.slug}:`, update);
  }

  console.log(`Backfill complete. Updated ${updatedCount} product(s).`);
}

main()
  .catch((error) => {
    console.error('Failed to backfill product AR data:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
