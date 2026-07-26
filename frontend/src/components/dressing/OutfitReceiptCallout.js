import getLocalizedText from "../../utils/getLocalizedText";

function OutfitReceiptCallout({ item, index = 0 }) {
  const itemName = getLocalizedText(item.name, "Outfit item");
  const itemCategory = getLocalizedText(item.categoryLabel || item.layer, "Category");
  const thumb = typeof item.image === "string" && item.image.trim() ? item.image.trim() : "";
  return (
    <article
      className={`outfit-receipt__callout outfit-receipt__callout--${item.layer || "accessories"}`.trim()}
      data-index={index}
    >
      {thumb ? (
        <img src={thumb} alt="" />
      ) : (
        <span className="outfit-receipt__callout-thumb" aria-hidden="true" />
      )}
      <div>
        <p>{itemName}</p>
        <small>{itemCategory}</small>
      </div>
    </article>
  );
}

export default OutfitReceiptCallout;
