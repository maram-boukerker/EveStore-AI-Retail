function CategoryCard({ category, onClick, className = "" }) {
  const handleKeyDown = (event) => {
    if ((event.key === "Enter" || event.key === " ") && onClick) {
      event.preventDefault();
      onClick();
    }
  };

  return (
    <article
      className={`category-card ${className}`.trim()}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <img
        src={category.image}
        alt={category.title}
        className="category-card__image"
        loading="lazy"
        decoding="async"
        sizes="(max-width: 760px) 48vw, (max-width: 1024px) 32vw, 20vw"
        onError={(event) => {
          event.currentTarget.src = "/images/gigi.jpg";
        }}
      />
      <div className="category-card__content">
        <h3 className="category-card__title">{category.title}</h3>
      </div>
    </article>
  );
}

export default CategoryCard;
