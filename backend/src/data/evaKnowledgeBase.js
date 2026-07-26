/**
 * Eva RAG knowledge base (v1). Retrieved by keyword scoring — not loaded wholesale into every prompt.
 */
const EVA_KNOWLEDGE_BASE = [
  {
    id: 'shipping-delivery',
    title: 'Shipping and delivery',
    category: 'delivery',
    keywords: [
      'shipping',
      'delivery',
      'ship',
      'deliver',
      'wilaya',
      'commune',
      'address',
      'fee',
      'free shipping',
      'express',
      'how long',
      'when arrive',
    ],
    content:
      'EveStore delivers across Algeria. Standard delivery typically takes about 3–5 business days after confirmation. Standard shipping fee is 900 DA unless a wilaya-specific zone applies. Free shipping applies when your order subtotal reaches 20,000 DA (or a higher threshold shown at checkout). Choose your wilaya and commune at checkout so we can calculate shipping. Track orders from the Track Order page or your account after purchase.',
  },
  {
    id: 'returns-refunds',
    title: 'Returns and refunds',
    category: 'returns',
    keywords: [
      'return',
      'refund',
      'exchange',
      '14 day',
      '14-day',
      'wrong size',
      'damaged',
      'cancel return',
    ],
    content:
      'Customers may request a return within 14 days of delivery for eligible items. Start a return from your Account page by selecting the order and reason. Return status updates appear in your account. Refund timing depends on payment method and return approval. If you are unsure whether an item qualifies, contact support before shipping items back.',
  },
  {
    id: 'payment-methods',
    title: 'Payment methods',
    category: 'payment',
    keywords: [
      'payment',
      'pay',
      'cod',
      'cash',
      'delivery payment',
      'dahabia',
      'edahabia',
      'chargily',
      'card',
      'checkout',
      'cib',
    ],
    content:
      'At checkout you can pay with Cash on Delivery (COD) or Dahabia card via Chargily secure checkout. COD means you pay when the order arrives. Dahabia/EDAHABIA is processed online through Chargily during checkout. Payment method availability is shown on the checkout page. EveStore does not invent payment status — check your order confirmation or account for the latest status.',
  },
  {
    id: 'ai-try-on',
    title: 'AI Try-On',
    category: 'ar',
    keywords: [
      'ai try-on',
      'try on',
      'try-on',
      'virtual try',
      'fashn',
      'generate',
      'photo',
      'immersive ai',
    ],
    content:
      'On supported product pages, open Immersive Preview and choose AI Try-On when available. This generates a visual try-on for that single product using EveStore’s product try-on flow (not the dressing-room outfit builder). Availability depends on the product’s AR/AI configuration. Use product detail, not Eva, to start try-on.',
  },
  {
    id: 'ar-3d-preview',
    title: '3D and AR immersive preview',
    category: 'ar',
    keywords: [
      'ar',
      '3d',
      'immersive',
      'mywebar',
      'model',
      'space',
      'virtual',
      'preview',
      'glb',
    ],
    content:
      'Products with immersive preview may offer a 3D model viewer and/or MyWebAR experiences (such as see in space or virtual try-on) from the product page Immersive Preview entry point. Options depend on each product’s configuration. If preview is unavailable, the product may not have AR assets enabled yet.',
  },
  {
    id: 'dressing-room-outfits',
    title: 'Dressing Room and saved outfits',
    category: 'dressing-room',
    keywords: [
      'dressing room',
      'outfit',
      'saved outfit',
      'avatar',
      'compose',
      'builder',
      'receipt',
      'order outfit',
    ],
    content:
      'The Dressing Room lets signed-in customers compose outfits on a 2D avatar: pick catalog items, adjust placement, save outfits, edit saved looks, view an outfit receipt, and add the outfit to cart. Saved outfits live under Saved Outfits. Sign in is required to save outfits. This is separate from single-product AI Try-On on product detail.',
  },
  {
    id: 'order-tracking',
    title: 'Order tracking',
    category: 'orders',
    keywords: [
      'track',
      'tracking',
      'order status',
      'where is my order',
      'shipped',
      'delivered',
      'confirmation',
      'order number',
    ],
    content:
      'After checkout you receive order confirmation. Track an order from the Track Order page (with your order reference) or from Account → Orders. Status values include pending, confirmed, shipped, delivered, or cancelled. Eva cannot look up a specific order without you using your account or track page.',
  },
  {
    id: 'account-wishlist',
    title: 'Account and wishlist',
    category: 'account',
    keywords: [
      'account',
      'profile',
      'sign in',
      'login',
      'register',
      'wishlist',
      'password',
      'address',
      'measurements',
    ],
    content:
      'Create an account or sign in to save addresses, view orders, request returns, manage wishlist items, save outfits, and download invoices where available. Wishlist lets you bookmark products from the shop. Style preferences and measurements can be stored on your profile when the account forms are filled in.',
  },
  {
    id: 'contact-support',
    title: 'Contact and support',
    category: 'support',
    keywords: [
      'contact',
      'support',
      'help',
      'email',
      'human',
      'agent',
      'complaint',
      'speak to',
    ],
    content:
      'For issues Eva cannot confirm from store policies or catalog context, use the Contact page to reach EveStore. Include your order reference for order-specific problems. Do not share passwords in chat.',
  },
  {
    id: 'catalog-shopping',
    title: 'Shopping the catalog',
    category: 'catalog',
    keywords: [
      'shop',
      'catalog',
      'category',
      'collection',
      'browse',
      'price',
      'stock',
      'size',
      'color',
      'promo',
    ],
    content:
      'Browse the Shop page and product detail pages for live prices, variants, stock, and reviews. Promotions may apply at checkout when valid. Eva should only cite products returned in the retrieved product context for that question, not invented items.',
  },
];

module.exports = {
  EVA_KNOWLEDGE_BASE,
};
