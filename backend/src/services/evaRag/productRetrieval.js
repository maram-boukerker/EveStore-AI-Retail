const { includesPhrase, normalizeText, uniqueTokens } = require('./textUtils');

const PRODUCT_INTENT_PATTERN =
  /\b(product|products|item|items|category|categories|catalog|catalogue|shop|browse|stock|price|prices|available|availability|recommend|suggestion|outfit|wear|buy|purchase|show me|do you have|looking for|i need|i want|try on|ar enabled|dress|dresses|suit|suits|jacket|shoe|shoes|bag|bags|skirt|pants|jeans|top|tops|glasses|eyeglasses|eye glasses|eyewear|spectacles|accessory|accessories|cardigan|cardigans)\b/i;
  
const getLocalizedText = (value, fallback = '') => {
  if (typeof value === 'string') {
    return value.trim() || fallback;
  }
  if (value && typeof value === 'object') {
    return (
      value.en ||
      value.fr ||
      value.ar ||
      Object.values(value).find((item) => typeof item === 'string' && item.trim()) ||
      fallback
    );
  }
  return fallback;
};

const isProductQuestion = (query = '') => PRODUCT_INTENT_PATTERN.test(String(query || ''));

const scoreProduct = (product, query, tokens) => {
  let score = 0;
  const name = getLocalizedText(product.name, '');
  const description = getLocalizedText(product.description, '');
  const categoryName = getLocalizedText(product.category?.name, '');
  const categorySlug = String(product.category?.slug || product.categorySlug || '').toLowerCase();
  const tags = Array.isArray(product.tags) ? product.tags.join(' ') : '';
  const haystack = [name, description, categoryName, categorySlug, tags].join(' ');

  if (includesPhrase(haystack, query)) {
    score += 10;
  }

  for (const token of tokens) {
    if (includesPhrase(name, token)) {
      score += 5;
    }
    if (includesPhrase(description, token)) {
      score += 2;
    }
    if (includesPhrase(categoryName, token) || includesPhrase(categorySlug, token)) {
      score += 3;
    }
    if (includesPhrase(tags, token)) {
      score += 2;
    }
  }

  if (product.isFeatured) {
    score += 1;
  }

  return score;
};

const retrieveRelevantProducts = async (prisma, query, { topK = 6, force = false } = {}) => {
  const tokens = uniqueTokens(query);
  const productIntent = isProductQuestion(query);

  if (!productIntent && !force) {
    return [];
  }

  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      status: 'published',
    },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      description: true,
      stock: true,
      arLevel: true,
      aiTryOnEnabled: true,
      has3DModel: true,
      isFeatured: true,
      tags: true,
      category: {
        select: {
          slug: true,
          name: true,
        },
      },
    },
    take: 200,
    orderBy: { updatedAt: 'desc' },
  });

  const scored = products
    .map((product) => ({
      product,
      score: scoreProduct(product, query, tokens),
    }))
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, topK);

  if (scored.length > 0) {
    return scored;
  }

  if (!productIntent) {
    return [];
  }

  return products.slice(0, Math.min(3, topK)).map((product) => ({ product, score: 0 }));
};

const formatProductForPrompt = (product) => {
  const name = getLocalizedText(product.name, 'Product');
  const categoryName = getLocalizedText(product.category?.name, '');
  const categorySlug = String(product.category?.slug || '').toLowerCase();
  const category = categoryName || categorySlug || 'Uncategorized';
  const stockLabel = Number(product.stock || 0) > 0 ? `in stock (${product.stock})` : 'out of stock';
  const arBits = [];
  if (product.arLevel && product.arLevel !== 'none') {
    arBits.push(`AR level: ${product.arLevel}`);
  }
  if (product.has3DModel) {
    arBits.push('3D model');
  }
  if (product.aiTryOnEnabled) {
    arBits.push('AI Try-On');
  }
  const arSummary = arBits.length ? arBits.join(', ') : 'no immersive preview flagged';

  return `- ${name} | ${product.price} DA | ${category} | ${stockLabel} | ${arSummary}`;
};

module.exports = {
  isProductQuestion,
  retrieveRelevantProducts,
  formatProductForPrompt,
  getLocalizedText,
};
