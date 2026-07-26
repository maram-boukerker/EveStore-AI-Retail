import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { IoBagHandleOutline, IoCubeOutline, IoFileTrayOutline, IoWarningOutline } from "react-icons/io5";
import { getProducts, getCategories, getCollections } from "../../api/productsService";
import { getOrders } from "../../api/productsService";

function CatalogueDashboard() {
  const [stats, setStats] = useState({
    products: 0,
    categories: 0,
    collections: 0,
    lowStock: 0,
    pendingOrders: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [products, categories, collections, orders] = await Promise.all([
        getProducts(),
        getCategories(),
        getCollections(),
        getOrders(),
      ]);

      const lowStock = products.filter((p) => (p.stock || 0) < 10).length;
      const pendingOrders = orders.filter((o) => o.status === "pending" || o.status === "confirmed").length;

      setStats({
        products: products.length,
        categories: categories.length,
        collections: collections.length,
        lowStock,
        pendingOrders,
      });
    } catch (error) {
      console.error("Failed to load stats:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Dashboard</h1>
          <p className="admin-page__count">Overview of your catalogue</p>
        </div>
      </header>

      <div className="dashboard-stats">
        <Link to="/catalogue/products" className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoCubeOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.products}</span>
            <span className="dashboard-stat__label">Products</span>
          </div>
        </Link>

        <Link to="/catalogue/categories" className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoFileTrayOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.categories}</span>
            <span className="dashboard-stat__label">Categories</span>
          </div>
        </Link>

        <Link to="/catalogue/collections" className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoBagHandleOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.collections}</span>
            <span className="dashboard-stat__label">Collections</span>
          </div>
        </Link>

        <Link to="/catalogue/inventory" className="dashboard-stat dashboard-stat--warning">
          <div className="dashboard-stat__icon">
            <IoWarningOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.lowStock}</span>
            <span className="dashboard-stat__label">Low Stock Items</span>
          </div>
        </Link>
      </div>

      <div className="dashboard-cards">
        <div className="dashboard-card">
          <h3>Quick Actions</h3>
          <div className="dashboard-card__links">
            <Link to="/catalogue/products" className="dashboard-card__link">
              Add New Product
            </Link>
            <Link to="/catalogue/categories" className="dashboard-card__link">
              Add New Category
            </Link>
            <Link to="/catalogue/collections" className="dashboard-card__link">
              Create Collection
            </Link>
            <Link to="/catalogue/import" className="dashboard-card__link">
              Bulk Import Products
            </Link>
          </div>
        </div>

        <div className="dashboard-card">
          <h3>Pending Orders</h3>
          <p className="dashboard-card__value">{stats.pendingOrders} orders awaiting processing</p>
          {stats.pendingOrders > 0 && (
            <Link to="/admin/orders" className="dashboard-card__link">
              View Orders →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export default CatalogueDashboard;
