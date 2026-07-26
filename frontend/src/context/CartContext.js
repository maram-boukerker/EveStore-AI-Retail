import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import useAuth from "../hooks/useAuth";
import {
  addToCartApi as apiAddCartItem,
  addToWishlist as apiAddToWishlist,
  clearCartApi as apiClearCart,
  getCart as apiGetCart,
  getPersonalizedPromotion,
  getWishlist as apiGetWishlist,
  removeFromCartApi as apiRemoveCartItem,
  removeFromWishlist as apiRemoveFromWishlist,
  updateCartItemApi as apiUpdateCartItem,
} from "../api/productsService";

const CART_STORAGE_PREFIX = "eve_cart_v2";
const WISHLIST_STORAGE_PREFIX = "eve_wishlist_v2";
const PROMO_STORAGE_PREFIX = "eve_cart_promo_v1";

const CartContext = createContext(null);

const toSafeToken = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");

const createLineId = (productId, variantId, size, color) =>
  `${String(productId)}__${toSafeToken(variantId)}__${toSafeToken(size)}__${toSafeToken(color)}`;

const getScopedKey = (prefix, userId) =>
  `${prefix}_${userId !== null && userId !== undefined ? String(userId) : "guest"}`;

const safeJsonParse = (rawValue) => {
  try {
    return JSON.parse(rawValue);
  } catch (error) {
    return null;
  }
};

const localizeWishlistText = (value, fallback = "Product") => {
  if (typeof value === "string") {
    return value;
  }

  if (value && typeof value === "object") {
    return value.en || value.ar || value.fr || Object.values(value).find(Boolean) || fallback;
  }

  return fallback;
};

const localizeProductText = (value, fallback = "Product") => {
  if (typeof value === "string") {
    return value;
  }

  if (value && typeof value === "object") {
    return value.en || value.ar || value.fr || Object.values(value).find(Boolean) || fallback;
  }

  return fallback;
};

const normalizeOptionList = (value) =>
  Array.isArray(value)
    ? value.map((entry) => (typeof entry === "string" ? entry.trim() : "")).filter(Boolean)
    : [];

const getDefaultSize = (item) => normalizeOptionList(item?.sizes)[0] || "";
const getDefaultColor = (item) => normalizeOptionList(item?.colors)[0] || "";

const mapBackendCartItem = (item) => {
  const product = item?.product || {};
  const sizes = normalizeOptionList(product.sizes);
  const colors = normalizeOptionList(product.colors);
  const selectedSize = item?.size || getDefaultSize({ sizes });
  const selectedColor = item?.color || getDefaultColor({ colors });
  const lineProductId = item?.productId || product.id || item?.id;
  const title = localizeProductText(product.name, "Product");

  return {
    id: lineProductId,
    productId: lineProductId,
    cartItemId: item?.id,
    lineId: createLineId(lineProductId, item?.variantId, selectedSize, selectedColor),
    title,
    name: title,
    slug: product.slug || lineProductId,
    price: Number(item?.unitPrice ?? product.price ?? 0) || 0,
    compareAtPrice:
      item?.compareAtPrice !== undefined && item?.compareAtPrice !== null
        ? Number(item.compareAtPrice) || null
        : product.compareAtPrice !== undefined && product.compareAtPrice !== null
          ? Number(product.compareAtPrice) || null
          : null,
    image: product.image || product.images?.[0] || "",
    images: Array.isArray(product.images) ? product.images : [],
    quantity: Number(item?.quantity) || 1,
    variantId: item?.variantId || null,
    variantSku: item?.variantSku || null,
    selectedSize,
    selectedColor,
    sizes,
    colors,
    variants: product.variants || null,
    stock: Number(product.stock ?? 0) || 0,
  };
};

const normalizeCartItem = (item) => {
  const size = item.selectedSize || getDefaultSize(item) || "";
  const color = item.selectedColor || getDefaultColor(item) || "";
  const lineId = createLineId(item.id, item.variantId, size, color);
  const quantity = Number(item.quantity);

  return {
    ...item,
    lineId,
    selectedSize: size,
    selectedColor: color,
    quantity: Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 1,
  };
};

