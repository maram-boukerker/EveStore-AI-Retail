import { useEffect, useState } from "react";
import { IoWarningOutline } from "react-icons/io5";
import { getProducts, updateProduct } from "../../api/productsService";

function CatalogueInventory() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [editingStock, setEditingStock] = useState(null);
  const [newStock, setNewStock] = useState("");

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const data = await getProducts();
      setProducts(data);
    } catch (error) {
      console.error("Failed to load products:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStock = async (productId) => {
    const stock = parseInt(newStock);
    if (isNaN(stock) || stock < 0) {
      alert("Please enter a valid stock quantity");
      return;
    }

    try {
      await updateProduct(productId, { stock });
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, stock } : p))
      );
      setEditingStock(null);
      setNewStock("");
    } catch (error) {
      console.error("Failed to update stock:", error);
      alert("Failed to update stock");
    }
  };

  const filteredProducts = products.filter((p) => {
    const stock = p.stock || 0;
    if (filter === "all") return true;
    if (filter === "low") return stock > 0 && stock < 10;
    if (filter === "out") return stock === 0;
    if (filter === "normal") return stock >= 10;
    return true;
  });

  const lowStockCount = products.filter((p) => (p.stock || 0) > 0 && (p.stock || 0) < 10).length;
  const outOfStockCount = products.filter((p) => (p.stock || 0) === 0).length;

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading inventory...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Inventory</h1>
          <p className="admin-page__count">Manage product stock</p>
        </div>
      </header>

      <div className="inventory-stats">
        <div className="inventory-stat">
          <span className="inventory-stat__value">{products.length}</span>
          <span className="inventory-stat__label">Total Products</span>
        </div>
        <div className="inventory-stat inventory-stat--warning">
          <IoWarningOutline />
          <span className="inventory-stat__value">{lowStockCount}</span>
          <span className="inventory-stat__label">Low Stock</span>
        </div>
        <div className="inventory-stat inventory-stat--danger">
          <span className="inventory-stat__value">{outOfStockCount}</span>
          <span className="inventory-stat__label">Out of Stock</span>
        </div>
      </div>

      <div className="admin-page__filters">
        <select
          className="admin-page__select"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All Products</option>
          <option value="normal">In Stock (10+)</option>
          <option value="low">Low Stock (&lt;10)</option>
          <option value="out">Out of Stock</option>
        </select>
      </div>

      <div className="admin-table">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Current Stock</th>
              <th>Status</th>
              <th>Update Stock</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.map((product) => {
              const stock = product.stock || 0;
              const isVariantManaged = Boolean(product.variantCount || product.variants?.length);
              return (
                <tr key={product.id}>
                  <td>
                    <div className="inventory-product">
                      <img
                        src={product.image || "/images/placeholder.jpg"}
                        alt={product.name}
                        className="admin-table__image admin-table__image--small"
                      />
                      <span>{product.name}</span>
                    </div>
                  </td>
                  <td>
                    <small className="admin-table__muted">{product.slug}</small>
                  </td>
                  <td>
                    <strong>{stock}</strong>
                  </td>
                  <td>
                    {stock === 0 ? (
                      <span className="admin-badge admin-badge--danger">Out of Stock</span>
                    ) : stock < 10 ? (
                      <span className="admin-badge admin-badge--orange">Low Stock</span>
                    ) : (
                      <span className="admin-badge admin-badge--green">In Stock</span>
                    )}
                  </td>
                  <td>
                    {isVariantManaged ? (
                      <span className="admin-table__muted">Managed per variant</span>
                    ) : editingStock === product.id ? (
                      <div className="inventory-update">
                        <input
                          type="number"
                          min="0"
                          value={newStock}
                          onChange={(e) => setNewStock(e.target.value)}
                          placeholder="New quantity"
                        />
                        <button
                          className="admin-btn admin-btn--small"
                          onClick={() => handleUpdateStock(product.id)}
                        >
                          Save
                        </button>
                        <button
                          className="admin-btn admin-btn--ghost admin-btn--small"
                          onClick={() => {
                            setEditingStock(null);
                            setNewStock("");
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        className="admin-btn admin-btn--small"
                        onClick={() => {
                          setEditingStock(product.id);
                          setNewStock(String(stock));
                        }}
                      >
                        Update
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filteredProducts.length === 0 && (
          <div className="admin-table__empty">No products found</div>
        )}
      </div>
    </div>
  );
}

export default CatalogueInventory;
