import apiClient, { getAccessToken } from "./Products";
import { normalizeProduct } from "../models/productModel";
import { getBackendAssetBaseUrl, normalizeAssetUrl } from "../utils/assetUrls";

export { getBackendAssetBaseUrl, normalizeAssetUrl };

const getCurrentLanguage = () => {
  const lang = localStorage.getItem("i18nextLng") || "en";
  return lang.slice(0, 2);
};

const normalizeOutfitEmbeddedProduct = (product) => {
  if (!product || typeof product !== "object") {
    return null;
  }
  const images = Array.isArray(product.images) ? product.images.map((img) => normalizeAssetUrl(img)) : [];
  const primary = normalizeAssetUrl(product.image || images[0] || "");
  return {
    ...product,
    image: primary,
    images: images.length ? images : primary ? [primary] : [],
    dressingRoomImage: normalizeAssetUrl(product.dressingRoomImage || ""),
    dressingRoomOverlayImage: normalizeAssetUrl(product.dressingRoomOverlayImage || ""),
    dressingRoomUpperImage: normalizeAssetUrl(product.dressingRoomUpperImage || ""),
    dressingRoomLowerImage: normalizeAssetUrl(product.dressingRoomLowerImage || ""),
    dressingRoomAccessoryImage: normalizeAssetUrl(product.dressingRoomAccessoryImage || ""),
    dressingRoomPosition:
      product.dressingRoomPosition && typeof product.dressingRoomPosition === "object"
        ? product.dressingRoomPosition
        : null,
    dressingRoomScale:
      product.dressingRoomScale === null || product.dressingRoomScale === undefined
        ? null
        : Number(product.dressingRoomScale),
  };
};

export const normalizeOutfitFromApi = (outfit) => {
  if (!outfit || typeof outfit !== "object") {
    return null;
  }
  return {
    ...outfit,
    previewImage: outfit.previewImage ? normalizeAssetUrl(String(outfit.previewImage)) : "",
    items: Array.isArray(outfit.items)
      ? outfit.items.map((item) => ({
          ...item,
          product: normalizeOutfitEmbeddedProduct(item.product),
        }))
      : [],
  };
};

const localizeField = (field, defaultValue = "") => {
  if (typeof field === "string") return field;
  if (typeof field === "object" && field !== null) {
    const lang = getCurrentLanguage();
    return field[lang] || field.en || field.ar || defaultValue;
  }
  return defaultValue;
};

const normalizeIdEntity = (entity = {}) => ({
  ...entity,
  id: entity.id,
  title: localizeField(entity.name, "Category"),
  name: localizeField(entity.name, "Category"),
  nameTranslations:
    entity.name && typeof entity.name === "object"
      ? entity.name
      : { en: localizeField(entity.name, "Category"), ar: "", fr: "" },
  description: localizeField(entity.description, ""),
  descriptionTranslations:
    entity.description && typeof entity.description === "object"
      ? entity.description
      : { en: localizeField(entity.description, ""), ar: "", fr: "" },
  slug: entity.slug || "",
  image: normalizeAssetUrl(entity.image || ""),
});

