import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AvatarCanvas from "../components/dressing/AvatarCanvas";
import OrderOutfitButton from "../components/dressing/OrderOutfitButton";
import useAuth from "../hooks/useAuth";
import useCart from "../hooks/useCart";
import { getAccessToken } from "../api/Products";
import {
  OUTFIT_AUTH_REQUIRED,
  addOutfitToCart,
  deleteOutfit,
  getOutfits,
  getProducts,
} from "../api/productsService";
import getLocalizedText from "../utils/getLocalizedText";
import { buildAvatarCanvasItemsFromOutfitLines } from "../utils/outfitCanvasItems";

const savedOutfitsStageAvatar = {
  image: "/avatars/default-female-avatar.png",
  label: "Avatar",
};

function SavedOutfitsPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { refreshCart } = useCart();
  const [outfits, setOutfits] = useState([]);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [message, setMessage] = useState("");
  const [catalogMessage, setCatalogMessage] = useState("");
  const [orderingOutfitId, setOrderingOutfitId] = useState("");

  useEffect(() => {
    if (!currentUser || !getAccessToken()) {
      setMessage("Please sign in to view saved outfits.");
      return;
    }
    let cancelled = false;
    setMessage("");
    setCatalogMessage("");

    const load = async () => {
      let rows = [];
      try {
        rows = await getOutfits();
      } catch (error) {
        if (cancelled) return;
        const status = error?.response?.status;
        const apiError = error?.response?.data?.error;
        setOutfits([]);
        if (error?.code === OUTFIT_AUTH_REQUIRED || apiError === "No token provided" || status === 401) {
          setMessage("Please sign in to view saved outfits.");
          return;
        }
        setMessage(apiError || "Failed to load saved outfits.");
        return;
      }

      if (cancelled) return;
      setOutfits(Array.isArray(rows) ? rows : []);

      try {
        const prods = await getProducts({});
        if (cancelled) return;
        setCatalogProducts(Array.isArray(prods) ? prods : []);
      } catch (error) {
        console.error("Saved outfits: catalog request failed", error);
        if (cancelled) return;
        setCatalogProducts([]);
        const apiError = error?.response?.data?.error;
        setCatalogMessage(
          apiError ||
            "Could not load the product catalog. Outfits still appear using saved product details."
        );
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [currentUser]);

  const handleOrderOutfit = async (outfitId) => {
    setOrderingOutfitId(outfitId);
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
      setOrderingOutfitId("");
    }
  };

  const handleDeleteOutfit = async (outfitId) => {
    try {
      await deleteOutfit(outfitId);
      setOutfits((prev) => prev.filter((item) => item.id !== outfitId));
    } catch (error) {
      const apiError = error?.response?.data?.error;
      if (error?.code === OUTFIT_AUTH_REQUIRED || apiError === "No token provided" || error?.response?.status === 401) {
        setMessage("Please sign in to manage saved outfits.");
        return;
      }
      setMessage(apiError || "Failed to delete outfit.");
    }
  };

  if (!currentUser || !getAccessToken()) {
    return (
      <section className="dressing-room page">
        <h1>Saved Outfits</h1>
        <p>{message || "Please sign in to view saved outfits."}</p>
        <button
          type="button"
          onClick={() => {
            window.dispatchEvent(new CustomEvent("eve:open-signin"));
          }}
        >
          Sign in
        </button>
      </section>
    );
  }

  return (
    <section className="dressing-room page page--footer-tease saved-outfits-page">
      <header className="dressing-room__header">
        <h1>Saved Outfits</h1>
        <p>Open your saved looks, view receipts, and order them instantly.</p>
      </header>
      {message ? <p className="dressing-room__message">{message}</p> : null}
      {catalogMessage ? (
        <p className="dressing-room__message dressing-room__message--notice" role="status">
          {catalogMessage}
        </p>
      ) : null}
      <div className="saved-outfits__grid">
        {outfits.map((outfit) => (
          <article key={outfit.id} className="saved-outfits__card">
            <div className="saved-outfits__preview">
              <AvatarCanvas
                mode="compact"
                className="saved-outfits__canvas"
                avatar={savedOutfitsStageAvatar}
                items={buildAvatarCanvasItemsFromOutfitLines(outfit.items, catalogProducts)}
              />
            </div>
            <h3>{getLocalizedText(outfit.name, "Outfit")}</h3>
            <p>{outfit.items?.length || 0} items</p>
            <p>{Number(outfit.totalPrice || 0)} DA</p>
            <div className="saved-outfits__actions">
              <Link to={`/outfits/${outfit.id}`}>View Receipt</Link>
              <Link to={`/dressing-room?outfitId=${outfit.id}`}>Edit Outfit</Link>
              <OrderOutfitButton
                onClick={() => handleOrderOutfit(outfit.id)}
                disabled={orderingOutfitId === outfit.id}
                label={orderingOutfitId === outfit.id ? "Adding..." : "Order Outfit"}
              />
              <button type="button" onClick={() => handleDeleteOutfit(outfit.id)}>
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default SavedOutfitsPage;
