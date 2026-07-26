import getLocalizedText from "../../utils/getLocalizedText";

function DressingRoomProductGrid({ products = [], selectedProductIds = new Set(), onToggle }) {
  if (!products.length) {
    return (
      <div className="dressing-room__catalog-empty">
        <p>No products found for this search or category.</p>
      </div>
    );
  }

  return (
    <div className="dressing-room__product-grid">
      {products.map((product) => {
        const isSelected = selectedProductIds.has(String(product.id));
        const productLabel = getLocalizedText(product.title || product.name, "Product");
        const categoryLabel = getLocalizedText(product.category?.name || product.category?.title, "");
        return (
          <button
            key={product.id}
            type="button"
            className={`dressing-room__product-card ${isSelected ? "is-selected" : ""}`.trim()}
            onClick={() => onToggle?.(product)}
            aria-pressed={isSelected}
          >
            {isSelected ? <span className="dressing-room__product-selected" aria-hidden="true">✓</span> : null}
            <img src={product.image || "/images/gigi.jpg"} alt={productLabel} />
            <div className="dressing-room__product-meta">
              <p className="dressing-room__product-title">{productLabel}</p>
              {categoryLabel ? <small className="dressing-room__product-category">{categoryLabel}</small> : null}
              <small className="dressing-room__product-price">{Number(product.price || 0)} DA</small>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export default DressingRoomProductGrid;
