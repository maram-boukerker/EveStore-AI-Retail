function ProductImmersiveTabs({ options, activeOptionId, onSelect }) {
  return (
    <div className="immersive-tabs" role="tablist" aria-label="Immersive experience options">
      {options.map((option) => {
        const isActive = option.id === activeOptionId;

        return (
          <button
            key={option.id}
            id={`immersive-tab-${option.id}`}
            type="button"
            role="tab"
            className={`immersive-tabs__button ${isActive ? "is-active" : ""}`.trim()}
            aria-selected={isActive}
            aria-controls={`immersive-panel-${option.id}`}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onSelect(option.id)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export default ProductImmersiveTabs;
