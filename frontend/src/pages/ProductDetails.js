import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { HiOutlineShoppingBag } from "react-icons/hi2";
import {
  IoAddOutline,
  IoArrowBack,
  IoCloudUploadOutline,
  IoHeart,
  IoHeartOutline,
  IoRemoveOutline,
  IoScanOutline,
  IoStar,
  IoStarOutline,
} from "react-icons/io5";
import {
  createReview,
  getCategories,
  getCollections,
  getProductById,
  getProductReviews,
} from "../api/productsService";
import ImmersiveExperienceModal from "../components/ImmersiveExperienceModal";
import ProductImageGallery from "../components/ProductImageGallery";
import useCart from "../hooks/useCart";
import useAuth from "../hooks/useAuth";
import useFeatureFlags from "../hooks/useFeatureFlags";
import { getColorSwatchStyle } from "../utils/colorUtils";
import {
  getDefaultProductImmersiveOption,
  getProductImmersiveOptions,
  hasProductImmersiveExperience,
  normalizeProduct,
  PRODUCT_IMMERSIVE_TYPES,
} from "../models/productModel";

const formatReviewDate = (dateValue) => {
  const parsedDate = new Date(dateValue);
  if (Number.isNaN(parsedDate.getTime())) {
    return "";
  }

  return parsedDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const getUserDisplayName = (user) => {
  if (!user) {
    return "User";
  }

  return (
    user.name ||
    `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
    user.email ||
    "User"
  );
};

function ProductDetails({ onRequireSignIn }) {
  const { id } = useParams();
  const { addToCart, isInWishlist, toggleWishlist } = useCart();
  const { currentUser } = useAuth();
  const { isFeatureEnabled } = useFeatureFlags();

  const [product, setProduct] = useState(null);
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState({ averageRating: 0, totalReviews: 0 });
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewImage, setReviewImage] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitMessage, setSubmitMessage] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isImmersiveModalOpen, setIsImmersiveModalOpen] = useState(false);
  const [preferredImmersiveOptionId, setPreferredImmersiveOptionId] = useState("");
  const [selectedImage, setSelectedImage] = useState("");
  const [selectedQuantity, setSelectedQuantity] = useState(1);

  const productVariants = useMemo(() => {
    if (!product || !Array.isArray(product.variants)) {
      return [];
    }

    return product.variants;
  }, [product]);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id || typeof id !== "string" || !id.trim()) {
        setProduct(null);
        setError("Product not found.");
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError("");
        setProduct(null);

        const productData = await getProductById(id);
        if (!productData || !productData.id) {
          throw new Error("Product not found.");
        }

        const [categoriesResult, collectionsResult, reviewsResult] = await Promise.allSettled([
          getCategories(),
          getCollections(),
          getProductReviews(productData.id),
        ]);

        const categoriesData =
          categoriesResult.status === "fulfilled" ? categoriesResult.value : [];
        const collectionsData =
          collectionsResult.status === "fulfilled" ? collectionsResult.value : [];
        const reviewsData =
          reviewsResult.status === "fulfilled" ? reviewsResult.value : { data: [], stats: {} };

        const normalizedProduct = normalizeProduct(productData);

        setProduct(normalizedProduct);
        setSelectedSize(normalizedProduct.sizes[0] || "");
        setSelectedColor(normalizedProduct.colors[0] || "Default");
        setCategories(categoriesData);
        setCollections(collectionsData);
        setReviews(reviewsData.data || []);
        setReviewStats(reviewsData.stats || { averageRating: 0, totalReviews: 0 });
      } catch (fetchError) {
        setProduct(null);
        setError("Product not found.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  const category = useMemo(() => {
    if (!product) {
      return null;
    }

    return categories.find((item) => item.id === product.categoryId) ?? null;
  }, [categories, product]);

  const productCollections = useMemo(() => {
    if (!product) {
      return [];
    }

    const collectionIds = new Set(product.collectionIds);
    return collections.filter((collection) => collectionIds.has(collection.id));
  }, [collections, product]);

  const immersiveOptions = useMemo(
    () => (isFeatureEnabled("ar") ? getProductImmersiveOptions(product) : []),
    [isFeatureEnabled, product]
  );
  const immersiveLabels = useMemo(
    () => immersiveOptions.map((option) => option.label),
    [immersiveOptions]
  );
  const defaultImmersiveOption = useMemo(
    () => getDefaultProductImmersiveOption(immersiveOptions),
    [immersiveOptions]
  );
  const realtimeImmersiveOption = useMemo(
    () =>
      immersiveOptions.find(
        (option) =>
          option.id === PRODUCT_IMMERSIVE_TYPES.AR ||
          option.id === PRODUCT_IMMERSIVE_TYPES.VIRTUAL_TRY_ON
      ) || null,
    [immersiveOptions]
  );
  const threeDImmersiveOption = useMemo(
    () => immersiveOptions.find((option) => option.id === PRODUCT_IMMERSIVE_TYPES.THREE_D) || null,
    [immersiveOptions]
  );
  const aiTryOnImmersiveOption = useMemo(
    () =>
      immersiveOptions.find((option) => option.id === PRODUCT_IMMERSIVE_TYPES.AI_TRY_ON) || null,
    [immersiveOptions]
  );

  const galleryImages = useMemo(() => {
    if (!product) {
      return [];
    }

    const matchingVariant =
      productVariants.find((variant) => {
        const sizeMatches = !selectedSize || !variant.size || variant.size === selectedSize;
        const colorMatches =
          !selectedColor || selectedColor === "Default" || !variant.color || variant.color === selectedColor;
        return sizeMatches && colorMatches;
      }) || productVariants[0];

    if (matchingVariant?.images?.length) {
      return matchingVariant.images;
    }

    return Array.isArray(product.images) && product.images.length
      ? product.images
      : [product.image].filter(Boolean);
  }, [product, productVariants, selectedColor, selectedSize]);

  const productSizeOptions = useMemo(() => {
    if (!product) {
      return [];
    }

    return Array.isArray(product.sizes) ? product.sizes : [];
  }, [product]);

  const productColorOptions = useMemo(() => {
    if (!product) {
      return [];
    }

    if (!productVariants.length) {
      return Array.isArray(product.colors) ? product.colors : [];
    }

    const matchingColors = productVariants
      .filter((variant) => !selectedSize || !variant.size || variant.size === selectedSize)
      .map((variant) => variant.color)
      .filter(Boolean);

    return matchingColors.length
      ? [...new Set(matchingColors)]
      : Array.isArray(product.colors)
        ? product.colors
        : [];
  }, [product, productVariants, selectedSize]);

  const selectedVariant = useMemo(() => {
    if (!productVariants.length) {
      return null;
    }

    return (
      productVariants.find((variant) => {
        const sizeMatches = !selectedSize || !variant.size || variant.size === selectedSize;
        const colorMatches =
          !selectedColor || selectedColor === "Default" || !variant.color || variant.color === selectedColor;
        return sizeMatches && colorMatches;
      }) || productVariants[0]
    );
  }, [productVariants, selectedColor, selectedSize]);

  const hasImmersiveOptions = useMemo(
    () => Boolean(isFeatureEnabled("ar") && hasProductImmersiveExperience(product)),
    [isFeatureEnabled, product]
  );
  const inWishlist = Boolean(product && isInWishlist(product.id));
  const displayPrice = selectedVariant?.price ?? product?.price ?? 0;
  const displayStock = selectedVariant ? Number(selectedVariant.stock || 0) : Number(product?.stock || 0);
  const isOutOfStock = Boolean(product) && displayStock <= 0;
  const primaryImmersiveOption =
    realtimeImmersiveOption || threeDImmersiveOption || aiTryOnImmersiveOption || defaultImmersiveOption;
  const immersiveEntryOptionId =
    threeDImmersiveOption?.id || primaryImmersiveOption?.id || defaultImmersiveOption?.id || "";

  const openImmersiveModal = (optionId = "") => {
    setPreferredImmersiveOptionId(optionId || defaultImmersiveOption?.id || "");
    setIsImmersiveModalOpen(true);
  };

  const averageRating = useMemo(() => {
    if (reviewStats.totalReviews) {
      return reviewStats.averageRating || 0;
    }

    if (!reviews.length) {
      return 0;
    }

    const ratingSum = reviews.reduce(
      (accumulator, review) => accumulator + Number(review.rating || 0),
      0
    );
    return ratingSum / reviews.length;
  }, [reviewStats, reviews]);

  const handleReviewImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      setReviewImage("");
      setSubmitError("");
      return;
    }

    if (!file.type.startsWith("image/")) {
      setSubmitError("Please upload an image file.");
      setSubmitMessage("");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setReviewImage(typeof reader.result === "string" ? reader.result : "");
      setSubmitError("");
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitReview = async (event) => {
    event.preventDefault();

    if (!product) {
      return;
    }

    if (!currentUser) {
      setSubmitError("Please sign in to post a review.");
      setSubmitMessage("");
      onRequireSignIn?.();
      return;
    }

    if (!reviewComment.trim()) {
      setSubmitError("Please write your comment before posting.");
      setSubmitMessage("");
      return;
    }

    setSubmitError("");
    setSubmitMessage("");
    setIsSubmittingReview(true);

    try {
      const createdReview = await createReview({
        productId: product.id,
        rating: reviewRating,
        comment: reviewComment.trim(),
        images: reviewImage ? [reviewImage] : [],
      });

      setReviews((previousReviews) => [createdReview, ...previousReviews]);
      setReviewStats((previousStats) => {
        const existingTotal = Number(previousStats.totalReviews || reviews.length || 0);
        const currentAverage = Number(
          previousStats.totalReviews ? previousStats.averageRating : averageRating
        ) || 0;
        const nextTotal = existingTotal + 1;
        const nextAverage = ((currentAverage * existingTotal) + Number(reviewRating)) / nextTotal;

        return {
          averageRating: nextAverage,
          totalReviews: nextTotal,
        };
      });
      setReviewComment("");
      setReviewImage("");
      setReviewRating(5);
      setSubmitMessage("Your review is now live.");
    } catch (requestError) {
      setSubmitError(
        requestError.response?.data?.error || "Unable to post review right now."
      );
    } finally {
      setIsSubmittingReview(false);
    }
  };

  useEffect(() => {
    setIsImmersiveModalOpen(false);
  }, [id]);

  useEffect(() => {
    setSelectedImage(galleryImages[0] || "");
  }, [galleryImages, id]);

  useEffect(() => {
    setSelectedSize(productSizeOptions[0] || "");
  }, [id, productSizeOptions]);

  useEffect(() => {
    if (!productColorOptions.length) {
      setSelectedColor("Default");
      return;
    }

    if (!productColorOptions.includes(selectedColor)) {
      setSelectedColor(productColorOptions[0]);
    }
  }, [productColorOptions, selectedColor]);

  useEffect(() => {
    setSelectedQuantity(1);
  }, [id]);

  useEffect(() => {
    if (!displayStock || displayStock <= 0) {
      return;
    }

    if (selectedQuantity > displayStock) {
      setSelectedQuantity(displayStock);
    }
  }, [displayStock, selectedQuantity]);

  useEffect(() => {
    if (!product) {
      return undefined;
    }

    const metaDescriptionContent =
      product.metaDescription || product.description || "Discover this product on EveStore.";
    const previousTitle = document.title;
    const metaDescriptionTag =
      document.querySelector('meta[name="description"]') ||
      (() => {
        const element = document.createElement("meta");
        element.setAttribute("name", "description");
        document.head.appendChild(element);
        return element;
      })();
    const previousDescription = metaDescriptionTag.getAttribute("content");

    document.title = product.metaTitle || product.title || "EveStore";
    metaDescriptionTag.setAttribute("content", metaDescriptionContent);

    return () => {
      document.title = previousTitle;
      if (previousDescription) {
        metaDescriptionTag.setAttribute("content", previousDescription);
      } else {
        metaDescriptionTag.removeAttribute("content");
      }
    };
  }, [product]);

  if (isLoading) {
    return <section className="page page--centered">Loading product...</section>;
  }

  if (error || !product) {
    return <section className="page page--centered">{error || "Product not found."}</section>;
  }

  return (
    <section className="product-page page">
      <Link to="/shop" className="product-page__back">
        <IoArrowBack />
        <span>Back To Shop</span>
      </Link>

      <div className="product-page__layout">
        <ProductImageGallery
          images={galleryImages}
          productTitle={product.title}
          selectedImage={selectedImage}
          onSelectImage={setSelectedImage}
        />

        <div className="product-page__content">
          <p className="product-page__category">{category?.title || "Category"}</p>
          <h1 className="product-page__title">{product.title}</h1>
          <div className="product-page__price-row">
            <p className="product-page__price">{displayPrice} DA</p>
            {isOutOfStock ? (
              <span className="product-page__stock-badge">Out of Stock</span>
            ) : null}
          </div>

          <div className="product-page__group product-page__group--collection">
            <p className="product-page__label">Collection</p>
            <p className="product-page__collection-value">
              {productCollections.length
                ? productCollections.map((collection) => collection.title).join(" • ")
                : "No collection"}
            </p>
          </div>

          <p className="product-page__description">{product.description}</p>

          {productSizeOptions.length ? (
            <div className="product-page__group">
              <p className="product-page__label">Size</p>
              <div
                className={`product-page__sizes ${
                  productSizeOptions.length === 1 ? "product-page__sizes--single" : ""
                }`.trim()}
              >
                {productSizeOptions.map((size) => (
                  <button
                    key={size}
                    type="button"
                    className={`product-page__size-btn ${
                      selectedSize === size ? "is-active" : ""
                    }`.trim()}
                    onClick={() => setSelectedSize(size)}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {productColorOptions.length ? (
            <div className="product-page__group">
              <p className="product-page__label">Colors</p>
              <div className="product-page__colors">
                {productColorOptions.map((color) => (
                  <button
                    key={`${product.id}-${color}`}
                    type="button"
                    className={`product-page__color ${
                      selectedColor === color ? "is-active" : ""
                    }`.trim()}
                    onClick={() => setSelectedColor(color)}
                    style={getColorSwatchStyle(color)}
                    title={color}
                    aria-label={`Select color ${color}`}
                  />
                ))}
              </div>
            </div>
          ) : null}

          <div className="product-page__group">
            <p className="product-page__label">Quantity</p>
            <div className="product-page__quantity">
              <button
                type="button"
                className="product-page__quantity-btn"
                onClick={() => setSelectedQuantity((currentValue) => Math.max(1, currentValue - 1))}
                aria-label="Decrease quantity"
              >
                <IoRemoveOutline />
              </button>
              <span className="product-page__quantity-value">{selectedQuantity}</span>
              <button
                type="button"
                className="product-page__quantity-btn"
                onClick={() => setSelectedQuantity((currentValue) => currentValue + 1)}
                aria-label="Increase quantity"
                disabled={Boolean(displayStock) && selectedQuantity >= displayStock}
              >
                <IoAddOutline />
              </button>
            </div>
          </div>

          <div className="product-page__actions">
            <button
              type="button"
              className={`product-page__cta product-page__cta--primary ${
                isOutOfStock ? "product-page__cta--disabled" : ""
              }`.trim()}
              onClick={() => {
                if (isOutOfStock) {
                  return;
                }

                addToCart(product, {
                  variantId: selectedVariant?.id || null,
                  selectedSize: selectedSize || productSizeOptions[0] || "Default",
                  selectedColor: selectedColor || productColorOptions[0] || "Default",
                  quantity: selectedQuantity,
                });
              }}
              disabled={isOutOfStock}
            >
              <HiOutlineShoppingBag />
              <span>{isOutOfStock ? "Out of Stock" : "Add To Cart"}</span>
            </button>
            <button
              type="button"
              className={`product-page__wishlist-btn ${
                inWishlist ? "product-page__wishlist-btn--active" : ""
              }`.trim()}
              onClick={() => toggleWishlist(product)}
              aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
              title={inWishlist ? "Saved to wishlist" : "Add to wishlist"}
            >
              {inWishlist ? <IoHeart /> : <IoHeartOutline />}
            </button>
          </div>

          {hasImmersiveOptions ? (
            <>
              <button
                type="button"
                className="product-page__cta product-page__cta--ghost"
                onClick={() => openImmersiveModal(immersiveEntryOptionId)}
                title="Open immersive preview"
                aria-haspopup="dialog"
              >
                <IoScanOutline />
                <span>Immersive Preview</span>
              </button>
              <p className="product-page__immersive-note">
                Available: {immersiveLabels.join(" • ")}
              </p>
            </>
          ) : null}

          <p className="product-page__selection-note">
            {isOutOfStock
              ? "This product is currently unavailable. Save it to your wishlist and check back soon."
              : `Selected: ${selectedSize || productSizeOptions[0] || "Default"} • ${
                  selectedColor || productColorOptions[0] || "Default"
                } • Qty ${selectedQuantity}`}
          </p>
          <div className="product-page__trust-list" aria-label="Order reassurance">
            <p>✓ Free shipping over 20,000 DA</p>
            <p>✓ 14-day returns</p>
            <p>✓ Secure checkout</p>
          </div>

          <div className="product-page__meta">
            <p className="product-page__meta-title">Category</p>
            <p className="product-page__meta-text">{category?.title || "Category"}</p>
            <p className="product-page__meta-title">Care Instructions</p>
            <p className="product-page__meta-text">{product.careInstructions}</p>
            <p className="product-page__meta-title">Shipping</p>
            <p className="product-page__meta-text">{product.shippingInfo}</p>
            <p className="product-page__meta-title">Return</p>
            <p className="product-page__meta-text">{product.returnInfo}</p>
          </div>
        </div>
      </div>

      <ImmersiveExperienceModal
        isOpen={isImmersiveModalOpen}
        onClose={() => setIsImmersiveModalOpen(false)}
        options={immersiveOptions}
        product={product}
        initialOptionId={preferredImmersiveOptionId}
      />

      <section className="product-page__reviews">
        <div className="product-page__reviews-head">
          <h2 className="product-page__reviews-title">Customer Reviews</h2>
          <p className="product-page__reviews-summary">
            {(reviewStats.totalReviews || reviews.length) ? averageRating.toFixed(1) : "0.0"} / 5 (
            {reviewStats.totalReviews || reviews.length} review
            {(reviewStats.totalReviews || reviews.length) === 1 ? "" : "s"})
          </p>
        </div>

        {currentUser ? (
          <form className="product-page__comment-composer" onSubmit={handleSubmitReview}>
            <img
              src={currentUser.avatar || "/images/user.jpg"}
              alt={getUserDisplayName(currentUser)}
              className="product-page__review-user-avatar"
              loading="lazy"
              decoding="async"
              onError={(event) => {
                event.currentTarget.src = "/images/user.jpg";
              }}
            />
            <div className="product-page__comment-compose-main">
              <p className="product-page__review-user-name">{getUserDisplayName(currentUser)}</p>
              <div className="product-page__review-stars" aria-label="Select rating">
                {[1, 2, 3, 4, 5].map((starValue) => (
                  <button
                    key={starValue}
                    type="button"
                    className="product-page__review-star-btn"
                    onClick={() => setReviewRating(starValue)}
                    aria-label={`${starValue} star${starValue === 1 ? "" : "s"}`}
                  >
                    {starValue <= reviewRating ? <IoStar /> : <IoStarOutline />}
                  </button>
                ))}
              </div>
              <textarea
                rows="3"
                value={reviewComment}
                onChange={(event) => setReviewComment(event.target.value)}
                className="product-page__comment-input"
                placeholder="Write a comment..."
              />
              <div className="product-page__comment-actions">
                <label className="product-page__review-upload">
                  <IoCloudUploadOutline />
                  <span>{reviewImage ? "Image attached" : "Attach image"}</span>
                  <input type="file" accept="image/*" onChange={handleReviewImageChange} />
                </label>
                <button
                  type="submit"
                  className="product-page__review-submit"
                  disabled={isSubmittingReview}
                >
                  {isSubmittingReview ? "Posting..." : "Post"}
                </button>
              </div>

              {reviewImage ? (
                <img
                  src={reviewImage}
                  alt="Review attachment preview"
                  className="product-page__review-preview"
                  loading="lazy"
                  decoding="async"
                />
              ) : null}

              {submitMessage ? (
                <p className="product-page__review-success">{submitMessage}</p>
              ) : null}
              {submitError ? <p className="product-page__review-error">{submitError}</p> : null}
            </div>
          </form>
        ) : (
          <div className="product-page__review-gate">
            <img
              src="/images/user.jpg"
              alt="Sign in required"
              className="product-page__review-user-avatar"
              loading="lazy"
              decoding="async"
            />
            <div>
              <p className="product-page__review-gate-title">Sign in to write a review</p>
              <button
                type="button"
                className="product-page__review-signin"
                onClick={() => onRequireSignIn?.()}
              >
                Sign In To Comment
              </button>
            </div>
          </div>
        )}

        <div className="product-page__reviews-list">
          {reviews.length === 0 ? (
            <p className="product-page__reviews-empty">
              No reviews yet. Be the first to review this product.
            </p>
          ) : (
            reviews.map((review) => (
              <article key={review.id} className="product-page__review-comment-row">
                <img
                  src={review.user?.avatar || review.userAvatar || "/images/user.jpg"}
                  alt={getUserDisplayName(review.user) || review.username || "Customer"}
                  className="product-page__review-avatar"
                  loading="lazy"
                  decoding="async"
                  onError={(event) => {
                    event.currentTarget.src = "/images/user.jpg";
                  }}
                />
                <div className="product-page__review-bubble">
                  <div className="product-page__review-card-top">
                    <p className="product-page__review-username">
                      {getUserDisplayName(review.user) || review.username || "Customer"}
                    </p>
                    <p className="product-page__review-date">{formatReviewDate(review.createdAt)}</p>
                  </div>
                  <div className="product-page__review-rating" aria-label={`${review.rating} stars`}>
                    {[1, 2, 3, 4, 5].map((starValue) =>
                      starValue <= Number(review.rating || 0) ? (
                        <IoStar key={starValue} />
                      ) : (
                        <IoStarOutline key={starValue} />
                      )
                    )}
                  </div>
                  <p className="product-page__review-comment">{review.comment}</p>

                  {(review.image || review.images?.[0]) ? (
                    <img
                      src={review.image || review.images?.[0]}
                      alt="Customer review attachment"
                      className="product-page__review-image"
                      loading="lazy"
                      decoding="async"
                      sizes="(max-width: 760px) 78vw, 260px"
                    />
                  ) : null}
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </section>
  );
}

export default ProductDetails;
