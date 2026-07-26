import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { IoCheckmarkCircleOutline, IoCubeOutline, IoTimeOutline, IoLocationOutline } from "react-icons/io5";
import { getOrders } from "../../api/productsService";

function DeliveryDashboard() {
  const [stats, setStats] = useState({
    pending: 0,
    shipped: 0,
    delivered: 0,
    total: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const orders = await getOrders();
      
      const pending = orders.filter(o => o.status === "confirmed").length;
      const shipped = orders.filter(o => o.status === "shipped").length;
      const delivered = orders.filter(o => o.status === "delivered").length;

      setStats({
        pending,
        shipped,
        delivered,
        total: orders.length,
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
          <p className="admin-page__count">Delivery overview</p>
        </div>
      </header>

      <div className="dashboard-stats">
        <div className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoTimeOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.pending}</span>
            <span className="dashboard-stat__label">Pending Delivery</span>
          </div>
        </div>

        <div className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoCubeOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.shipped}</span>
            <span className="dashboard-stat__label">In Transit</span>
          </div>
        </div>

        <div className="dashboard-stat dashboard-stat--success">
          <div className="dashboard-stat__icon">
            <IoCheckmarkCircleOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.delivered}</span>
            <span className="dashboard-stat__label">Delivered</span>
          </div>
        </div>

        <div className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoLocationOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.total}</span>
            <span className="dashboard-stat__label">Total Orders</span>
          </div>
        </div>
      </div>

      <div className="dashboard-cards">
        <div className="dashboard-card">
          <h3>Quick Actions</h3>
          <div className="dashboard-card__links">
            <Link to="/delivery/orders" className="dashboard-card__link">
              View Assigned Orders
            </Link>
            <Link to="/delivery/settings" className="dashboard-card__link">
              Manage Delivery Zones
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DeliveryDashboard;