const normalizeWishlistItem = (item) => {
  const product = item?.product || item;

  if (!product || !product.id) {
    return {
      ...item,
      id: item?.id,
    };
  }

  const title = item.title || item.name || localizeWishlistText(product.name, "Product");
  const images =
    Array.isArray(product.images) && product.images.length
      ? product.images
      : Array.isArray(item.images) && item.images.length
        ? item.images
        : [product.image || item.image].filter(Boolean);

  return {
    ...product,
    wishlistItemId: item?.product ? item.id : item.wishlistItemId || null,
    id: product.id,
    productId: product.id,
    title,
    name: title,
    slug: product.slug || item.slug || product.id,
    price: Number(product.price ?? item.price ?? 0) || 0,
    image: product.image || images[0] || "",
    images,
    colors: Array.isArray(product.colors) ? product.colors : Array.isArray(item.colors) ? item.colors : [],
    sizes: Array.isArray(product.sizes) ? product.sizes : Array.isArray(item.sizes) ? item.sizes : [],
    stock: Number(product.stock ?? item.stock ?? 0) || 0,
    categoryId: product.categoryId || item.categoryId || product.category?.id || null,
  };
};

export function CartProvider({ children }) {
  const { currentUser, isAuthenticated } = useAuth();
  const scopedUserId = currentUser?.id ?? null;

  const [cartItems, setCartItems] = useState([]);
  const [wishlistItems, setWishlistItems] = useState([]);
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [isPromoHydrated, setIsPromoHydrated] = useState(false);
  const segmentPromoTimeoutRef = useRef(null);
  const lastSegmentPromoIdRef = useRef(null);

  useEffect(() => {
    const loadWishlist = async () => {
      if (isAuthenticated && currentUser) {
        try {
          const backendWishlist = await apiGetWishlist();
          if (Array.isArray(backendWishlist)) {
            setWishlistItems(backendWishlist.map(normalizeWishlistItem));
          }
        } catch (error) {
          const wishlistKey = getScopedKey(WISHLIST_STORAGE_PREFIX, currentUser.id);
          const storedWishlist = safeJsonParse(window.localStorage.getItem(wishlistKey) || "[]");
          setWishlistItems(
            Array.isArray(storedWishlist)
              ? storedWishlist.map(normalizeWishlistItem).filter((item) => item.id)
              : []
          );
        }
      } else {
        const wishlistKey = getScopedKey(WISHLIST_STORAGE_PREFIX, scopedUserId);
        const storedWishlist = safeJsonParse(window.localStorage.getItem(wishlistKey) || "[]");
        setWishlistItems(
          Array.isArray(storedWishlist)
            ? storedWishlist.map(normalizeWishlistItem).filter((item) => item.id)
            : []
        );
      }
    };

    loadWishlist();
  }, [isAuthenticated, currentUser, scopedUserId]);

  useEffect(() => {
    const loadCart = async () => {
      if (isAuthenticated && currentUser) {
        try {
          const backendCart = await apiGetCart();
          if (backendCart && Array.isArray(backendCart.items)) {
            const items = backendCart.items.map(mapBackendCartItem);
            setCartItems(items);
            return;
          }
        } catch (error) {
          console.error('Failed to load cart from backend:', error);
        }
      }

      const cartKey = getScopedKey(CART_STORAGE_PREFIX, scopedUserId);
      const storedCart = safeJsonParse(window.localStorage.getItem(cartKey) || "[]");
      setCartItems(
        Array.isArray(storedCart) ? storedCart.map(normalizeCartItem).filter((item) => item.id) : []
      );
    };

    loadCart();
  }, [isAuthenticated, currentUser, scopedUserId]);

  useEffect(() => {
    const cartKey = getScopedKey(CART_STORAGE_PREFIX, scopedUserId);
    window.localStorage.setItem(cartKey, JSON.stringify(cartItems));
  }, [cartItems, scopedUserId]);

  useEffect(() => {
    if (!isAuthenticated) {
      const wishlistKey = getScopedKey(WISHLIST_STORAGE_PREFIX, scopedUserId);
      window.localStorage.setItem(wishlistKey, JSON.stringify(wishlistItems));
    }
  }, [wishlistItems, scopedUserId, isAuthenticated]);

  useEffect(() => {
    const promoKey = getScopedKey(PROMO_STORAGE_PREFIX, scopedUserId);
    setIsPromoHydrated(false);
    const storedPromo = safeJsonParse(window.localStorage.getItem(promoKey) || "null");
    const validStoredPromo = storedPromo && typeof storedPromo === "object" ? storedPromo : null;
    const isStoredSegmentPromo = validStoredPromo?.autoApplied && validStoredPromo?.source === "segment";
    setAppliedPromo(isStoredSegmentPromo ? null : validStoredPromo);
    setIsPromoHydrated(true);
  }, [scopedUserId]);

  useEffect(() => {
    if (!isPromoHydrated) {
      return;
    }

    const promoKey = getScopedKey(PROMO_STORAGE_PREFIX, scopedUserId);

    if (appliedPromo?.autoApplied && appliedPromo?.source === "segment") {
      window.localStorage.removeItem(promoKey);
    } else {
      window.localStorage.setItem(promoKey, JSON.stringify(appliedPromo));
    }
  }, [appliedPromo, isPromoHydrated, scopedUserId]);

  useEffect(() => {
    if (cartItems.length === 0 && appliedPromo && !appliedPromo.keepWhenCartEmpty) {
      setAppliedPromo(null);
    }
  }, [appliedPromo, cartItems.length]);

  useEffect(() => {
    if (!isAuthenticated || !currentUser || !isPromoHydrated) {
      if (appliedPromo?.autoApplied && appliedPromo?.source === "segment") {
        setAppliedPromo(null);
        lastSegmentPromoIdRef.current = null;
      }
      return;
    }

    if (segmentPromoTimeoutRef.current) {
      clearTimeout(segmentPromoTimeoutRef.current);
    }

    const fetchSegmentPromo = async () => {
      try {
        console.log('[PROMO] Fetching personalized promo (debounced)...');
        const data = await getPersonalizedPromotion();
        
        const promo = data?.promotion || null;
        const promoId = promo?.id || null;

        if (promoId === lastSegmentPromoIdRef.current) {
          console.log('[PROMO] Same promo as before, no state update needed');
          return;
        }

        lastSegmentPromoIdRef.current = promoId;

        if (!promo) {
          console.log('[PROMO] No segment promo from API, clearing if segment');
          if (appliedPromo?.autoApplied && appliedPromo?.source === "segment") {
            setAppliedPromo(null);
          }
          return;
        }

        if (appliedPromo && !(appliedPromo.autoApplied && appliedPromo.source === "segment")) {
          console.log('[PROMO] Manual promo exists, not applying segment promo');
          return;
        }

        console.log('[PROMO] Applying segment promo:', promo.code);
        setAppliedPromo({
          promoCode: promo.code,
          promotionId: promo.id,
          promotionType: promo.type,
          promotionValue: promo.value,
          minOrderAmount: promo.minOrderAmount,
          autoApplied: true,
          keepWhenCartEmpty: false,
          source: "segment",
          segmentName: promo.segmentName || "",
        });
      } catch (error) {
        console.error('[PROMO] Failed to fetch personalized promo:', error);
      }
    };

    segmentPromoTimeoutRef.current = setTimeout(fetchSegmentPromo, 500);

    return () => {
      if (segmentPromoTimeoutRef.current) {
        clearTimeout(segmentPromoTimeoutRef.current);
      }
    };
  }, [isAuthenticated, currentUser, isPromoHydrated]);

  const addToCart = useCallback(async (product, options = {}) => {
    if (!product || !product.id) {
      return;
    }

    const selectedSize = options.selectedSize || getDefaultSize(product) || "";
    const selectedColor = options.selectedColor || getDefaultColor(product) || "";
    const selectedVariantId = options.variantId || null;
    const quantityToAdd = Number(options.quantity);
    const quantity = Number.isFinite(quantityToAdd) && quantityToAdd > 0 ? Math.floor(quantityToAdd) : 1;
    const lineId = createLineId(product.id, selectedVariantId, selectedSize, selectedColor);

    if (isAuthenticated && currentUser) {
      try {
        await apiAddCartItem({
          productId: product.id,
          variantId: selectedVariantId,
          quantity,
          size: normalizeOptionList(product.sizes).length ? selectedSize : null,
          color: normalizeOptionList(product.colors).length ? selectedColor : null,
        });
        const backendCart = await apiGetCart();
        if (backendCart && Array.isArray(backendCart.items)) {
          const items = backendCart.items.map(mapBackendCartItem);
          setCartItems(items);
        }
      } catch (error) {
        console.error('Failed to add to cart:', error);
      }
    } else {
      const matchingVariant =
        Array.isArray(product.variants) && product.variants.length
          ? product.variants.find((variant) => {
              if (selectedVariantId && variant.id === selectedVariantId) {
                return true;
              }

              const sizeMatches = !selectedSize || !variant.size || variant.size === selectedSize;
              const colorMatches = !selectedColor || !variant.color || variant.color === selectedColor;
              return sizeMatches && colorMatches;
            })
          : null;

      setCartItems((prevItems) => {
        const existingItem = prevItems.find((item) => item.lineId === lineId);

        if (existingItem) {
          return prevItems.map((item) =>
            item.lineId === lineId ? { ...item, quantity: item.quantity + quantity } : item
          );
        }

        return [
          ...prevItems,
          normalizeCartItem({
            ...product,
            price:
              matchingVariant?.price !== undefined && matchingVariant?.price !== null
                ? Number(matchingVariant.price) || Number(product.price) || 0
                : Number(product.price) || 0,
            quantity,
            variantId: matchingVariant?.id || selectedVariantId,
            variantSku: matchingVariant?.sku || null,
            selectedSize,
            selectedColor,
            sizes: normalizeOptionList(product.sizes),
            colors: normalizeOptionList(product.colors),
            lineId,
          }),
        ];
      });
    }
  }, [isAuthenticated, currentUser]);

  const updateCartQuantity = useCallback(async (lineId, quantity) => {
    const nextQuantity = Number(quantity);
    if (!Number.isFinite(nextQuantity)) {
      return;
    }

    if (isAuthenticated && currentUser) {
      try {
        const targetItem = cartItems.find(item => item.lineId === lineId || item.id === lineId);
        if (targetItem && targetItem.cartItemId) {
          if (nextQuantity <= 0) {
            await apiRemoveCartItem(targetItem.cartItemId);
          } else {
            await apiUpdateCartItem(targetItem.cartItemId, { quantity: Math.floor(nextQuantity) });
          }
          const backendCart = await apiGetCart();
          if (backendCart && Array.isArray(backendCart.items)) {
            const items = backendCart.items.map(mapBackendCartItem);
            setCartItems(items);
          }
        }
      } catch (error) {
        console.error('Failed to update cart:', error);
      }
    } else {
      setCartItems((prevItems) => {
        if (nextQuantity <= 0) {
          return prevItems.filter((item) => item.lineId !== lineId && item.id !== lineId);
        }

        return prevItems.map((item) =>
          item.lineId === lineId || item.id === lineId
            ? { ...item, quantity: Math.max(1, Math.floor(nextQuantity)) }
            : item
        );
      });
    }
  }, [isAuthenticated, currentUser, cartItems]);

  const updateCartItemOptions = useCallback(async (lineId, { selectedSize, selectedColor }) => {
    const target = cartItems.find((item) => item.lineId === lineId || item.id === lineId);
    if (!target) {
      return;
    }

    const nextSize = selectedSize || target.selectedSize || getDefaultSize(target) || "";
    const nextColor = selectedColor || target.selectedColor || getDefaultColor(target) || "";

    if (isAuthenticated && currentUser && target.productId) {
      if (!target.cartItemId) {
        return;
      }

      try {
        await apiUpdateCartItem(target.cartItemId, {
          size: normalizeOptionList(target.sizes).length ? nextSize : null,
          color: normalizeOptionList(target.colors).length ? nextColor : null,
        });
        const backendCart = await apiGetCart();
        if (backendCart && Array.isArray(backendCart.items)) {
          const items = backendCart.items.map(mapBackendCartItem);
          setCartItems(items);
        }
      } catch (error) {
        console.error('Failed to update cart item options:', error);
        throw error;
      }
    } else {
      const matchingVariant =
        Array.isArray(target.variants) && target.variants.length
          ? target.variants.find((variant) => {
              const sizeMatches = !nextSize || !variant.size || variant.size === nextSize;
              const colorMatches = !nextColor || !variant.color || variant.color === nextColor;
              return sizeMatches && colorMatches;
            })
          : null;
      const nextVariantId = matchingVariant?.id || null;
      const nextLineId = createLineId(target.id, nextVariantId, nextSize, nextColor);

      setCartItems((prevItems) => {
        if (nextLineId === target.lineId) {
          return prevItems.map((item) =>
            item.lineId === target.lineId
              ? {
                  ...item,
                  variantId: nextVariantId,
                  variantSku: matchingVariant?.sku || null,
                  price:
                    matchingVariant?.price !== undefined && matchingVariant?.price !== null
                      ? Number(matchingVariant.price) || Number(item.price) || 0
                      : item.price,
                  selectedSize: nextSize,
                  selectedColor: nextColor,
                }
              : item
          );
        }

        const existingLine = prevItems.find((item) => item.lineId === nextLineId);
        if (existingLine) {
          return prevItems
            .filter((item) => item.lineId !== target.lineId)
            .map((item) =>
              item.lineId === nextLineId ? { ...item, quantity: item.quantity + target.quantity } : item
            );
        }

        return prevItems.map((item) =>
          item.lineId === target.lineId
            ? {
                ...item,
                lineId: nextLineId,
                variantId: nextVariantId,
                variantSku: matchingVariant?.sku || null,
                price:
                  matchingVariant?.price !== undefined && matchingVariant?.price !== null
                    ? Number(matchingVariant.price) || Number(item.price) || 0
                    : item.price,
                selectedSize: nextSize,
                selectedColor: nextColor,
              }
            : item
        );
      });
    }
  }, [isAuthenticated, currentUser, cartItems]);

  const removeFromCart = useCallback(async (targetId) => {
    if (isAuthenticated && currentUser) {
      try {
        const targetItem = cartItems.find(item => item.lineId === targetId || item.id === targetId);
        if (targetItem && targetItem.cartItemId) {
          await apiRemoveCartItem(targetItem.cartItemId);
          const backendCart = await apiGetCart();
          if (backendCart && Array.isArray(backendCart.items)) {
            const items = backendCart.items.map(mapBackendCartItem);
            setCartItems(items);
          }
        }
      } catch (error) {
        console.error('Failed to remove from cart:', error);
      }
    } else {
      setCartItems((prevItems) =>
        prevItems.filter((item) => item.lineId !== targetId && item.id !== targetId)
      );
    }
  }, [isAuthenticated, currentUser, cartItems]);

  const clearCart = useCallback(async () => {
    if (isAuthenticated && currentUser) {
      try {
        await apiClearCart();
        setCartItems([]);
        setAppliedPromo(null);
      } catch (error) {
        console.error('Failed to clear cart:', error);
      }
    } else {
      setCartItems([]);
      setAppliedPromo(null);
    }
  }, [isAuthenticated, currentUser]);

  const addToWishlist = useCallback(async (product) => {
    if (!product || !product.id) {
      return;
    }

    if (isAuthenticated && currentUser) {
      try {
        const createdItem = await apiAddToWishlist(product.id);
        const normalizedItem = normalizeWishlistItem(createdItem || product);
        setWishlistItems((prevItems) => {
          if (prevItems.some((item) => item.id === product.id)) {
            return prevItems;
          }
          return [...prevItems, normalizedItem];
        });
      } catch (error) {
        console.error("Failed to add to wishlist:", error);
      }
    } else {
      setWishlistItems((prevItems) => {
        if (prevItems.some((item) => item.id === product.id)) {
          return prevItems;
        }
        return [...prevItems, normalizeWishlistItem(product)];
      });
    }
  }, [isAuthenticated, currentUser]);

  const removeFromWishlist = useCallback(async (productId) => {
    if (isAuthenticated && currentUser) {
      try {
        await apiRemoveFromWishlist(productId);
      } catch (error) {
        console.error("Failed to remove from wishlist:", error);
      }
    }
    setWishlistItems((prevItems) => prevItems.filter((item) => item.id !== productId));
  }, [isAuthenticated, currentUser]);

  const toggleWishlist = useCallback((product) => {
    if (!product || !product.id) {
      return;
    }

    const exists = wishlistItems.some((item) => item.id === product.id);
    if (exists) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product);
    }
  }, [wishlistItems, addToWishlist, removeFromWishlist]);

  const isInWishlist = useCallback(
    (productId) => wishlistItems.some((item) => item.id === productId),
    [wishlistItems]
  );

  const moveWishlistItemToCart = (productId) => {
    const targetProduct = wishlistItems.find((item) => item.id === productId);
    if (!targetProduct) {
      return;
    }
    addToCart(targetProduct);
    removeFromWishlist(productId);
  };

  const clearWishlist = () => {
    setWishlistItems([]);
  };

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated || !currentUser) {
      return;
    }
    try {
      const backendCart = await apiGetCart();
      if (backendCart && Array.isArray(backendCart.items)) {
        const items = backendCart.items.map(mapBackendCartItem);
        setCartItems(items);
      }
    } catch (error) {
      console.error("Failed to refresh cart:", error);
    }
  }, [isAuthenticated, currentUser]);

  const setCartPromo = useCallback((promo) => {
    setAppliedPromo(promo && typeof promo === "object" ? promo : null);
  }, []);

  const clearAppliedPromo = useCallback(() => {
    setAppliedPromo(null);
  }, []);

  const totalItems = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const subtotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + Number(item.price || 0) * item.quantity, 0),
    [cartItems]
  );

  const totalPrice = subtotal;
  const wishlistCount = useMemo(() => wishlistItems.length, [wishlistItems]);

  const value = {
    cartItems,
    addToCart,
    updateCartQuantity,
    updateCartItemOptions,
    removeFromCart,
    clearCart,
    refreshCart,
    appliedPromo,
    setCartPromo,
    clearAppliedPromo,
    totalItems,
    totalPrice,
    subtotal,
    wishlistItems,
    addToWishlist,
    removeFromWishlist,
    toggleWishlist,
    isInWishlist,
    moveWishlistItemToCart,
    clearWishlist,
    wishlistCount,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export default CartContext;
