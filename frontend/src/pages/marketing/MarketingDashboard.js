import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  IoBanOutline,
  IoImagesOutline,
  IoMailOutline,
  IoPeopleOutline,
} from "react-icons/io5";
import {
  getMarketingSegments,
  getOrders,
  getPromotions,
  getSubscribers,
} from "../../api/productsService";

function MarketingDashboard() {
  const [stats, setStats] = useState({
    activePromoCodes: 0,
    activeSegments: 0,
    totalSubscribers: 0,
    totalOrders: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [orders, promotions, segments, subscribers] = await Promise.all([
        getOrders(),
        getPromotions(),
        getMarketingSegments(),
        getSubscribers(),
      ]);

      const activePromoCodes = promotions.filter((promotion) => promotion.isActive).length;
      const activeSegments = segments.filter((segment) => segment.isActive).length;
      const totalSubscribers = subscribers.length;
      const totalRevenue = orders
        .filter((order) => order.status === "delivered")
        .reduce((sum, order) => sum + (order.total || 0), 0);

      setStats({
        activePromoCodes,
        activeSegments,
        totalSubscribers,
        totalOrders: orders.length,
        totalRevenue,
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
          <p className="admin-page__count">Marketing overview</p>
        </div>
      </header>

      <div className="dashboard-stats">
        <Link to="/marketing/promo-codes" className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoBanOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.activePromoCodes}</span>
            <span className="dashboard-stat__label">Active Promo Codes</span>
          </div>
        </Link>

        <Link to="/marketing/curator" className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoImagesOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">Home</span>
            <span className="dashboard-stat__label">Curated Featured Picks</span>
          </div>
        </Link>

        <Link to="/marketing/segments" className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoPeopleOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.activeSegments}</span>
            <span className="dashboard-stat__label">Active Segments</span>
          </div>
        </Link>

        <Link to="/marketing/subscribers" className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoMailOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.totalSubscribers}</span>
            <span className="dashboard-stat__label">Subscribers</span>
          </div>
        </Link>

        <div className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoPeopleOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.totalOrders}</span>
            <span className="dashboard-stat__label">Total Orders</span>
          </div>
        </div>
      </div>

      <div className="dashboard-cards">
        <div className="dashboard-card">
          <h3>Quick Actions</h3>
          <div className="dashboard-card__links">
            <Link to="/marketing/promo-codes" className="dashboard-card__link">
              Create Promo Code
            </Link>
            <Link to="/marketing/curator" className="dashboard-card__link">
              Curate Homepage Features
            </Link>
            <Link to="/marketing/segments" className="dashboard-card__link">
              Build Personalized Segments
            </Link>
            <Link to="/marketing/subscribers" className="dashboard-card__link">
              View Subscribers
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MarketingDashboard;
