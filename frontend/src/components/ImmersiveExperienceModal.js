import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HiOutlineShoppingBag } from "react-icons/hi2";
import {
  IoAddOutline,
  IoChevronBackOutline,
  IoCameraOutline,
  IoScanOutline,
  IoCloseOutline,
  IoHeart,
  IoHeartOutline,
  IoSparklesOutline,
  IoRemoveOutline,
} from "react-icons/io5";
import {
  getDefaultProductImmersiveOption,
  PRODUCT_IMMERSIVE_TYPES,
} from "../models/productModel";
import { getColorSwatchStyle } from "../utils/colorUtils";
import AiTryOnExperience from "./AiTryOnExperience";
import { trackArAnalyticsEvent } from "../api/productsService";
import Product3DViewer from "./Product3DViewer";
import useCart from "../hooks/useCart";
import { lockBodyScroll, unlockBodyScroll } from "../utils/bodyScrollLock";

const IMMERSIVE_CLOSE_ANIMATION_MS = 260;
const IMMERSIVE_LOGO_MASK_HIDE_DELAY_MS = 1160;
const IMMERSIVE_LOGO_MASK_FALLBACK_HIDE_DELAY_MS = 2400;
function ImmersiveProductDetails({
  product,
  selectedSize,
  selectedColor,
  selectedQuantity,
  onSelectSize,
  onSelectColor,
  onDecreaseQuantity,
  onIncreaseQuantity,
  onAddToCart,
  inWishlist,
  onToggleWishlist,
}) {
  const sizeOptions = Array.isArray(product?.sizes) ? product.sizes : [];
  const colorOptions = Array.isArray(product?.colors) ? product.colors : [];

  return (
    <div className="immersive-product">
      <div className="immersive-product__head">
        <div>
          <p className="immersive-product__eyebrow">Ready to order</p>
          <h3 className="immersive-product__title">{product.title}</h3>
          <p className="immersive-product__price">{product.price} DA</p>
        </div>
        <button
          type="button"
          className={`immersive-product__wishlist ${
            inWishlist ? "immersive-product__wishlist--active" : ""
          }`.trim()}
          onClick={onToggleWishlist}
          aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
        >
          {inWishlist ? <IoHeart /> : <IoHeartOutline />}
        </button>
      </div>

      <p className="immersive-product__description">{product.description}</p>

      {sizeOptions.length ? (
        <div className="immersive-product__group">
          <p className="immersive-product__label">Size</p>
          <div className="immersive-product__sizes">
            {sizeOptions.map((size) => (
              <button
                key={size}
                type="button"
                className={`immersive-product__size ${
                  selectedSize === size ? "is-active" : ""
                }`.trim()}
                onClick={() => onSelectSize(size)}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {colorOptions.length ? (
        <div className="immersive-product__group">
          <p className="immersive-product__label">Colors</p>
          <div className="immersive-product__colors">
            {colorOptions.map((color) => (
              <button
                key={`${product.id}-${color}`}
                type="button"
                className={`immersive-product__color ${
                  selectedColor === color ? "is-active" : ""
                }`.trim()}
                onClick={() => onSelectColor(color)}
                style={getColorSwatchStyle(color)}
                title={color}
                aria-label={`Select color ${color}`}
              />
            ))}
          </div>
        </div>
      ) : null}

      <div className="immersive-product__group">
        <p className="immersive-product__label">Quantity</p>
        <div className="immersive-product__quantity">
          <button
            type="button"
            className="immersive-product__quantity-btn"
            onClick={onDecreaseQuantity}
            aria-label="Decrease quantity"
          >
            <IoRemoveOutline />
          </button>
          <span className="immersive-product__quantity-value">{selectedQuantity}</span>
          <button
            type="button"
            className="immersive-product__quantity-btn"
            onClick={onIncreaseQuantity}
            aria-label="Increase quantity"
          >
            <IoAddOutline />
          </button>
        </div>
      </div>

      <div className="immersive-product__footer">
        <button type="button" className="immersive-product__cta" onClick={onAddToCart}>
          <HiOutlineShoppingBag />
          <span>Add to cart</span>
        </button>
        <p className="immersive-product__selection">
          Selected: {selectedSize || "Default"} • {selectedColor || "Default"} • Qty{" "}
          {selectedQuantity}
        </p>
      </div>
    </div>
  );
}

function ImmersiveEmbedExperience({ option, productTitle, onBack, productId = "" }) {
  const iframeRef = useRef(null);
  const logoMaskHideTimerRef = useRef(null);
  const loadStartRef = useRef(0);
  const hasStartedLogoMaskHideRef = useRef(false);
  const logoMaskHideModeRef = useRef("idle");
  const [reloadCount, setReloadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [hasTimedOut, setHasTimedOut] = useState(false);
  const [isLogoMaskVisible, setIsLogoMaskVisible] = useState(true);

  const scheduleLogoMaskHide = useCallback(
    (delay = IMMERSIVE_LOGO_MASK_HIDE_DELAY_MS, mode = "final", shouldOverride = false) => {
      if (logoMaskHideModeRef.current === "final" && !shouldOverride) {
        return;
      }

      if (
        logoMaskHideModeRef.current === "fallback" &&
        mode === "fallback" &&
        !shouldOverride
      ) {
        return;
      }

      if (hasStartedLogoMaskHideRef.current && !shouldOverride) {
        return;
      }

      hasStartedLogoMaskHideRef.current = true;
      logoMaskHideModeRef.current = mode;
      window.clearTimeout(logoMaskHideTimerRef.current);
      logoMaskHideTimerRef.current = window.setTimeout(() => {
        setIsLogoMaskVisible(false);
      }, delay);
    },
    []
  );

  useEffect(() => {
    window.clearTimeout(logoMaskHideTimerRef.current);
    hasStartedLogoMaskHideRef.current = false;
    logoMaskHideModeRef.current = "idle";
    setReloadCount(0);
    setIsLoading(Boolean(option?.embedUrl));
    setHasError(false);
    setHasTimedOut(false);
    setIsLogoMaskVisible(true);
  }, [option?.embedUrl, option?.id]);

  useEffect(() => {
    const handleWindowBlur = () => {
      window.setTimeout(() => {
        if (document.activeElement === iframeRef.current) {
          scheduleLogoMaskHide(IMMERSIVE_LOGO_MASK_HIDE_DELAY_MS, "final", true);
        }
      }, 0);
    };

    window.addEventListener("blur", handleWindowBlur);

    return () => window.removeEventListener("blur", handleWindowBlur);
  }, [scheduleLogoMaskHide]);

  useEffect(
    () => () => {
      window.clearTimeout(logoMaskHideTimerRef.current);
    },
    []
  );

  useEffect(() => {
    const embedUrl = option?.embedUrl || "";
    if (!embedUrl) {
      setIsLoading(false);
      setHasError(true);
      setHasTimedOut(false);
      return undefined;
    }

    setIsLoading(true);
    setHasError(false);
    setHasTimedOut(false);
    loadStartRef.current = window.performance?.now?.() || Date.now();

    const timeoutId = window.setTimeout(() => {
      setHasTimedOut(true);
      setIsLoading(false);
    }, 15000);

    return () => window.clearTimeout(timeoutId);
  }, [option?.embedUrl, reloadCount]);

  const handleReload = useCallback(() => {
    window.clearTimeout(logoMaskHideTimerRef.current);
    hasStartedLogoMaskHideRef.current = false;
    logoMaskHideModeRef.current = "idle";
    setIsLoading(true);
    setHasError(false);
    setHasTimedOut(false);
    setIsLogoMaskVisible(true);
    setReloadCount((currentValue) => currentValue + 1);
  }, []);

  const handleLoad = useCallback(() => {
    setIsLoading(false);
    setHasError(false);
    setHasTimedOut(false);
    void trackArAnalyticsEvent({
      productId,
      type: "realtime",
      loadTime: Math.max(0, Math.round((window.performance?.now?.() || Date.now()) - loadStartRef.current)),
    });
  }, [productId]);

  const handleError = useCallback(() => {
    window.clearTimeout(logoMaskHideTimerRef.current);
    hasStartedLogoMaskHideRef.current = false;
    logoMaskHideModeRef.current = "idle";
    setIsLoading(false);
    setHasError(true);
  }, []);

  const handleIframeFocus = useCallback(() => {
    scheduleLogoMaskHide(IMMERSIVE_LOGO_MASK_FALLBACK_HIDE_DELAY_MS, "fallback");
  }, [scheduleLogoMaskHide]);

  const handleOpenEmbedExternal = useCallback(() => {
    const url = String(option?.embedUrl || "").trim();
    if (!url) return;
    window.open(url, "_blank", "noopener,noreferrer");
  }, [option?.embedUrl]);

  const embedUrlTrimmed = String(option?.embedUrl || "").trim();
  const insecureContext = typeof window !== "undefined" && !window.isSecureContext;

  if (!embedUrlTrimmed) {
    return (
      <div className="immersive-embed">
        <div className="immersive-embed__stage">
          {onBack ? (
            <button
              type="button"
              className="immersive-embed__back"
              onClick={onBack}
              aria-label="Back to 3D preview"
            >
              <IoChevronBackOutline />
              <span>Back to 3D</span>
            </button>
          ) : null}
          <div className="immersive-embed__overlay immersive-embed__overlay--error" role="alert">
            <p className="immersive-embed__overlay-title">AR try-on unavailable for this product.</p>
            <p className="immersive-embed__overlay-copy">
              This product does not have a Web AR experience URL configured yet.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (insecureContext) {
    return (
      <div className="immersive-embed">
        <div className="immersive-embed__stage">
          {onBack ? (
            <button
              type="button"
              className="immersive-embed__back"
              onClick={onBack}
              aria-label="Back to 3D preview"
            >
              <IoChevronBackOutline />
              <span>Back to 3D</span>
            </button>
          ) : null}
          <div className="immersive-embed__overlay immersive-embed__overlay--error" role="alert">
            <p className="immersive-embed__overlay-title">AR try-on requires HTTPS</p>
            <p className="immersive-embed__overlay-copy">
              Camera-based AR and many Web AR experiences do not work on plain HTTP (including{" "}
              <code className="immersive-embed__code">http://192.168.x.x</code>). Use an HTTPS tunnel
              (ngrok, Cloudflare Tunnel), a staging URL, or production to try this on your phone. You can
              still attempt to open the provider page in a new tab—some flows may work outside the iframe.
            </p>
            <button type="button" className="immersive-embed__retry" onClick={handleOpenEmbedExternal}>
              Open try-on in new tab
            </button>
          </div>
        </div>
      </div>
    );
  }

  const showFallback = hasError || hasTimedOut;

  return (
    <div className="immersive-embed">
      <div className="immersive-embed__stage">
        {onBack ? (
          <button
            type="button"
            className="immersive-embed__back"
            onClick={onBack}
            aria-label="Back to 3D preview"
          >
            <IoChevronBackOutline />
            <span>Back to 3D</span>
          </button>
        ) : null}
        <div className="immersive-embed__frame-shell">
          <iframe
            ref={iframeRef}
            key={`${option?.id || "embed"}-${reloadCount}`}
            src={embedUrlTrimmed}
            title={`${option?.label || "Immersive"} experience for ${productTitle}`}
            className={`immersive-embed__frame ${
              showFallback || isLoading ? "is-hidden" : ""
            }`.trim()}
            allow="camera; gyroscope; accelerometer; magnetometer; xr-spatial-tracking; microphone"
            loading="eager"
            onLoad={handleLoad}
            onError={handleError}
            onFocus={handleIframeFocus}
          />
          {isLogoMaskVisible ? (
            <div className="immersive-embed__logo-mask" aria-hidden="true">
              <img
                src="/images/ARlogo.png"
                alt=""
                className="immersive-embed__logo-mask-image"
              />
            </div>
          ) : null}
        </div>

        {isLoading ? (
          <div className="immersive-embed__overlay" role="status" aria-live="polite">
            <div className="immersive-embed__loader" aria-hidden="true">
              <span className="immersive-embed__spinner" />
              <span className="immersive-embed__skeleton immersive-embed__skeleton--wide" />
              <span className="immersive-embed__skeleton immersive-embed__skeleton--mid" />
              <span className="immersive-embed__skeleton immersive-embed__skeleton--card" />
            </div>
            <div>
              <p className="immersive-embed__overlay-title">Loading immersive experience</p>
              <p className="immersive-embed__overlay-copy">
                Preparing {option?.label || "your preview"} with a smoother transition...
              </p>
            </div>
          </div>
        ) : null}

        {showFallback ? (
          <div className="immersive-embed__overlay immersive-embed__overlay--error" role="alert">
            <p className="immersive-embed__overlay-title">Immersive experience unavailable</p>
            <p className="immersive-embed__overlay-copy">
              We could not load this preview in the frame (blocked, offline, or provider error). Try opening
              it in a new tab, or reload.
            </p>
            <div className="immersive-embed__retry-row">
              <button type="button" className="immersive-embed__retry" onClick={handleOpenEmbedExternal}>
                Open in new tab
              </button>
              <button type="button" className="immersive-embed__retry immersive-embed__retry--secondary" onClick={handleReload}>
                Reload experience
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ImmersiveExperienceModal({ isOpen, onClose, options, product, initialOptionId = "" }) {
  const { addToCart, isInWishlist, toggleWishlist } = useCart();
  const closeButtonRef = useRef(null);
  const contentRef = useRef(null);
  const closeTimerRef = useRef(null);
  const [activeOptionId, setActiveOptionId] = useState("");
  const [isRendered, setIsRendered] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedQuantity, setSelectedQuantity] = useState(1);

  const threeDOption = useMemo(
    () => options.find((option) => option.id === PRODUCT_IMMERSIVE_TYPES.THREE_D) || null,
    [options]
  );
  const realtimeOption = useMemo(
    () =>
      options.find(
        (option) =>
          option.id === PRODUCT_IMMERSIVE_TYPES.AR ||
          option.id === PRODUCT_IMMERSIVE_TYPES.VIRTUAL_TRY_ON
      ) || null,
    [options]
  );
  const aiTryOnOption = useMemo(
    () => options.find((option) => option.id === PRODUCT_IMMERSIVE_TYPES.AI_TRY_ON) || null,
    [options]
  );
  const activeOption = useMemo(
    () => options.find((option) => option.id === activeOptionId) || null,
    [activeOptionId, options]
  );

  useEffect(() => {
    if (isOpen) {
      window.clearTimeout(closeTimerRef.current);
      setIsRendered(true);
      setIsClosing(false);
      return undefined;
    }

    if (!isRendered) {
      return undefined;
    }

    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setIsRendered(false);
      setIsClosing(false);
    }, IMMERSIVE_CLOSE_ANIMATION_MS);

    return () => window.clearTimeout(closeTimerRef.current);
  }, [isOpen, isRendered]);

  useEffect(
    () => () => {
      window.clearTimeout(closeTimerRef.current);
    },
    []
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const preferredOption = options.find((option) => option.id === initialOptionId) || null;
    const defaultOption =
      preferredOption ||
      options.find((option) => option.id === PRODUCT_IMMERSIVE_TYPES.THREE_D) ||
      getDefaultProductImmersiveOption(options);
    setActiveOptionId(defaultOption?.id || "");
  }, [initialOptionId, isOpen, options]);

  useEffect(() => {
    if (!isOpen || !product) {
      return;
    }

    setSelectedSize(product.sizes?.[0] || "");
    setSelectedColor(product.colors?.[0] || "");
    setSelectedQuantity(1);
  }, [isOpen, product]);

  useEffect(() => {
    if (!isRendered) {
      return undefined;
    }

    lockBodyScroll();

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    const focusFrameId = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
      if (contentRef.current) {
        contentRef.current.scrollTop = 0;
      }
    });

    window.addEventListener("keydown", onKeyDown);

    return () => {
      unlockBodyScroll();
      window.removeEventListener("keydown", onKeyDown);
      window.cancelAnimationFrame(focusFrameId);
    };
  }, [isRendered, onClose]);

  if (!isRendered || !product || !options.length || !activeOption) {
    return null;
  }

  if (typeof document === "undefined") {
    return null;
  }

  const isEmbeddedOption =
    activeOption.id === PRODUCT_IMMERSIVE_TYPES.AR ||
    activeOption.id === PRODUCT_IMMERSIVE_TYPES.VIRTUAL_TRY_ON;
  const isAiTryOnOption = activeOption.id === PRODUCT_IMMERSIVE_TYPES.AI_TRY_ON;
  const modalStateClassName = isClosing ? "is-closing" : "is-open";
  const inWishlist = Boolean(product && isInWishlist(product.id));
  const viewerActions = [
    realtimeOption
      ? {
          id: realtimeOption.id,
          label: realtimeOption.label,
          onClick: () => setActiveOptionId(realtimeOption.id),
          icon:
            realtimeOption.id === PRODUCT_IMMERSIVE_TYPES.VIRTUAL_TRY_ON
              ? IoCameraOutline
              : IoScanOutline,
        }
      : null,
    aiTryOnOption
      ? {
          id: aiTryOnOption.id,
          label: aiTryOnOption.label,
          onClick: () => setActiveOptionId(aiTryOnOption.id),
          icon: IoSparklesOutline,
        }
      : null,
  ].filter(Boolean);

  return createPortal(
    <div
      className={`immersive-modal ${modalStateClassName}`.trim()}
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isClosing) {
          onClose?.();
        }
      }}
    >
      <section
        className={`immersive-modal__panel ${modalStateClassName}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="immersive-modal-title"
      >
        <button
          ref={closeButtonRef}
          type="button"
          className="immersive-modal__close"
          onClick={onClose}
          aria-label="Close immersive preview"
        >
          <IoCloseOutline />
        </button>

        <div
          ref={contentRef}
          className="immersive-modal__content immersive-modal__content--minimal"
        >
          <h2 id="immersive-modal-title" className="sr-only">
            Immersive preview for {product.title}
          </h2>

          <div
            id={`immersive-panel-${activeOption.id}`}
            className={`immersive-modal__body ${
              isEmbeddedOption
                ? "immersive-modal__body--embed"
                : isAiTryOnOption
                  ? "immersive-modal__body--ai"
                : "immersive-modal__body--viewer"
            }`.trim()}
            role="tabpanel"
            aria-label={activeOption.label}
          >
            {activeOption.id === PRODUCT_IMMERSIVE_TYPES.THREE_D ? (
              <>
                <Product3DViewer
                  modelUrl={activeOption.modelUrl}
                  productTitle={product.title}
                  cameraActions={viewerActions}
                  productId={product.id}
                />
                <ImmersiveProductDetails
                  product={product}
                  selectedSize={selectedSize || product.sizes?.[0] || ""}
                  selectedColor={selectedColor || product.colors?.[0] || ""}
                  selectedQuantity={selectedQuantity}
                  onSelectSize={setSelectedSize}
                  onSelectColor={setSelectedColor}
                  onDecreaseQuantity={() =>
                    setSelectedQuantity((currentValue) => Math.max(1, currentValue - 1))
                  }
                  onIncreaseQuantity={() =>
                    setSelectedQuantity((currentValue) => currentValue + 1)
                  }
                  onAddToCart={() =>
                    addToCart(product, {
                      selectedSize: selectedSize || product.sizes?.[0] || "Default",
                      selectedColor: selectedColor || product.colors?.[0] || "Default",
                      quantity: selectedQuantity,
                    })
                  }
                  inWishlist={inWishlist}
                  onToggleWishlist={() => toggleWishlist(product)}
                />
              </>
            ) : activeOption.id === PRODUCT_IMMERSIVE_TYPES.AI_TRY_ON ? (
              <AiTryOnExperience
                option={activeOption}
                product={product}
                onBack={threeDOption ? () => setActiveOptionId(threeDOption.id) : null}
              />
            ) : (
              <ImmersiveEmbedExperience
                option={activeOption}
                productTitle={product.title}
                onBack={threeDOption ? () => setActiveOptionId(threeDOption.id) : null}
                productId={product.id}
              />
            )}
          </div>
        </div>
      </section>
    </div>,
    document.body
  );
}

export default ImmersiveExperienceModal;