const normalizeBackendProduct = (product) => {
  const localizedName = localizeField(product.name, "Product");
  const localizedDescription = localizeField(product.description, "");
  const variants = Array.isArray(product.variants)
    ? product.variants.map((variant) => ({
        id: variant.id || null,
        sku: variant.sku || "",
        price:
          variant.price !== undefined && variant.price !== null
            ? Number(variant.price) || 0
            : Number(product.price) || 0,
        stock: Number(variant.stock) || 0,
        size: variant.size || "",
        color: variant.color || "",
        images: Array.isArray(variant.images)
          ? variant.images.map((image) => normalizeAssetUrl(image))
          : [],
        attributes:
          variant.attributes && typeof variant.attributes === "object"
            ? variant.attributes
            : {},
      }))
    : [];
  const derivedSizes = variants.length
    ? [...new Set(variants.map((variant) => variant.size).filter(Boolean))]
    : product.sizes || [];
  const derivedColors = variants.length
    ? [...new Set(variants.map((variant) => variant.color).filter(Boolean))]
    : product.colors || [];

  const rawId = product?.id != null ? String(product.id) : "";
  const numericId = (() => {
    if (!rawId) return 0;
    const parsed = parseInt(rawId.replace(/-/g, "").slice(0, 8), 16);
    return Number.isFinite(parsed) ? parsed : 0;
  })();

  const normalized = {
    ...product,
    id: product.id,
    numericId,
    title: localizedName,
    name: localizedName,
    nameTranslations:
      product.name && typeof product.name === "object"
        ? product.name
        : { en: localizedName, ar: "", fr: "" },
    description: localizedDescription,
    descriptionTranslations:
      product.description && typeof product.description === "object"
        ? product.description
        : { en: localizedDescription, ar: "", fr: "" },
    price: Number(product.price) || 0,
    compareAtPrice: product.compareAtPrice ? Number(product.compareAtPrice) : null,
    categoryId: product.categoryId,
    collectionIds:
      product.collectionIds ||
      (Array.isArray(product.collections)
        ? product.collections.map((collection) => collection.id)
        : []),
    colors: derivedColors,
    sizes: derivedSizes,
    image: normalizeAssetUrl(product.images?.[0] || ""),
    images: Array.isArray(product.images)
      ? product.images.map((image) => normalizeAssetUrl(image))
      : [],
    dressingRoomImage: normalizeAssetUrl(product.dressingRoomImage || ""),
    dressingRoomAssetType: product.dressingRoomAssetType || "",
    dressingRoomOverlayImage: normalizeAssetUrl(product.dressingRoomOverlayImage || ""),
    dressingRoomUpperImage: normalizeAssetUrl(product.dressingRoomUpperImage || ""),
    dressingRoomLowerImage: normalizeAssetUrl(product.dressingRoomLowerImage || ""),
    dressingRoomAccessoryImage: normalizeAssetUrl(product.dressingRoomAccessoryImage || ""),
    dressingRoomLayer: product.dressingRoomLayer || "",
    dressingRoomPosition:
      product.dressingRoomPosition && typeof product.dressingRoomPosition === "object"
        ? product.dressingRoomPosition
        : null,
    dressingRoomScale:
      product.dressingRoomScale === null || product.dressingRoomScale === undefined
        ? null
        : Number(product.dressingRoomScale),
    slug: product.slug || "",
    inStock: product.inStock !== false && (Number(product.stock) || 0) > 0,
    featured: product.isFeatured || product.featured || false,
    featuredOrder:
      product.featuredOrder === undefined || product.featuredOrder === null
        ? null
        : Number(product.featuredOrder) || 0,
    stock: Number(product.stock) || 0,
    status: product.status || "published",
    metaTitle: product.metaTitle || "",
    metaDescription: product.metaDescription || "",
    sku: product.sku || "",
    variants,
    variantCount: Number(product.variantCount) || variants.length,
    averageRating: Number(product.averageRating) || 0,
    ratingCount: Number(product.ratingCount) || 0,
    popularityScore: Number(product.popularityScore) || 0,
  };
  
  return normalizeProduct(normalized);
};

export const getProducts = async (params = {}) => {
  const response = await apiClient.get("/products", { params });
  const rows = response.data?.data;
  if (!Array.isArray(rows)) return [];
  return rows
    .map((product) => {
      try {
        return normalizeBackendProduct(product);
      } catch (err) {
        console.warn("getProducts: skipped malformed product row", err);
        return null;
      }
    })
    .filter(Boolean);
};

export const getProductBySlug = async (slug) => {
  const response = await apiClient.get(`/products/${slug}`);
  return normalizeBackendProduct(response.data);
};

export const getProductById = async (id) => {
  const response = await apiClient.get(`/products/${id}`);
  return normalizeBackendProduct(response.data);
};

export const getBestSellerProducts = async (limit = 6) => {
  const response = await apiClient.get("/products/best-sellers", {
    params: { limit },
  });
  return Array.isArray(response.data) ? response.data.map(normalizeBackendProduct) : [];
};

export const getFeaturedProducts = async (limit = 6) => {
  const response = await apiClient.get("/products/featured", {
    params: { limit },
  });
  const rows = Array.isArray(response.data) ? response.data : [];
  return rows.map(normalizeBackendProduct).slice(0, limit);
};

export const getProductSuggestions = async (query) => {
  const response = await apiClient.get("/products/suggestions", {
    params: { q: query },
  });
  return Array.isArray(response.data) ? response.data : [];
};

