function ProductImageGallery({
  images,
  productTitle,
  selectedImage,
  onSelectImage,
}) {
  const galleryImages = Array.isArray(images) ? images.filter(Boolean) : [];
  const activeImage = selectedImage || galleryImages[0] || "/images/gigi.jpg";

  return (
    <div className="product-page__gallery">
      <div className="product-page__gallery-main">
        <img
          src={activeImage}
          alt={productTitle}
          className="product-page__image"
          loading="eager"
          fetchPriority="high"
          decoding="async"
          sizes="(max-width: 760px) 92vw, (max-width: 1024px) 78vw, 38vw"
          onError={(event) => {
            event.currentTarget.src = "/images/gigi.jpg";
          }}
        />
      </div>

      {galleryImages.length > 1 ? (
        <div className="product-page__thumbnails" aria-label={`${productTitle} gallery`}>
          {galleryImages.map((imageSrc, index) => {
            const isActive = imageSrc === activeImage;

            return (
              <button
                key={`${imageSrc}-${index}`}
                type="button"
                className={`product-page__thumbnail ${isActive ? "is-active" : ""}`.trim()}
                onClick={() => onSelectImage?.(imageSrc)}
                aria-label={`Show image ${index + 1} for ${productTitle}`}
                aria-pressed={isActive}
              >
                <img
                  src={imageSrc}
                  alt=""
                  className="product-page__thumbnail-image"
                  loading="lazy"
                  decoding="async"
                  onError={(event) => {
                    event.currentTarget.src = "/images/gigi.jpg";
                  }}
                />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export default ProductImageGallery;
