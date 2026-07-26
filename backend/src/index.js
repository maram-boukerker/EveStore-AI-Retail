require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const config = require('./config');

const { errorHandler } = require('./middleware/errorHandler');
const adminController = require('./controllers/adminController');
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const categoryRoutes = require('./routes/categories');
const collectionRoutes = require('./routes/collections');
const orderRoutes = require('./routes/orders');
const wishlistRoutes = require('./routes/wishlist');
const addressRoutes = require('./routes/addresses');
const aiRoutes = require('./routes/ai');
const aitryonRoutes = require('./routes/aitryon');
const chatbotRoutes = require('./routes/chatbot');
const contactRoutes = require('./routes/contact');
const returnRoutes = require('./routes/returns');
const uploadRoutes = require('./routes/upload');
const userRoutes = require('./routes/users');
const adminRoutes = require('./routes/admin');
const promotionRoutes = require('./routes/promotions');
const subscriberRoutes = require('./routes/subscribers');
const reviewRoutes = require('./routes/reviews');
const cartRoutes = require('./routes/cart');
const shippingRoutes = require('./routes/shipping');
const paymentRoutes = require('./routes/payments');
const outfitRoutes = require('./routes/outfits');
const financeRoutes = require('./routes/finance');
const marketingRoutes = require('./routes/marketing');
const webhookRoutes = require('./routes/webhooks');
const featureFlagRoutes = require('./routes/featureFlags');
const analyticsRoutes = require('./routes/analytics');
const notificationRoutes = require('./routes/notifications');
const debugRoutes = require('./routes/debug');
const { authenticate, requireAdmin } = require('./middleware/auth');
const { requireFeatureEnabled } = require('./middleware/featureFlags');
const { passport } = require('./config/passport');

const app = express();
const PORT = process.env.PORT || 5000;
const JSON_BODY_LIMIT = '10mb';
const frontendOrigin = String(config.frontendUrl || '').replace(/\/+$/, '');
const isDevelopment = config.nodeEnv !== 'production';
const allowedOrigins = new Set(
  [
    frontendOrigin,
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:3001',
    'http://127.0.0.1:3002',
  ].filter(Boolean)
);

const isLocalDevOrigin = (origin) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

const isAllowedOrigin = (origin) => {
  if (!origin) {
    return true;
  }

  const normalizedOrigin = String(origin).replace(/\/+$/, '');

  if (allowedOrigins.has(normalizedOrigin)) {
    return true;
  }

  if (isDevelopment && isLocalDevOrigin(normalizedOrigin)) {
    return true;
  }

  return false;
};

const corsOptions = {
  origin: (origin, callback) => {
    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }

    if (isDevelopment) {
      return callback(null, true);
    }

    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
};

const applyStaticAssetHeaders = (req, res, next) => {
  const { origin } = req.headers;

  if (isAllowedOrigin(origin)) {
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
    } else if (frontendOrigin) {
      res.setHeader('Access-Control-Allow-Origin', frontendOrigin);
    } else if (isDevelopment) {
      res.setHeader('Access-Control-Allow-Origin', 'http://localhost:3001');
    }
  } else if (isDevelopment && origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }

  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
};

app.use(cors(corsOptions));
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(morgan('dev'));
app.use(
  express.json({
    limit: JSON_BODY_LIMIT,
    verify: (req, res, buffer) => {
      if (buffer?.length) {
        req.rawBody = buffer.toString('utf8');
      }
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: JSON_BODY_LIMIT }));
app.use(passport.initialize());
const uploadsRoot = path.resolve(__dirname, "../public/uploads");
const setModelMimeHeaders = (res, filePath) => {
  const lower = String(filePath || "").toLowerCase();
  if (lower.endsWith(".glb")) {
    res.setHeader("Content-Type", "model/gltf-binary");
  } else if (lower.endsWith(".gltf")) {
    res.setHeader("Content-Type", "model/gltf+json");
  }
};

app.use(
  "/uploads",
  applyStaticAssetHeaders,
  express.static(uploadsRoot, {
    setHeaders: (res, filePath) => {
      setModelMimeHeaders(res, filePath);
    },
  })
);
app.use(applyStaticAssetHeaders, express.static(path.resolve(__dirname, '../public')));

// Rate limiting disabled for testing - remove in production
// const limiter = rateLimit({
//   windowMs: 15 * 60 * 1000,
//   max: 10000,
// });

// const authLimiter = rateLimit({
//   windowMs: 15 * 60 * 1000,
//   max: 5000,
// });

// app.use('/api/', limiter);
// app.use('/api/auth', authLimiter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/feature-flags', featureFlagRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/collections', collectionRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/ai-try-on', requireFeatureEnabled('ar'), aiRoutes);
app.use('/api/aitryon', requireFeatureEnabled('ar'), aitryonRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/returns', returnRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/users', userRoutes);
app.get('/api/audit-logs', authenticate, requireAdmin, adminController.getAuditLogs);
app.use('/api/admin', adminRoutes);
app.use('/api/promotions', promotionRoutes);
app.use('/api/subscribers', subscriberRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/shipping', shippingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/outfits', outfitRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/marketing', marketingRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/debug', debugRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use(errorHandler);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