export const getCategories = async (params = {}) => {
  const response = await apiClient.get("/categories", { params });
  const rows = Array.isArray(response.data?.data)
    ? response.data.data
    : Array.isArray(response.data)
      ? response.data
      : [];
  return rows.map(normalizeIdEntity);
};

export const getCollections = async (params = {}) => {
  const response = await apiClient.get("/collections", { params });
  const rows = Array.isArray(response.data?.data)
    ? response.data.data
    : Array.isArray(response.data)
      ? response.data
      : [];
  return rows.map(normalizeIdEntity);
};

export const getShippingConfig = async () => {
  const response = await apiClient.get("/shipping/config");
  return response.data;
};

export const getPublicFeatureFlags = async () => {
  const response = await apiClient.get("/feature-flags");
  return response.data;
};

export const getUsers = async (params = {}) => {
  const response = await apiClient.get("/users", { params });
  return Array.isArray(response.data.data) ? response.data.data : [];
};

export const getUserById = async (id) => {
  const response = await apiClient.get(`/users/${id}`);
  return response.data;
};

export const getMyProfile = async () => {
  const response = await apiClient.get("/users/profile");
  return response.data;
};

export const updateUser = async (id, data) => {
  const response = await apiClient.patch(`/users/${id}`, data);
  return response.data;
};

export const updateMyProfile = async (data) => {
  const response = await apiClient.put("/users/profile", data);
  return response.data;
};

export const updateMeasurements = async (data) => {
  const response = await apiClient.put("/users/measurements", data);
  return response.data;
};

export const updateStylePreferences = async (data) => {
  const response = await apiClient.put("/users/style-preferences", data);
  return response.data;
};

export const deleteUser = async (id) => {
  const response = await apiClient.delete(`/users/${id}`);
  return response.data;
};

export const updateProduct = async (id, data) => {
  const response = await apiClient.patch(`/products/${id}`, data);
  return normalizeBackendProduct(response.data.data || response.data);
};

export const updateProductArContent = async (id, data) => {
  const response = await apiClient.patch(`/products/${id}/ar-content`, data);
  return normalizeBackendProduct(response.data.data || response.data);
};

export const login = async (email, password) => {
  const response = await apiClient.post("/auth/login", { email, password });
  const data = response.data;
  if (data.accessToken) {
    localStorage.setItem("eve_access_token", data.accessToken);
    localStorage.setItem("eve_refresh_token", data.refreshToken);
  }
  return data;
};

export const register = async (userData) => {
  const response = await apiClient.post("/auth/register", userData);
  const data = response.data;
  if (data.accessToken) {
    localStorage.setItem("eve_access_token", data.accessToken);
    localStorage.setItem("eve_refresh_token", data.refreshToken);
  }
  return data;
};

export const logout = async () => {
  const refreshToken = localStorage.getItem("eve_refresh_token");

  try {
    await apiClient.post("/auth/logout", {
      refreshToken,
    });
  } catch (error) {
    console.error("Logout request failed:", error);
  } finally {
    localStorage.removeItem("eve_access_token");
    localStorage.removeItem("eve_refresh_token");
  }
};

export const getCurrentUser = async () => {
  const token = getAccessToken();
  if (!token) return null;
  try {
    const response = await apiClient.get("/auth/me");
    return response.data.data || response.data;
  } catch (error) {
    localStorage.removeItem("eve_access_token");
    localStorage.removeItem("eve_refresh_token");
    return null;
  }
};

export const createOrder = async (orderData) => {
  const response = await apiClient.post("/orders", orderData);
  return response.data.data || response.data;
};

export const getOrderById = async (id) => {
  const response = await apiClient.get(`/orders/${id}`);
  return response.data.data || response.data;
};

export const getOrders = async (params = {}) => {
  const response = await apiClient.get("/orders", { params });
  return response.data.data || response.data;
};

export const initiateChargilyPayment = async ({ orderId, amount, customerEmail }) => {
  const response = await apiClient.post("/payments/chargily/initiate", {
    orderId,
    amount,
    customerEmail,
  });
  return response.data;
};

export const syncChargilyPayment = async (orderId) => {
  const response = await apiClient.post("/payments/chargily/sync", { orderId });
  return response.data;
};

export const downloadOrderInvoice = async (orderId) => {
  const response = await apiClient.get(`/orders/${orderId}/invoice`, {
    responseType: "blob",
  });
  return response.data;
};

