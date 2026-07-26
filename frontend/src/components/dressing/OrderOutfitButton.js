function OrderOutfitButton({ onClick, disabled = false, label = "Order Outfit" }) {
  return (
    <button type="button" className="dressing-room__order-btn" onClick={onClick} disabled={disabled}>
      {String(label || "Order Outfit")}
    </button>
  );
}

export default OrderOutfitButton;
