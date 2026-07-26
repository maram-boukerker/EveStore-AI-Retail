import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AvatarCanvas from "../components/dressing/AvatarCanvas";
import OrderOutfitButton from "../components/dressing/OrderOutfitButton";
import OutfitReceiptCallout from "../components/dressing/OutfitReceiptCallout";
import { getAccessToken } from "../api/Products";
import { OUTFIT_AUTH_REQUIRED, addOutfitToCart, getOutfitById, getProducts } from "../api/productsService";
import useCart from "../hooks/useCart";
import getLocalizedText from "../utils/getLocalizedText";
import { buildAvatarCanvasItemsFromOutfitLines } from "../utils/outfitCanvasItems";

const receiptAvatar = () => ({
  image: "/avatars/default-female-avatar.png",
  label: "Avatar",
});

function OutfitReceiptPage() {
  const navigate = useNavigate();
  const { outfitId } = useParams();
  const { refreshCart } = useCart();
  const [outfit, setOutfit] = useState(null);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [message, setMessage] = useState("");
  const [isOrdering, setIsOrdering] = useState(false);

  useEffect(() => {
    if (!getAccessToken()) {
      setMessage("Please sign in to view this receipt.");
      setOutfit(null);
      return;
    }
    getOutfitById(outfitId)
      .then((data) => setOutfit(data))
      .catch((error) => {
        const apiError = error?.response?.data?.error;
        if (error?.code === OUTFIT_AUTH_REQUIRED || apiError === "No token provided" || error?.response?.status === 401) {
          setMessage("Please sign in to view this receipt.");
        } else {
          setMessage("Failed to load outfit receipt.");
        }
        setOutfit(null);
      });
  }, [outfitId]);

  useEffect(() => {
    getProducts({})
      .then((rows) => setCatalogProducts(Array.isArray(rows) ? rows : []))
      .catch(() => setCatalogProducts([]));
  }, []);

  const previewItems = useMemo(
    () => buildAvatarCanvasItemsFromOutfitLines(outfit?.items, catalogProducts),
    [outfit, catalogProducts]
  );

  const handleOrderOutfit = async () => {
    setIsOrdering(true);
    try {
      const result = await addOutfitToCart(outfitId);
      const addedCount = Array.isArray(result?.addedItems) ? result.addedItems.length : 0;
      const unavailable = Array.isArray(result?.unavailableItems) ? result.unavailableItems : [];

      if (addedCount > 0) {
        await refreshCart();
        const unavailableSummary =
          unavailable.length > 0
            ? ` Unavailable: ${unavailable
                .map((item) => item.name || item.productId || "item")
                .slice(0, 3)
                .join(", ")}.`
            : "";
        setMessage(`Outfit added to cart.${unavailableSummary}`);
        navigate("/cart");
        return;
      }

      setMessage("No items were added to cart. Some products may be unavailable.");
    } catch (error) {
      const apiError = error?.response?.data?.error;
      if (error?.code === OUTFIT_AUTH_REQUIRED || apiError === "No token provided" || error?.response?.status === 401) {
        setMessage("Please sign in to order outfits.");
        return;
      }
      setMessage(apiError || "Failed to add outfit to cart.");
    } finally {
      setIsOrdering(false);
    }
  };

  return (
    <section className="outfit-receipt page page--footer-tease">
      <header className="dressing-room__header">
        <p className="outfit-receipt__eyebrow">OUTFIT RECEIPT</p>
        <h1>{getLocalizedText(outfit?.name, "Outfit Receipt")}</h1>
        <p>Review outfit items, pricing, and order in one click.</p>
      </header>
      {message ? <p className="dressing-room__message">{message}</p> : null}
      <div className="outfit-receipt__layout">
        <div className="outfit-receipt__center outfit-receipt__center--stage">
          <AvatarCanvas avatar={receiptAvatar()} items={previewItems} mode="receipt" />
          <p className="dressing-room__total">Total: {Number(outfit?.totalPrice || 0)} DA</p>
          <OrderOutfitButton onClick={handleOrderOutfit} disabled={isOrdering} label={isOrdering ? "Adding..." : "Order Outfit"} />
          {outfit?.id ? (
            <Link to={`/dressing-room?outfitId=${outfit.id}`} className="dressing-room__saved-link">
              Edit Outfit
            </Link>
          ) : null}
          <Link to="/saved-outfits">Back to Saved Outfits</Link>
        </div>
        <div className="outfit-receipt__callouts">
          {(previewItems || []).map((item, index) => (
            <OutfitReceiptCallout key={`${item.productId}-${index}`} item={item} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default OutfitReceiptPage;