export const updateOrderTracking = async (orderId, data) => {
  const response = await apiClient.post(`/orders/${orderId}/tracking`, data);
  return response.data.data || response.data;
};

export const updateOrderDelivery = async (orderId, data) => {
  const response = await apiClient.patch(`/orders/${orderId}/delivery`, data);
  return response.data.data || response.data;
};

export const exportOrdersFile = async () => {
  const response = await apiClient.get("/orders/export", {
    responseType: "blob",
  });
  return response.data;
};

export const getWishlist = async () => {
  const response = await apiClient.get("/wishlist");
  return response.data.data || response.data;
};

export const addToWishlist = async (productId) => {
  const response = await apiClient.post("/wishlist", { productId });
  return response.data.data || response.data;
};

export const removeFromWishlist = async (productId) => {
  const response = await apiClient.delete(`/wishlist/${productId}`);
  return response.data;
};

export const getAddresses = async () => {
  const response = await apiClient.get("/addresses");
  return response.data.data || response.data;
};

export const addAddress = async (addressData) => {
  const response = await apiClient.post("/addresses", addressData);
  return response.data.data || response.data;
};

export const updateAddress = async (id, addressData) => {
  const response = await apiClient.patch(`/addresses/${id}`, addressData);
  return response.data.data || response.data;
};

export const setDefaultAddress = async (id) => {
  const response = await apiClient.post(`/addresses/${id}/set-default`);
  return response.data.data || response.data;
};

export const deleteAddress = async (id) => {
  const response = await apiClient.delete(`/addresses/${id}`);
  return response.data;
};

export const createReturn = async (returnData) => {
  const response = await apiClient.post("/returns", returnData);
  return response.data.data || response.data;
};

export const getReturns = async (params = {}) => {
  const response = await apiClient.get("/returns", { params });
  return response.data.data || [];
};

export const getAllReturns = async (params = {}) => {
  const response = await apiClient.get("/returns/all", { params });
  return response.data;
};

export const getDeliveryReturns = async (params = {}) => {
  const response = await apiClient.get("/returns/delivery", { params });
  return response.data;
};

export const getFinanceReturns = async (params = {}) => {
  const response = await apiClient.get("/returns/finance", { params });
  return response.data;
};

export const processReturn = async (id, data) => {
  const response = await apiClient.patch(`/returns/${id}/process`, data);
  return response.data;
};

export const shipReturn = async (id, trackingNumber) => {
  const response = await apiClient.patch(`/returns/${id}/ship`, { trackingNumber });
  return response.data;
};

export const receiveReturn = async (id) => {
  const response = await apiClient.patch(`/returns/${id}/receive`, {});
  return response.data;
};

export const processRefund = async (id) => {
  const response = await apiClient.patch(`/returns/${id}/refund`, {});
  return response.data;
};

export const submitContact = async (contactData) => {
  const response = await apiClient.post("/contact", contactData);
  return response.data.data || response.data;
};

export const getMyContacts = async () => {
  const response = await apiClient.get("/contact/mine");
  return Array.isArray(response.data) ? response.data : [];
};

const uploadImageFile = async (endpoint, file) => {
  const formData = new FormData();
  formData.append("image", file);
  const response = await apiClient.post(endpoint, formData);
  return response.data.url;
};

export const uploadImage = async (file) => {
  return uploadImageFile("/upload", file);
};

export const uploadAvatar = async (imageData) => {
  const response = await apiClient.post("/upload/avatar", { image: imageData });
  return response.data.avatar || response.data;
};

export const uploadProductImage = async (file) => {
  return normalizeAssetUrl(await uploadImage(file));
};

export const uploadCategoryImage = async (file) => {
  return normalizeAssetUrl(await uploadImage(file));
};

export const uploadCollectionImage = async (file) => {
  return normalizeAssetUrl(await uploadImage(file));
};

// Admin - Products
export const createProduct = async (productData) => {
  const response = await apiClient.post("/products", productData);
  return normalizeBackendProduct(response.data.data || response.data);
};

export const deleteProduct = async (id) => {
  const response = await apiClient.delete(`/products/${id}`);
  return response.data;
};

export const exportProductsFile = async (format = "csv") => {
  const response = await apiClient.get("/products/export", {
    params: { format },
    responseType: format === "json" ? "json" : "blob",
  });
  return response.data;
};

