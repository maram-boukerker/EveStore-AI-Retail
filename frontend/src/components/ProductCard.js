import { useMemo, useState } from "react";
import { FiBox, FiEye } from "react-icons/fi";
import { HiOutlineShoppingBag } from "react-icons/hi2";
import { IoHeart, IoHeartOutline } from "react-icons/io5";
import { IoStar } from "react-icons/io5";
import ImmersiveExperienceModal from "./ImmersiveExperienceModal";
import useCart from "../hooks/useCart";
import useFeatureFlags from "../hooks/useFeatureFlags";
import { getProductImmersiveOptions } from "../models/productModel";
import { getColorSwatchStyle } from "../utils/colorUtils";

function ProductCard({
  product,
  onClick,
  className = "",
  showColors = true,
  showCart = true,
  showRating = false,
  ratingCount = 5,
}) {
  const { toggleWishlist, isInWishlist } = useCart();
  const { isFeatureEnabled } = useFeatureFlags();
  const [isImmersiveModalOpen, setIsImmersiveModalOpen] = useState(false);
  const inWishlist = isInWishlist(product.id);
  const productColors = Array.isArray(product.colors) ? product.colors.slice(0, 5) : [];
  const immersiveOptions = useMemo(
    () => (isFeatureEnabled("ar") ? getProductImmersiveOptions(product) : []),
    [isFeatureEnabled, product]
  );
  const hasImmersiveOptions = immersiveOptions.length > 0;
  const isOutOfStock = Number(product.stock || 0) <= 0;

  const handleKeyDown = (event) => {
    if ((event.key === "Enter" || event.key === " ") && onClick) {
      event.preventDefault();
      onClick();
    }
  };

  const handleWishlistClick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggleWishlist(product);
  };

  const handleViewClick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (onClick) {
      onClick();
    }
  };

  const handleImmersiveClick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsImmersiveModalOpen(true);
  };

  return (
    <>
      <article
        className={`product-card ${className}`.trim()}
        onClick={onClick}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={0}
        aria-label={`Open details for ${product.title}`}
      >
        <div className="product-card__media">
          <img
            src={product.image}
            alt={product.title}
            className="product-card__image"
            loading="lazy"
            decoding="async"
            sizes="(max-width: 760px) 48vw, (max-width: 1024px) 33vw, 24vw"
            onError={(event) => {
              event.currentTarget.src = "/images/gigi.jpg";
            }}
          />
          {isOutOfStock ? (
            <span className="product-card__stock-badge">Out of Stock</span>
          ) : null}
          {hasImmersiveOptions ? (
            <button
              type="button"
              className="product-card__immersive"
              onClick={handleImmersiveClick}
              aria-label={`Open immersive preview for ${product.title}`}
              title="Open immersive preview"
            >
              <FiBox />
              <span className="product-card__immersive-label">Open immersive preview</span>
            </button>
          ) : null}
          <button
            type="button"
            className={`product-card__wishlist ${
              inWishlist ? "product-card__wishlist--active" : ""
            }`.trim()}
            onClick={handleWishlistClick}
            aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
          >
            {inWishlist ? <IoHeart /> : <IoHeartOutline />}
          </button>
          <span className="product-card__hover-overlay" aria-hidden="true" />
          <button
            type="button"
            className="product-card__view"
            onClick={handleViewClick}
            aria-label={`View ${product.title}`}
          >
            <FiEye />
          </button>
        </div>
        <div className="product-card__content">
          <h3 className="product-card__title">{product.title}</h3>
          <div className="product-card__meta-row">
            <p className="product-card__price">{product.price} DA</p>
            {showCart ? (
              <span className="product-card__cart">
                <HiOutlineShoppingBag />
              </span>
            ) : null}
          </div>
          {showRating ? (
            <div className="product-card__rating" aria-label={`${ratingCount} stars`}>
              {Array.from({ length: ratingCount }).map((_, index) => (
                <IoStar key={index} className="product-card__star" />
              ))}
            </div>
          ) : null}
          {showColors && !showRating ? (
            <div className="product-card__colors" aria-hidden="true">
              {productColors.map((color) => (
                <span
                  key={`${product.id}-${color}`}
                  className="product-card__dot"
                  style={getColorSwatchStyle(color)}
                  title={color}
                />
              ))}
            </div>
          ) : null}
        </div>
      </article>

      <ImmersiveExperienceModal
        isOpen={isImmersiveModalOpen}
        onClose={() => setIsImmersiveModalOpen(false)}
        options={immersiveOptions}
        product={product}
      />
    </>
  );
}

export default ProductCard;
