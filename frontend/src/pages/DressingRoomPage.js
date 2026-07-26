import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AvatarCanvas from "../components/dressing/AvatarCanvas";
import AvatarSelector from "../components/dressing/AvatarSelector";
import DressingRoomProductGrid from "../components/dressing/DressingRoomProductGrid";
import ProductCategoryTabs from "../components/dressing/ProductCategoryTabs";
import ProductSearchBar from "../components/dressing/ProductSearchBar";
import SelectedOutfitPanel from "../components/dressing/SelectedOutfitPanel";
import useAuth from "../hooks/useAuth";
import useCart from "../hooks/useCart";
import { getAccessToken } from "../api/Products";
import {
  OUTFIT_AUTH_REQUIRED,
  createOutfit,
  getCategories,
  getOutfitById,
  getProducts,
  updateOutfit,
} from "../api/productsService";
import getLocalizedText from "../utils/getLocalizedText";
import {
  enrichBuilderItemsWithCatalog,
  mapOutfitItemToBuilderSelectedItem,
} from "../utils/outfitCanvasItems";

const DEFAULT_AVATARS = [{ id: "default", label: "Default Avatar", image: "/avatars/default-female-avatar.png" }];

const resolveLayer = ({ categoryName = "", categorySlug = "", productTitle = "", productSlug = "" } = {}) => {
  const value = `${String(categoryName || "")} ${String(categorySlug || "")} ${String(productTitle || "")} ${String(productSlug || "")}`.toLowerCase();
  if (/\b(dresses?|robes?|jumpsuits?|suits?|sets?|outfits?|co-ord|coord)\b/.test(value)) return "dresses";
  if (/\b(jackets?|coats?|blazers?|outerwear|parkas?|trenches?)\b/.test(value)) return "jackets";
  if (/\b(tops?|shirts?|blouses?|tees?|t-shirts?|sweaters?|hoodies?|cardigans?)\b/.test(value)) return "tops";
  if (/\b(bottom|pant|pants|jean|skirt|trouser|short|shorts|legging)\b/.test(value)) return "bottoms";
  if (/\b(shoe|shoes|heel|boot|sandal|sneaker|loafer)\b/.test(value)) return "shoes";
  if (/\b(bag|handbag|clutch|tote|crossbody|purse)\b/.test(value)) return "bags";
  if (/\b(accessor|accessories|jewel|jewelry|ring|necklace|earring|bracelet|belt|hat|scarf|glasses|eyewear|sunglasses)\b/.test(value)) {
    return "accessories";
  }
  return "accessories";
};

const ALLOWED_DRESSING_ROOM_LAYERS = new Set([
  "dresses",
  "tops",
  "jackets",
  "bottoms",
  "shoes",
  "bags",
  "accessories",
]);

function DressingRoomPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const outfitIdParam = searchParams.get("outfitId");
  const { currentUser } = useAuth();
  const { addToCart } = useCart();
  const [avatars] = useState(DEFAULT_AVATARS);
  const [selectedAvatarId, setSelectedAvatarId] = useState(DEFAULT_AVATARS[0].id);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedItems, setSelectedItems] = useState([]);
  const [activeAdjustItemId, setActiveAdjustItemId] = useState("");
  const [saveName, setSaveName] = useState("My Outfit");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [editingOutfitId, setEditingOutfitId] = useState(null);
  const [outfitHydrating, setOutfitHydrating] = useState(false);
  const prevOutfitIdParamRef = useRef(null);

  const isEditMode = Boolean(outfitIdParam);

  useEffect(() => {
    const load = async () => {
      const [rows, categoryRows] = await Promise.all([getProducts({}), getCategories({})]);
      setProducts(Array.isArray(rows) ? rows : []);
      setCategories(Array.isArray(categoryRows) ? categoryRows : []);
    };
    load().catch(() => {
      setProducts([]);
      setCategories([]);
      setMessage("Failed to load products for dressing room.");
    });
  }, []);

  useEffect(() => {
    const previousId = prevOutfitIdParamRef.current;
    if (!outfitIdParam) {
      setEditingOutfitId(null);
      setOutfitHydrating(false);
      if (previousId) {
        setSelectedItems([]);
        setActiveAdjustItemId("");
        setSaveName("My Outfit");
        setSelectedAvatarId(DEFAULT_AVATARS[0].id);
        setMessage("");
      }
      prevOutfitIdParamRef.current = null;
      return;
    }
    prevOutfitIdParamRef.current = outfitIdParam;
    if (!currentUser || !getAccessToken()) {
      setMessage("Please sign in to edit this outfit.");
      setEditingOutfitId(null);
      return;
    }
    let cancelled = false;
    setOutfitHydrating(true);
    getOutfitById(outfitIdParam)
      .then((outfit) => {
        if (cancelled) return;
        if (!outfit) {
          setMessage("Outfit not found.");
          setEditingOutfitId(null);
          setSelectedItems([]);
          setActiveAdjustItemId("");
          return;
        }
        setEditingOutfitId(outfit.id);
        setSaveName(getLocalizedText(outfit.name, "My Outfit"));
        setSelectedAvatarId(outfit.avatarId || DEFAULT_AVATARS[0].id);
        const mapped = (outfit.items || []).map(mapOutfitItemToBuilderSelectedItem);
        setSelectedItems(mapped);
        setActiveAdjustItemId(mapped[0]?.productId || "");
        setMessage("");
      })
      .catch((error) => {
        if (!cancelled) {
          const apiError = error?.response?.data?.error;
          if (error?.code === OUTFIT_AUTH_REQUIRED || apiError === "No token provided" || error?.response?.status === 401) {
            setMessage("Please sign in to edit this outfit.");
          } else {
            setMessage("Failed to load outfit for editing.");
          }
          setEditingOutfitId(null);
        }
      })
      .finally(() => {
        if (!cancelled) setOutfitHydrating(false);
      });
    return () => {
      cancelled = true;
    };
  }, [outfitIdParam, currentUser]);

  const itemsForCanvas = useMemo(
    () => enrichBuilderItemsWithCatalog(selectedItems, products),
    [selectedItems, products]
  );

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const categoryMatch = selectedCategoryId === "all" || product.categoryId === selectedCategoryId;
      const normalizedTitle = getLocalizedText(product.title || product.name, "");
      const normalizedCategory = getLocalizedText(product.category?.name || product.category?.title, "");
      const text = `${normalizedTitle} ${normalizedCategory} ${product.slug || ""}`.toLowerCase();
      const searchMatch = !search.trim() || text.includes(search.trim().toLowerCase());
      return categoryMatch && searchMatch;
    });
  }, [products, search, selectedCategoryId]);

  const selectedProductIds = useMemo(
    () => new Set(selectedItems.map((item) => String(item.productId))),
    [selectedItems]
  );
  const totalPrice = useMemo(
    () => itemsForCanvas.reduce((sum, item) => sum + Number(item.price || 0), 0),
    [itemsForCanvas]
  );

  const selectedAvatar = avatars.find((avatar) => avatar.id === selectedAvatarId) || avatars[0];

  const handleToggleProduct = (product) => {
    if (!product?.id) return;
    setSelectedItems((prev) => {
      const exists = prev.find((entry) => String(entry.productId) === String(product.id));
      if (exists) {
        return prev.filter((entry) => String(entry.productId) !== String(product.id));
      }
      const category = categories.find((item) => item.id === product.categoryId);
      const categoryName = getLocalizedText(category?.title || category?.name, "");
      const productTitle = getLocalizedText(product.title || product.name, "Product");
      const inferredLayer = resolveLayer({
        categoryName,
        categorySlug: category?.slug || "",
        productTitle,
        productSlug: product.slug || "",
      });
      const configuredLayer =
        typeof product.dressingRoomLayer === "string" ? product.dressingRoomLayer.toLowerCase() : "";
      const nextLayer = ALLOWED_DRESSING_ROOM_LAYERS.has(configuredLayer) ? configuredLayer : inferredLayer;
      const withoutSameLayer = prev.filter((entry) => {
        if (entry.layer !== nextLayer) {
          return true;
        }
        return nextLayer === "accessories";
      });
      const configuredPosition =
        product.dressingRoomPosition && typeof product.dressingRoomPosition === "object"
          ? product.dressingRoomPosition
          : null;
      const configuredScale =
        product.dressingRoomScale === null || product.dressingRoomScale === undefined
          ? null
          : Number(product.dressingRoomScale);
      return [
        ...withoutSameLayer,
        {
          productId: product.id,
          name: productTitle,
          image: product.image || product.images?.[0] || "",
          dressingRoomImage: product.dressingRoomImage || "",
          dressingRoomAssetType: product.dressingRoomAssetType || "auto_fit_cutout",
          dressingRoomOverlayImage: product.dressingRoomOverlayImage || "",
          dressingRoomUpperImage: product.dressingRoomUpperImage || "",
          dressingRoomLowerImage: product.dressingRoomLowerImage || "",
          dressingRoomAccessoryImage: product.dressingRoomAccessoryImage || "",
          price: Number(product.price || 0),
          category: category?.slug || "",
          categoryLabel: categoryName || "Category",
          layer: nextLayer,
          dressingRoomLayer: configuredLayer || null,
          productPosition: configuredPosition,
          userPosition: null,
          scale: Number.isFinite(configuredScale) ? configuredScale : null,
        },
      ];
    });
    setActiveAdjustItemId(product.id);
  };

  const activeAdjustItem = selectedItems.find((item) => item.productId === activeAdjustItemId) || null;

  const updateUserAdjustment = (productId, updates = {}) => {
    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        const next = {
          ...(item.userPosition || {}),
          ...updates,
        };
        return { ...item, userPosition: next };
      })
    );
  };

  const applyDragAdjustment = (productId, nextPosition = { offsetX: 0, offsetY: 0 }) => {
    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        const current = item.userPosition || {};
        return {
          ...item,
          userPosition: {
            ...current,
            offsetX: Number(nextPosition.offsetX || 0),
            offsetY: Number(nextPosition.offsetY || 0),
          },
        };
      })
    );
  };

  const nudgeItem = (productId, axis, delta) => {
    const item = selectedItems.find((entry) => entry.productId === productId);
    if (!item) return;
    const current = item.userPosition || {};
    if (axis === "x") {
      updateUserAdjustment(productId, { offsetX: Number(current.offsetX || 0) + delta });
      return;
    }
    updateUserAdjustment(productId, { offsetY: Number(current.offsetY || 0) + delta });
  };

  const resizeItem = (productId, delta) => {
    const item = selectedItems.find((entry) => entry.productId === productId);
    if (!item) return;
    const currentScale = Number(item.userPosition?.scale || 1);
    updateUserAdjustment(productId, { scale: Math.max(0.2, Math.min(5, currentScale + delta)) });
  };

  const resetItemAdjustment = (productId) => {
    setSelectedItems((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, userPosition: null } : item))
    );
  };

  const handleOrderSelected = async () => {
    if (!selectedItems.length) return;
    const byId = new Map(products.map((product) => [String(product.id), product]));
    for (const item of selectedItems) {
      const product = byId.get(String(item.productId));
      if (!product || Number(product.stock || 0) <= 0) {
        setMessage(`"${item.name}" is unavailable or out of stock.`);
        continue;
      }
      await addToCart(product, { quantity: 1 });
    }
    navigate("/cart");
  };

  const buildOutfitPayload = () => ({
    name: saveName || "My Outfit",
    avatarId: selectedAvatarId,
    totalPrice,
    items: selectedItems.map((item) => ({
      productId: item.productId,
      variantId: item.variantId || null,
      category: item.category || "",
      layer: item.layer,
      position: item.userPosition || null,
    })),
  });

  const handleSave = async () => {
    if (!currentUser || !getAccessToken()) {
      setMessage("Please sign in to save outfits.");
      window.dispatchEvent(new CustomEvent("eve:open-signin"));
      return;
    }
    if (!selectedItems.length) {
      setMessage("Select at least one product before saving.");
      return;
    }
    setIsSaving(true);
    setMessage("");
    try {
      const payload = buildOutfitPayload();
      if (outfitIdParam) {
        if (outfitHydrating) {
          setMessage("Still loading outfit…");
          return;
        }
        if (!editingOutfitId) {
          setMessage("Outfit could not be loaded. Try again from Saved Outfits.");
          return;
        }
        await updateOutfit(editingOutfitId, payload);
        setMessage("Outfit updated successfully.");
        navigate(`/outfits/${editingOutfitId}`);
      } else {
        await createOutfit(payload);
        setMessage("Outfit saved successfully.");
        navigate("/saved-outfits");
      }
    } catch (error) {
      const apiError = error?.response?.data?.error;
      if (error?.code === OUTFIT_AUTH_REQUIRED || apiError === "No token provided" || error?.response?.status === 401) {
        setMessage("Please sign in to save outfits.");
        window.dispatchEvent(new CustomEvent("eve:open-signin"));
        return;
      }
      setMessage(apiError || "Failed to save outfit.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="dressing-room page page--footer-tease">
      <div className="dressing-room__layout">
        <div className="dressing-room__catalog">
          <div className="dressing-room__section-head">
            <h2>Product Catalog</h2>
            <span>{filteredProducts.length} items</span>
          </div>
          <ProductSearchBar value={search} onChange={setSearch} />
          <ProductCategoryTabs
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            onSelect={setSelectedCategoryId}
          />
          <DressingRoomProductGrid
            products={filteredProducts}
            selectedProductIds={selectedProductIds}
            onToggle={handleToggleProduct}
          />
        </div>
        <div className="dressing-room__preview dressing-room__stage-card">
          <div className="dressing-room__section-head dressing-room__section-head--stage">
            <h2>Style Stage</h2>
            <span>Avatar</span>
          </div>
          {avatars.length > 1 ? (
            <AvatarSelector avatars={avatars} selectedAvatarId={selectedAvatarId} onSelect={setSelectedAvatarId} />
          ) : null}
          <div className="dressing-room__stage-body">
            <div className="dressing-room__stage-canvas-wrap">
              <AvatarCanvas
                avatar={selectedAvatar}
                items={itemsForCanvas}
                mode="builder"
                selectedProductId={activeAdjustItemId}
                onSelectItem={setActiveAdjustItemId}
                onDragAdjustItem={(productId, delta) => {
                  applyDragAdjustment(productId, delta);
                }}
              />
            </div>
            {activeAdjustItem ? (
              <div className="dressing-room__adjust-panel dressing-room__adjust-panel--compact">
                <div className="dressing-room__adjust-panel-head">
                  <strong>{getLocalizedText(activeAdjustItem.name, "Item")}</strong>
                  <span className="dressing-room__adjust-hint">Drag on avatar · size</span>
                </div>
                <div className="dressing-room__adjust-toolbar">
                  <div className="dressing-room__adjust-row dressing-room__adjust-row--inline">
                    <span className="dressing-room__adjust-size-value">
                      {Math.round(Number(activeAdjustItem.userPosition?.scale || 1) * 100)}%
                    </span>
                    <button className="dressing-room__adjust-btn" type="button" onClick={() => resizeItem(activeAdjustItem.productId, -0.1)}>
                      −
                    </button>
                    <button className="dressing-room__adjust-btn" type="button" onClick={() => resizeItem(activeAdjustItem.productId, 0.1)}>
                      +
                    </button>
                  </div>
                  <div className="dressing-room__adjust-move dressing-room__adjust-move--inline">
                    <button className="dressing-room__adjust-btn" type="button" onClick={() => nudgeItem(activeAdjustItem.productId, "y", -2)} aria-label="Nudge up">
                      ↑
                    </button>
                    <div>
                      <button className="dressing-room__adjust-btn" type="button" onClick={() => nudgeItem(activeAdjustItem.productId, "x", -2)} aria-label="Nudge left">
                        ←
                      </button>
                      <button className="dressing-room__adjust-btn" type="button" onClick={() => nudgeItem(activeAdjustItem.productId, "y", 2)} aria-label="Nudge down">
                        ↓
                      </button>
                      <button className="dressing-room__adjust-btn" type="button" onClick={() => nudgeItem(activeAdjustItem.productId, "x", 2)} aria-label="Nudge right">
                        →
                      </button>
                    </div>
                  </div>
                  <div className="dressing-room__adjust-actions dressing-room__adjust-actions--inline">
                    <button className="dressing-room__adjust-btn dressing-room__adjust-btn--ghost" type="button" onClick={() => resetItemAdjustment(activeAdjustItem.productId)}>
                      Reset
                    </button>
                    <button
                      className="dressing-room__adjust-btn dressing-room__adjust-btn--danger"
                      type="button"
                      onClick={() => {
                        setSelectedItems((prev) =>
                          prev.filter((item) => item.productId !== activeAdjustItem.productId)
                        );
                        setActiveAdjustItemId("");
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
        <SelectedOutfitPanel
          items={selectedItems}
          totalPrice={totalPrice}
          outfitName={saveName}
          onOutfitNameChange={setSaveName}
          isEditMode={isEditMode}
          onRemove={(productId) => {
            setSelectedItems((prev) => prev.filter((item) => item.productId !== productId));
            if (activeAdjustItemId === productId) {
              setActiveAdjustItemId("");
            }
          }}
          onSave={handleSave}
          onOrder={handleOrderSelected}
          isSaving={isSaving}
          saveLabel={isEditMode ? "Save Changes" : "Save Outfit"}
          savingLabel="Saving..."
          saveDisabled={outfitHydrating}
        />
      </div>
      {(outfitHydrating || message) ? (
        <div className="dressing-room__messages" role="status">
          {outfitHydrating ? <p className="dressing-room__message">Loading outfit…</p> : null}
          {message ? <p className="dressing-room__message">{message}</p> : null}
        </div>
      ) : null}
    </section>
  );
}

export default DressingRoomPage;