export const importProductsFile = async (file) => {
  const extension = file.name.split(".").pop()?.toLowerCase();
  const format = extension === "json" ? "json" : "csv";
  const contents = await file.text();
  const response = await apiClient.post("/products/import", {
    format,
    contents,
  });
  return response.data;
};

// Admin - Categories
export const createCategory = async (categoryData) => {
  const response = await apiClient.post("/categories", categoryData);
  return normalizeIdEntity(response.data.data || response.data);
};

export const updateCategory = async (id, categoryData) => {
  const response = await apiClient.patch(`/categories/${id}`, categoryData);
  return normalizeIdEntity(response.data.data || response.data);
};

export const deleteCategory = async (id, options = {}) => {
  const params = {};

  if (options.hard) {
    params.hard = "true";
  }

  const response = await apiClient.delete(`/categories/${id}`, { params });
  return response.data;
};

export const hardDeleteCategory = async (id) => {
  return deleteCategory(id, { hard: true });
};

// Admin - Collections
export const createCollection = async (collectionData) => {
  const response = await apiClient.post("/collections", collectionData);
  return normalizeIdEntity(response.data.data || response.data);
};

export const updateCollection = async (id, collectionData) => {
  const response = await apiClient.patch(`/collections/${id}`, collectionData);
  return normalizeIdEntity(response.data.data || response.data);
};

export const deleteCollection = async (id) => {
  const response = await apiClient.delete(`/collections/${id}`);
  return response.data;
};

// Admin - Orders
export const updateOrderStatus = async (id, status) => {
  const response = await apiClient.patch(`/orders/${id}/status`, { status });
  return response.data.data || response.data;
};

export const refundOrder = async (id, refundAmount, refundReason) => {
  const response = await apiClient.post(`/orders/${id}/refund`, { 
    refundAmount, 
    refundReason 
  });
  return response.data.data || response.data;
};

export const getFinancePayments = async (params = {}) => {
  const response = await apiClient.get("/finance/payments", { params });
  return response.data;
};

export const validateFinancePayment = async (paymentId) => {
  const response = await apiClient.patch(`/finance/payments/${paymentId}/validate`);
  return response.data;
};

export const createFinanceRefund = async (data) => {
  const response = await apiClient.post("/finance/refunds", data);
  return response.data;
};

export const getFinanceReports = async (params = {}) => {
  const response = await apiClient.get("/finance/reports", { params });
  return response.data;
};

// Admin - Contacts
export const getContacts = async (params = {}) => {
  const response = await apiClient.get("/contact", { params });
  return response.data.data || [];
};

export const getContactById = async (id) => {
  const response = await apiClient.get(`/contact/${id}`);
  return response.data;
};

export const updateContactStatus = async (id, status) => {
  const response = await apiClient.patch(`/contact/${id}`, { status });
  return response.data.data || response.data;
};

export const replyContact = async (id, reply) => {
  const response = await apiClient.post(`/contact/${id}/reply`, { reply });
  return response.data;
};

// Admin - Stats
export const getAdminStats = async () => {
  const response = await apiClient.get("/admin/stats");
  return response.data;
};

export const getAnalytics = async (period = 30) => {
  const response = await apiClient.get("/admin/analytics", { params: { period } });
  return response.data;
};

export const getAdminSessions = async () => {
  const response = await apiClient.get("/admin/sessions");
  return response.data.data || [];
};

export const revokeAdminSession = async (sessionId) => {
  const response = await apiClient.delete(`/admin/sessions/${sessionId}`);
  return response.data;
};

export const getFailedLogins = async (params = {}) => {
  const response = await apiClient.get("/admin/failed-logins", { params });
  return response.data;
};

export const clearFailedLoginAttempt = async (attemptId) => {
  const response = await apiClient.delete(`/admin/failed-logins/${attemptId}`);
  return response.data;
};

export const clearFailedLogins = async (params = {}) => {
  const response = await apiClient.delete("/admin/failed-logins", { params });
  return response.data;
};

export const getAdminFeatureFlags = async () => {
  const response = await apiClient.get("/admin/feature-flags");
  return response.data;
};

export const updateAdminFeatureFlag = async (key, enabled) => {
  const response = await apiClient.put(`/admin/feature-flags/${key}`, { enabled });
  return response.data;
};

