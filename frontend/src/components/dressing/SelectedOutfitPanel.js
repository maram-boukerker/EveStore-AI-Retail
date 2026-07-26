import { Link } from "react-router-dom";
import getLocalizedText from "../../utils/getLocalizedText";

function SelectedOutfitPanel({
  items = [],
  totalPrice = 0,
  outfitName = "",
  onOutfitNameChange,
  isEditMode = false,
  onRemove,
  onSave,
  onOrder,
  isSaving = false,
  saveLabel = "Save Outfit",
  savingLabel = "Saving...",
  saveDisabled = false,
}) {
  return (
    <aside className="dressing-room__selected-panel">
      {isEditMode ? (
        <p className="dressing-room__edit-badge" aria-live="polite">
          Editing saved outfit
        </p>
      ) : null}
      <label className="dressing-room__panel-name">
        <span>Outfit name</span>
        <input
          value={outfitName}
          onChange={(event) => onOutfitNameChange?.(event.target.value)}
          placeholder="My Outfit"
          autoComplete="off"
        />
      </label>
      <h3>Selected Outfit</h3>
      <p className="dressing-room__selected-count">{items.length} item{items.length === 1 ? "" : "s"} selected</p>
      {items.length === 0 ? <p className="dressing-room__muted">No products selected yet.</p> : null}
      <ul>
        {items.map((item) => {
          const hasPreviewAsset =
            Boolean(item.dressingRoomImage) ||
            Boolean(item.dressingRoomOverlayImage) ||
            Boolean(item.dressingRoomUpperImage) ||
            Boolean(item.dressingRoomLowerImage) ||
            Boolean(item.dressingRoomAccessoryImage);
          return (
          <li key={item.productId}>
            <div className="dressing-room__selected-item-meta">
              <strong className="dressing-room__selected-item-name">{getLocalizedText(item.name, "Product")}</strong>
              <small className="dressing-room__selected-item-category">
                {getLocalizedText(item.categoryLabel || item.category || item.layer, "Category")}
              </small>
              {!hasPreviewAsset ? (
                <small className="dressing-room__selected-item-note">Preview unavailable (cutout missing)</small>
              ) : null}
            </div>
            <button type="button" onClick={() => onRemove?.(item.productId)}>
              Remove
            </button>
          </li>
          );
        })}
      </ul>
      <div className="dressing-room__panel-footer">
        <p className="dressing-room__total">Total: {Number(totalPrice || 0)} DA</p>
      </div>
      <div className="dressing-room__panel-actions dressing-room__panel-actions--sticky">
        <button type="button" onClick={onSave} disabled={saveDisabled || isSaving || items.length === 0}>
          {isSaving ? savingLabel : saveLabel}
        </button>
        <button type="button" onClick={onOrder} disabled={items.length === 0}>
          Order Outfit
        </button>
        <Link to="/saved-outfits" className="dressing-room__panel-link-secondary">
          Saved Outfits
        </Link>
      </div>
    </aside>
  );
}

export default SelectedOutfitPanel;
