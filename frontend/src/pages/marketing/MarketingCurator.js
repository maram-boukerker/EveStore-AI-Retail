import { useEffect, useMemo, useState } from "react";
import {
  IoArrowDownOutline,
  IoArrowUpOutline,
  IoSaveOutline,
  IoSearchOutline,
  IoStar,
  IoStarOutline,
} from "react-icons/io5";
import {
  getMarketingFeaturedProducts,
  updateMarketingFeaturedProducts,
} from "../../api/productsService";

const moveItem = (items, index, direction) => {
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= items.length) {
    return items;
  }

  const nextItems = [...items];
  const [item] = nextItems.splice(index, 1);
  nextItems.splice(nextIndex, 0, item);
  return nextItems;
};

function MarketingCurator() {
  const [products, setProducts] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [initialFeaturedIds, setInitialFeaturedIds] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadCurator = async () => {
      try {
        const response = await getMarketingFeaturedProducts();
        setProducts(response.products || []);
        setFeaturedProducts(response.featured || []);
        setInitialFeaturedIds((response.featured || []).map((product) => product.id));
      } catch (error) {
        console.error("Failed to load homepage curator:", error);
      } finally {
        setLoading(false);
      }
    };

    loadCurator();
  }, []);

  const featuredIds = useMemo(
    () => new Set(featuredProducts.map((product) => product.id)),
    [featuredProducts]
  );

  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    if (!normalizedSearch) {
      return products;
    }

    return products.filter((product) => {
      const title = String(product.title || product.name || "").toLowerCase();
      const slug = String(product.slug || "").toLowerCase();
      return title.includes(normalizedSearch) || slug.includes(normalizedSearch);
    });
  }, [products, search]);

  const hasChanges = useMemo(() => {
    const currentIds = featuredProducts.map((product) => product.id);
    return JSON.stringify(currentIds) !== JSON.stringify(initialFeaturedIds);
  }, [featuredProducts, initialFeaturedIds]);

  const toggleFeatured = (product) => {
    setFeaturedProducts((previous) => {
      if (previous.some((entry) => entry.id === product.id)) {
        return previous.filter((entry) => entry.id !== product.id);
      }

      return [...previous, product];
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await updateMarketingFeaturedProducts(
        featuredProducts.map((product) => product.id)
      );
      const nextFeatured = response.featured || [];
      setFeaturedProducts(nextFeatured);
      setInitialFeaturedIds(nextFeatured.map((product) => product.id));
    } catch (error) {
      console.error("Failed to update homepage curator:", error);
      alert(error?.response?.data?.error || "Failed to update homepage featured products.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading homepage curator...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Homepage Curator</h1>
          <p className="admin-page__count">
            {featuredProducts.length} featured products on the homepage
          </p>
        </div>
        <button
          type="button"
          className="admin-btn"
          onClick={handleSave}
          disabled={saving || !hasChanges}
        >
          <IoSaveOutline />
          <span>{saving ? "Saving..." : "Save Homepage Order"}</span>
        </button>
      </header>

      <div
        className="dashboard-cards"
        style={{ gridTemplateColumns: "minmax(320px, 0.9fr) minmax(420px, 1.1fr)" }}
      >
        <section className="dashboard-card">
          <div className="dashboard-card__header">
            <div>
              <h3>Current Featured Order</h3>
              <p className="dashboard-card__value">These products appear first on the homepage.</p>
            </div>
          </div>

          {featuredProducts.length === 0 ? (
            <div className="admin-table__empty">No featured products selected yet.</div>
          ) : (
            <div style={{ display: "grid", gap: "12px" }}>
              {featuredProducts.map((product, index) => (
                <article
                  key={product.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "64px 1fr auto",
                    gap: "12px",
                    alignItems: "center",
                    padding: "14px",
                    borderRadius: "16px",
                    border: "1px solid rgba(127, 18, 47, 0.12)",
                    background: "#fffaf9",
                  }}
                >
                  <img
                    src={product.image || "/images/gigi.jpg"}
                    alt={product.title}
                    style={{
                      width: "64px",
                      height: "64px",
                      objectFit: "cover",
                      borderRadius: "14px",
                    }}
                    onError={(event) => {
                      event.currentTarget.src = "/images/gigi.jpg";
                    }}
                  />
                  <div>
                    <strong>{product.title}</strong>
                    <p style={{ margin: "6px 0 0", color: "#6b7280" }}>
                      #{index + 1} • {product.status} • {product.price?.toLocaleString()} DA
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      type="button"
                      className="admin-btn admin-btn--small admin-btn--ghost"
                      onClick={() =>
                        setFeaturedProducts((previous) => moveItem(previous, index, -1))
                      }
                      disabled={index === 0}
                      aria-label={`Move ${product.title} up`}
                    >
                      <IoArrowUpOutline />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--small admin-btn--ghost"
                      onClick={() =>
                        setFeaturedProducts((previous) => moveItem(previous, index, 1))
                      }
                      disabled={index === featuredProducts.length - 1}
                      aria-label={`Move ${product.title} down`}
                    >
                      <IoArrowDownOutline />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--small admin-btn--danger"
                      onClick={() => toggleFeatured(product)}
                    >
                      <IoStarOutline />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="dashboard-card">
          <div className="dashboard-card__header">
            <div>
              <h3>Product Library</h3>
              <p className="dashboard-card__value">Toggle any product into the homepage rotation.</p>
            </div>
          </div>

          <div className="admin-page__filters" style={{ marginBottom: "16px" }}>
            <div className="admin-page__search">
              <IoSearchOutline />
              <input
                type="text"
                placeholder="Search products by name or slug..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          <div style={{ display: "grid", gap: "10px", maxHeight: "680px", overflowY: "auto", paddingRight: "4px" }}>
            {filteredProducts.map((product) => {
              const isFeatured = featuredIds.has(product.id);
              return (
                <article
                  key={product.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "56px 1fr auto",
                    gap: "12px",
                    alignItems: "center",
                    padding: "12px",
                    borderRadius: "14px",
                    border: isFeatured
                      ? "1px solid rgba(127, 18, 47, 0.24)"
                      : "1px solid rgba(15, 23, 42, 0.08)",
                    background: isFeatured ? "#fff3f6" : "#ffffff",
                  }}
                >
                  <img
                    src={product.image || "/images/gigi.jpg"}
                    alt={product.title}
                    style={{
                      width: "56px",
                      height: "56px",
                      objectFit: "cover",
                      borderRadius: "12px",
                    }}
                    onError={(event) => {
                      event.currentTarget.src = "/images/gigi.jpg";
                    }}
                  />
                  <div>
                    <strong>{product.title}</strong>
                    <p style={{ margin: "6px 0 0", color: "#6b7280" }}>
                      {product.slug} • {product.status} • {product.price?.toLocaleString()} DA
                    </p>
                  </div>
                  <button
                    type="button"
                    className={`admin-btn admin-btn--small ${isFeatured ? "" : "admin-btn--ghost"}`}
                    onClick={() => toggleFeatured(product)}
                  >
                    {isFeatured ? <IoStar /> : <IoStarOutline />}
                  </button>
                </article>
              );
            })}
            {filteredProducts.length === 0 ? (
              <div className="admin-table__empty">No products match this search.</div>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}

export default MarketingCurator;