export const getAdminNotifications = async () => {
  const response = await apiClient.get("/admin/notifications");
  return response.data.data || [];
};

export const markNotificationsRead = async (keys) => {
  const response = await apiClient.post("/admin/notifications/read", { keys });
  return response.data;
};

// Admin - Settings
export const getSettings = async () => {
  const response = await apiClient.get("/admin/settings");
  return response.data;
};

export const updateSettings = async (settingsData) => {
  const response = await apiClient.patch("/admin/settings", settingsData);
  return response.data;
};

export const getAdminDeliverySettings = async () => {
  const response = await apiClient.get("/admin/delivery-settings");
  return response.data;
};

export const updateAdminDeliverySettings = async (data) => {
  const response = await apiClient.put("/admin/delivery-settings", data);
  return response.data;
};

export const getAdminDeliveryZones = async () => {
  const response = await apiClient.get("/admin/delivery-zones");
  return response.data;
};

export const updateAdminDeliveryZone = async (id, data) => {
  const response = await apiClient.put(`/admin/delivery-zones/${id}`, data);
  return response.data;
};

// Admin - Audit Logs
export const getAuditLogs = async (params = {}) => {
  const response = await apiClient.get("/admin/audit-logs", { params });
  return response.data;
};

// Promotions
export const getPromotions = async (params = {}) => {
  const response = await apiClient.get("/promotions", { params });
  return response.data.data || [];
};

export const getPromotionById = async (id) => {
  const response = await apiClient.get(`/promotions/${id}`);
  return response.data;
};

export const createPromotion = async (promotionData) => {
  const response = await apiClient.post("/promotions", promotionData);
  return response.data;
};

export const updatePromotion = async (id, promotionData) => {
  const response = await apiClient.patch(`/promotions/${id}`, promotionData);
  return response.data;
};

export const deletePromotion = async (id) => {
  const response = await apiClient.delete(`/promotions/${id}`);
  return response.data;
};

export const getMarketingFeaturedProducts = async (params = {}) => {
  const response = await apiClient.get("/marketing/featured", { params });
  return {
    featured: Array.isArray(response.data?.featured)
      ? response.data.featured.map(normalizeBackendProduct)
      : [],
    products: Array.isArray(response.data?.products)
      ? response.data.products.map(normalizeBackendProduct)
      : [],
  };
};

export const updateMarketingFeaturedProducts = async (productIds = []) => {
  const response = await apiClient.put("/marketing/featured", { productIds });
  return {
    featured: Array.isArray(response.data?.featured)
      ? response.data.featured.map(normalizeBackendProduct)
      : [],
  };
};

export const getMarketingSegments = async () => {
  const response = await apiClient.get("/marketing/segments");
  return Array.isArray(response.data) ? response.data : [];
};

export const createMarketingSegment = async (payload) => {
  const response = await apiClient.post("/marketing/segments", payload);
  return response.data;
};

export const updateMarketingSegment = async (id, payload) => {
  const response = await apiClient.patch(`/marketing/segments/${id}`, payload);
  return response.data;
};

export const deleteMarketingSegment = async (id) => {
  const response = await apiClient.delete(`/marketing/segments/${id}`);
  return response.data;
};

export const getPersonalizedPromotion = async () => {
  const response = await apiClient.get("/marketing/personalized");
  return response.data;
};

export const trackArAnalyticsEvent = async ({ productId, type, loadTime }) => {
  const token = getAccessToken();

  if (!token || !productId || !type || !Number.isFinite(Number(loadTime))) {
    return null;
  }

  try {
    const response = await apiClient.post("/analytics/ar-event", {
      productId,
      type,
      loadTime: Math.max(0, Math.round(Number(loadTime) || 0)),
    });
    return response.data;
  } catch (error) {
    console.error("Failed to log AR analytics event:", error);
    return null;
  }
};

export const getArAnalyticsSummary = async (params = {}) => {
  const response = await apiClient.get("/analytics/ar-summary", { params });
  return response.data;
};

