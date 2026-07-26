const jwt = require('jsonwebtoken');
const config = require('../config');

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    req.user = decoded;
  } catch (error) {
    // Token invalid but continue
  }
  
  next();
};

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }
    next();
  };
};

const requireManager = (req, res, next) => {
  const managerRoles = ['admin', 'catalogue_manager', 'finance_manager', 'marketing_manager', 'delivery_manager'];
  if (!req.user || !managerRoles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Manager access required' });
  }
  next();
};

const roleRedirects = {
  admin: '/admin',
  ar_3d_developer: '/admin/ar-content',
  catalogue_manager: '/catalogue',
  finance_manager: '/finance',
  marketing_manager: '/marketing',
  delivery_manager: '/delivery',
  customer: '/account'
};

const getRoleFromUser = (user) => {
  return user.role || 'customer';
};

module.exports = { 
  authenticate, 
  optionalAuth, 
  requireAdmin, 
  requireRole,
  requireManager,
  roleRedirects,
  getRoleFromUser
};
