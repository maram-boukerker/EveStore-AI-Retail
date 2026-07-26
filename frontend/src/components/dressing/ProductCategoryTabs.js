import getLocalizedText from "../../utils/getLocalizedText";

function ProductCategoryTabs({ categories = [], selectedCategoryId = "all", onSelect }) {
  return (
    <div className="dressing-room__category-tabs">
      <button
        type="button"
        className={`dressing-room__category-tab ${selectedCategoryId === "all" ? "is-active" : ""}`.trim()}
        onClick={() => onSelect?.("all")}
      >
        All
      </button>
      {categories.map((category) => {
        const categoryLabel = getLocalizedText(category.title || category.name, "Category");
        return (
        <button
          key={category.id}
          type="button"
          className={`dressing-room__category-tab ${selectedCategoryId === category.id ? "is-active" : ""}`.trim()}
          onClick={() => onSelect?.(category.id)}
        >
          {categoryLabel}
        </button>
        );
      })}
    </div>
  );
}

export default ProductCategoryTabs;