export const exportArAssetsCsv = async () => {
  const response = await apiClient.get("/admin/ar-export", {
    responseType: "blob",
  });

  const blob =
    response.data instanceof Blob
      ? response.data
      : new Blob([response.data], { type: "text/csv;charset=utf-8;" });
  const contentDisposition = response.headers?.["content-disposition"] || "";
  const match = contentDisposition.match(/filename="?([^"]+)"?/i);

  return {
    blob,
    filename: match?.[1] || `ar_assets_${new Date().toISOString().slice(0, 10)}.csv`,
  };
};

export const exportMarketingPromotions = async () => {
  const response = await apiClient.get("/marketing/promotions/export", {
    responseType: "blob",
  });

  const blob = response.data instanceof Blob ? response.data : new Blob([response.data], { type: "text/csv;charset=utf-8;" });
  const contentDisposition = response.headers?.["content-disposition"] || "";
  const match = contentDisposition.match(/filename="?([^"]+)"?/i);
  return {
    blob,
    filename: match?.[1] || `marketing_promotions_${new Date().toISOString().slice(0, 10)}.csv`,
  };
};

// Subscribers
export const getSubscribers = async (params = {}) => {
  const response = await apiClient.get("/subscribers", { params });
  return response.data.data || [];
};

export const getSubscriberById = async (id) => {
  const response = await apiClient.get(`/subscribers/${id}`);
  return response.data;
};

export const subscribeEmail = async (email) => {
  const response = await apiClient.post("/subscribers", { email });
  return response.data;
};

export const unsubscribeSubscriber = async (id) => {
  const response = await apiClient.patch(`/subscribers/${id}/unsubscribe`);
  return response.data;
};

export const deleteSubscriber = async (id) => {
  const response = await apiClient.delete(`/subscribers/${id}`);
  return response.data;
};

// Upload 3D Model
export const upload3DModel = async (modelData) => {
  const response = await apiClient.post("/upload/3d-model", { model: modelData });
  return response.data;
};

export const upload3DModelFile = async (file) => {
  const formData = new FormData();
  formData.append("model", file);
  const response = await apiClient.post("/upload/3d-model", formData);
  return response.data;
};

const normalizeApiPath = (endpoint = "/ai-try-on") => {
  if (!endpoint || typeof endpoint !== "string") {
    return "/ai-try-on";
  }

  const trimmed = endpoint.trim();

  if (!trimmed) {
    return "/ai-try-on";
  }

  return trimmed.startsWith("/api/") ? trimmed.replace(/^\/api/, "") : trimmed;
};

export const requestAiTryOn = async ({ productId, file, endpoint = "/ai-try-on" }) => {
  const formData = new FormData();
  formData.append("productId", productId);

  if (file) {
    formData.append("image", file);
  }

  const response = await apiClient.post(normalizeApiPath(endpoint), formData);
  const payload = response.data || {};
  return {
    success: Boolean(payload.success),
    provider: payload.provider || "replicate",
    imageUrl: payload.imageUrl || "",
    message: payload.message || "",
    warning: payload.warning || "",
    retryGuidance: payload.retryGuidance || "",
  };
};

// Reviews
export const getProductReviews = async (productId, params = {}) => {
  const response = await apiClient.get(`/reviews/product/${productId}`, { params });
  return response.data;
};

export const getReviews = async (params = {}) => {
  const response = await apiClient.get("/reviews", { params });
  return response.data;
};

export const getReviewById = async (id) => {
  const response = await apiClient.get(`/reviews/${id}`);
  return response.data;
};

export const createReview = async (reviewData) => {
  const response = await apiClient.post("/reviews", reviewData);
  return response.data;
};

export const updateReview = async (id, reviewData) => {
  const response = await apiClient.patch(`/reviews/${id}`, reviewData);
  return response.data;
};

export const deleteReview = async (id) => {
  const response = await apiClient.delete(`/reviews/${id}`);
  return response.data;
};

export const moderateReview = async (id, status) => {
  const response = await apiClient.patch(`/reviews/${id}/moderate`, { status });
  return response.data;
};

export const markReviewHelpful = async (id) => {
  const response = await apiClient.post(`/reviews/${id}/helpful`);
  return response.data;
};

// User Role Management
export const updateUserRole = async (userId, role) => {
  const response = await apiClient.patch(`/users/${userId}/role`, { role });
  return response.data;
};

export const getUsersByRole = async (role) => {
  const response = await apiClient.get(`/users/role/${role}`);
  return response.data;
};

// Auth Functions
export const requestPasswordReset = async (email) => {
  const response = await apiClient.post("/auth/forgot-password", { email });
  return response.data;
};

