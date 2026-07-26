function ProductSearchBar({ value = "", onChange }) {
  return (
    <label className="dressing-room__search">
      <span className="sr-only">Search products</span>
      <input
        type="search"
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder="Search products..."
      />
    </label>
  );
}

export default ProductSearchBar;