export const verifyEmail = async (token) => {
  const response = await apiClient.post("/auth/verify-email", { token });
  return response.data;
};

export const resendVerificationEmail = async (email) => {
  const response = await apiClient.post("/auth/resend-verification", { email });
  return response.data;
};

export const resetPassword = async (token, password) => {
  const response = await apiClient.post("/auth/reset-password", { token, password });
  return response.data;
};

// Cart Functions
export const getCart = async () => {
  const response = await apiClient.get("/cart");
  return response.data.data || response.data;
};

export const addToCartApi = async (data) => {
  const response = await apiClient.post("/cart/items", data);
  return response.data.data || response.data;
};

export const updateCartItemApi = async (id, data) => {
  const response = await apiClient.patch(`/cart/items/${id}`, data);
  return response.data.data || response.data;
};

export const removeFromCartApi = async (id) => {
  const response = await apiClient.delete(`/cart/items/${id}`);
  return response.data;
};

export const clearCartApi = async () => {
  const response = await apiClient.delete("/cart");
  return response.data;
};

/** Thrown when outfit routes need a session but `eve_access_token` is missing (see Products.js). */
export const OUTFIT_AUTH_REQUIRED = "OUTFIT_AUTH_REQUIRED";

const requireAccessTokenForOutfits = () => {
  const token = getAccessToken();
  if (!token) {
    const err = new Error("Please sign in to continue.");
    err.code = OUTFIT_AUTH_REQUIRED;
    err.status = 401;
    throw err;
  }
  return token;
};

const withOutfitAuthorization = (config = {}) => {
  const token = requireAccessTokenForOutfits();
  return {
    ...config,
    headers: {
      ...(config.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  };
};

export const getOutfits = async () => {
  const response = await apiClient.get("/outfits", withOutfitAuthorization());
  const rows = response.data?.data || [];
  if (!Array.isArray(rows)) return [];
  return rows
    .map((row) => {
      try {
        return normalizeOutfitFromApi(row);
      } catch (err) {
        console.warn("getOutfits: skipped malformed outfit row", err);
        return null;
      }
    })
    .filter(Boolean);
};

export const getOutfitById = async (id) => {
  const response = await apiClient.get(`/outfits/${id}`, withOutfitAuthorization());
  const data = response.data?.data || null;
  return normalizeOutfitFromApi(data);
};

export const createOutfit = async (payload) => {
  const response = await apiClient.post("/outfits", payload, withOutfitAuthorization());
  const data = response.data?.data || response.data;
  return normalizeOutfitFromApi(data) || data;
};

export const updateOutfit = async (id, payload) => {
  const response = await apiClient.put(`/outfits/${id}`, payload, withOutfitAuthorization());
  const data = response.data?.data || response.data;
  return normalizeOutfitFromApi(data) || data;
};

export const deleteOutfit = async (id) => {
  const response = await apiClient.delete(`/outfits/${id}`, withOutfitAuthorization());
  return response.data;
};

export const addOutfitToCart = async (id) => {
  const response = await apiClient.post(`/outfits/${id}/add-to-cart`, {}, withOutfitAuthorization());
  return response.data?.data || response.data;
};

export const validatePromoCodeApi = async ({ promoCode, subtotal, items = [], deliveryMethod = "standard" }) => {
  const response = await apiClient.post("/cart/validate-promo", {
    promoCode,
    subtotal,
    items,
    deliveryMethod,
  });
  return response.data;
};

export const getNotifications = async (params = {}) => {
  const response = await apiClient.get("/notifications", { params });
  return response.data.data || [];
};

export const getUnreadNotificationsCount = async () => {
  const response = await apiClient.get("/notifications/unread-count");
  return response.data.count || 0;
};

export const markNotificationRead = async (id) => {
  const response = await apiClient.patch(`/notifications/${id}/read`);
  return response.data;
};

export const markAllNotificationsRead = async () => {
  const response = await apiClient.post("/notifications/mark-all-read");
  return response.data;
};

export const getNotificationPreferences = async () => {
  const response = await apiClient.get("/notifications/preferences");
  return response.data.data;
};

export const updateNotificationPreferences = async (patch) => {
  const response = await apiClient.patch("/notifications/preferences", patch);
  return response.data.data;
};
