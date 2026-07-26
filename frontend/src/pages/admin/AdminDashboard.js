import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  IoPeopleOutline,
  IoCubeOutline,
  IoBagHandleOutline,
  IoCashOutline,
  IoTimeOutline,
  IoCheckmarkCircleOutline,
  IoSparklesOutline,
  IoAlertCircleOutline,
  IoRemoveCircleOutline,
  IoLocationOutline,
} from "react-icons/io5";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getAdminStats, getAnalytics } from "../../api/productsService";
import useFeatureFlags from "../../hooks/useFeatureFlags";

const PERIOD_OPTIONS = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
];

const KPI_COLORS = ["#2563eb", "#10b981", "#f97316", "#8b5cf6"];
const ORDER_STATUS_COLORS = ["#2563eb", "#16a34a", "#ea580c", "#dc2626", "#7c3aed"];

function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    pendingOrders: 0,
    deliveredOrders: 0,
    lowStockProducts: 0,
    outOfStockProducts: 0,
    activeSessions: 0,
    activeUsersLast30Days: 0,
    repeatCustomersLast30Days: 0,
    averageOrdersPerActiveUser: 0,
    arEnabledProducts: 0,
    threeDModelsLinked: 0,
    realtimeArExperiences: 0,
    aiTryOnAttempts: 0,
  });
  const [analytics, setAnalytics] = useState({
    revenueData: [],
    ordersByStatus: [],
    ordersByPayment: [],
    topProducts: [],
    topWilayas: [],
  });
  const [period, setPeriod] = useState(30);
  const [loading, setLoading] = useState(true);
  const { isFeatureEnabled } = useFeatureFlags();

  const loadDashboard = useCallback(async () => {
    try {
      const [statsData, analyticsData] = await Promise.all([
        getAdminStats(),
        getAnalytics(period),
      ]);
      setStats(statsData);
      setAnalytics({
        revenueData: analyticsData?.revenueData || [],
        ordersByStatus: analyticsData?.ordersByStatus || [],
        ordersByPayment: analyticsData?.ordersByPayment || [],
        topProducts: analyticsData?.topProducts || [],
        topWilayas: analyticsData?.topWilayas || [],
      });
    } catch (error) {
      console.error("Failed to load dashboard:", error);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const kpiChartData = useMemo(
    () => [
      { metric: "Users", value: stats.totalUsers, fullValue: stats.totalUsers },
      { metric: "Products", value: stats.totalProducts, fullValue: stats.totalProducts },
      { metric: "Orders", value: stats.totalOrders, fullValue: stats.totalOrders },
      {
        metric: "Revenue",
        value: Math.max(Math.round(stats.totalRevenue / 1000), 0),
        fullValue: stats.totalRevenue,
        suffix: "k DA",
      },
    ],
    [stats]
  );

  const orderStatusData = useMemo(
    () =>
      (analytics.ordersByStatus || []).map((item, index) => ({
        ...item,
        label: item.status.replace("_", " "),
        fill: ORDER_STATUS_COLORS[index % ORDER_STATUS_COLORS.length],
      })),
    [analytics.ordersByStatus]
  );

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
          <p className="admin-page__count">Platform overview with a quick pulse on revenue, orders, and immersive content ops.</p>
        </div>
        <div className="admin-page__header-actions">
          <div className="dashboard-periods" role="tablist" aria-label="Dashboard period">
            {PERIOD_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`dashboard-periods__button ${period === option.value ? "is-active" : ""}`}
                onClick={() => setPeriod(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
          {isFeatureEnabled("ar") ? (
            <Link to="/admin/ar-content" className="admin-btn admin-btn--ghost">
              <IoSparklesOutline />
              <span>Open AR Workspace</span>
            </Link>
          ) : null}
        </div>
      </header>

      <div className="dashboard-stats">
        <div className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoPeopleOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.totalUsers}</span>
            <span className="dashboard-stat__label">Total Users</span>
          </div>
        </div>

        <div className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoCubeOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.totalProducts}</span>
            <span className="dashboard-stat__label">Total Products</span>
          </div>
        </div>

        <div className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoBagHandleOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.totalOrders}</span>
            <span className="dashboard-stat__label">Total Orders</span>
          </div>
        </div>

        <div className="dashboard-stat dashboard-stat--success">
          <div className="dashboard-stat__icon">
            <IoCashOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.totalRevenue.toLocaleString()} DA</span>
            <span className="dashboard-stat__label">Total Revenue</span>
          </div>
        </div>
      </div>

      <div className="dashboard-charts">
        <section className="dashboard-card dashboard-card--chart">
          <div className="dashboard-card__header">
            <div>
              <h3>KPI Snapshot</h3>
              <p className="dashboard-card__value">Users, products, orders, and revenue at a glance.</p>
            </div>
          </div>
          <div className="dashboard-chart">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={kpiChartData} margin={{ top: 12, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(127,18,47,0.08)" vertical={false} />
                <XAxis dataKey="metric" axisLine={false} tickLine={false} tick={{ fill: "#705b60", fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#705b60", fontSize: 12 }} />
                <Tooltip
                  cursor={{ fill: "rgba(127,18,47,0.04)" }}
                  formatter={(value, _name, entry) => {
                    if (entry?.payload?.metric === "Revenue") {
                      return [`${entry.payload.fullValue.toLocaleString()} DA`, "Revenue"];
                    }
                    return [value, entry?.payload?.metric || "Value"];
                  }}
                />
                <Bar dataKey="value" radius={[10, 10, 0, 0]}>
                  {kpiChartData.map((entry, index) => (
                    <Cell key={entry.metric} fill={KPI_COLORS[index % KPI_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="dashboard-card dashboard-card--chart">
          <div className="dashboard-card__header">
            <div>
              <h3>Revenue Trend</h3>
              <p className="dashboard-card__value">Delivered and confirmed order value over the selected period.</p>
            </div>
          </div>
          <div className="dashboard-chart">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={analytics.revenueData} margin={{ top: 12, right: 12, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashboardRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563eb" stopOpacity={0.38} />
                    <stop offset="100%" stopColor="#2563eb" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(127,18,47,0.08)" vertical={false} />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: "#705b60", fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#705b60", fontSize: 12 }} />
                <Tooltip formatter={(value) => [`${Number(value || 0).toLocaleString()} DA`, "Revenue"]} />
                <Area type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={3} fill="url(#dashboardRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="dashboard-card dashboard-card--chart">
          <div className="dashboard-card__header">
            <div>
              <h3>Order Mix</h3>
              <p className="dashboard-card__value">How current orders are distributed by status.</p>
            </div>
          </div>
          <div className="dashboard-chart dashboard-chart--split">
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={orderStatusData}
                  dataKey="count"
                  nameKey="label"
                  innerRadius={62}
                  outerRadius={94}
                  paddingAngle={4}
                >
                  {orderStatusData.map((entry) => (
                    <Cell key={entry.status} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip formatter={(value, _name, item) => [value, item?.payload?.label || "Status"]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="dashboard-chart__legend">
              {orderStatusData.map((entry) => (
                <div key={entry.status} className="dashboard-chart__legend-item">
                  <span className="dashboard-chart__legend-dot" style={{ backgroundColor: entry.fill }} />
                  <span>{entry.label}</span>
                  <strong>{entry.count}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <div className="dashboard-cards">
        <div className="dashboard-card">
          <h3>Stock Watch</h3>
          <div className="dashboard-card__stats">
            <div className="dashboard-card__stat">
              <IoCubeOutline />
              <span className="dashboard-card__stat-value">{stats.totalProducts}</span>
              <span className="dashboard-card__stat-label">Active Products</span>
            </div>
            <div className="dashboard-card__stat">
              <IoAlertCircleOutline />
              <span className="dashboard-card__stat-value">{stats.lowStockProducts}</span>
              <span className="dashboard-card__stat-label">Low Stock</span>
            </div>
            <div className="dashboard-card__stat">
              <IoRemoveCircleOutline />
              <span className="dashboard-card__stat-value">{stats.outOfStockProducts}</span>
              <span className="dashboard-card__stat-label">Out of Stock</span>
            </div>
          </div>
          <Link to="/admin/products" className="dashboard-card__link">
            Review Catalogue Stock →
          </Link>
        </div>

        <div className="dashboard-card">
          <h3>Order Status</h3>
          <div className="dashboard-card__stats">
            <div className="dashboard-card__stat">
              <IoTimeOutline />
              <span className="dashboard-card__stat-value">{stats.pendingOrders}</span>
              <span className="dashboard-card__stat-label">Pending</span>
            </div>
            <div className="dashboard-card__stat">
              <IoCheckmarkCircleOutline />
              <span className="dashboard-card__stat-value">{stats.deliveredOrders}</span>
              <span className="dashboard-card__stat-label">Delivered</span>
            </div>
          </div>
          <Link to="/admin/orders" className="dashboard-card__link">
            View All Orders →
          </Link>
        </div>

        <div className="dashboard-card">
          <h3>User Activity</h3>
          <div className="dashboard-card__stats">
            <div className="dashboard-card__stat">
              <IoPeopleOutline />
              <span className="dashboard-card__stat-value">{stats.activeUsersLast30Days}</span>
              <span className="dashboard-card__stat-label">Active Users (30d)</span>
            </div>
            <div className="dashboard-card__stat">
              <IoBagHandleOutline />
              <span className="dashboard-card__stat-value">{stats.repeatCustomersLast30Days}</span>
              <span className="dashboard-card__stat-label">Repeat Customers</span>
            </div>
            <div className="dashboard-card__stat">
              <IoTimeOutline />
              <span className="dashboard-card__stat-value">{stats.averageOrdersPerActiveUser}</span>
              <span className="dashboard-card__stat-label">Avg Orders / Active User</span>
            </div>
            <div className="dashboard-card__stat">
              <IoCheckmarkCircleOutline />
              <span className="dashboard-card__stat-value">{stats.activeSessions}</span>
              <span className="dashboard-card__stat-label">Active Sessions</span>
            </div>
          </div>
          <Link to="/admin/sessions" className="dashboard-card__link">
            Review Active Sessions →
          </Link>
        </div>

        <div className="dashboard-card">
          <h3>AR Usage Signals</h3>
          <div className="dashboard-card__stats">
            <div className="dashboard-card__stat">
              <IoSparklesOutline />
              <span className="dashboard-card__stat-value">{stats.arEnabledProducts}</span>
              <span className="dashboard-card__stat-label">AR-enabled Products</span>
            </div>
            <div className="dashboard-card__stat">
              <IoCubeOutline />
              <span className="dashboard-card__stat-value">{stats.threeDModelsLinked}</span>
              <span className="dashboard-card__stat-label">3D Models Linked</span>
            </div>
            <div className="dashboard-card__stat">
              <IoCheckmarkCircleOutline />
              <span className="dashboard-card__stat-value">{stats.aiTryOnAttempts}</span>
              <span className="dashboard-card__stat-label">AI Try-On Attempts</span>
            </div>
          </div>
          {isFeatureEnabled("ar") ? (
            <Link to="/admin/ar-content" className="dashboard-card__link">
              Open Immersive Content →
            </Link>
          ) : (
            <p className="dashboard-card__value">AR is currently disabled in platform settings.</p>
          )}
        </div>

        <div className="dashboard-card">
          <h3>Quick Links</h3>
          <div className="dashboard-card__links">
            <Link to="/admin/users" className="dashboard-card__link">
              Manage Users
            </Link>
            <Link to="/admin/products" className="dashboard-card__link">
              Manage Products
            </Link>
            {isFeatureEnabled("ar") ? (
              <Link to="/admin/ar-content" className="dashboard-card__link">
                Manage AR Content
              </Link>
            ) : null}
            <Link to="/admin/sessions" className="dashboard-card__link">
              Monitor Sessions
            </Link>
            <Link to="/admin/security" className="dashboard-card__link">
              Review Security Logs
            </Link>
            <Link to="/admin/settings" className="dashboard-card__link">
              System Settings
            </Link>
            <Link to="/admin/audit-logs" className="dashboard-card__link">
              View Audit Logs
            </Link>
          </div>
        </div>

        <div className="dashboard-card">
          <h3>Revenue Breakdown</h3>
          <div className="revenue-breakdown">
            <div className="revenue-breakdown__item">
              <span>Total Revenue</span>
              <strong>{stats.totalRevenue.toLocaleString()} DA</strong>
            </div>
            <div className="revenue-breakdown__item">
              <span>Delivered Orders</span>
              <strong>{stats.deliveredOrders}</strong>
            </div>
            <div className="revenue-breakdown__item">
              <span>Average Order Value</span>
              <strong>
                {stats.deliveredOrders > 0
                  ? Math.round(stats.totalRevenue / stats.deliveredOrders).toLocaleString()
                  : 0} DA
              </strong>
            </div>
          </div>
        </div>

        <div className="dashboard-card">
          <h3>Top Products</h3>
          <div className="dashboard-top-products">
            {(analytics.topProducts || []).slice(0, 4).map((product) => (
              <div key={product.id} className="dashboard-top-products__item">
                <img src={product.image || "/images/placeholder.jpg"} alt={product.name} />
                <div>
                  <strong>{product.name}</strong>
                  <span>{product.quantitySold} sold</span>
                </div>
              </div>
            ))}
            {!analytics.topProducts?.length ? (
              <p className="dashboard-card__value">Top product insights will appear once orders accumulate.</p>
            ) : null}
          </div>
        </div>

        <div className="dashboard-card">
          <h3>Top Wilayas</h3>
          <div className="dashboard-region-list">
            {(analytics.topWilayas || []).slice(0, 5).map((region) => (
              <div key={region.wilaya} className="dashboard-region-list__item">
                <span className="dashboard-region-list__icon">
                  <IoLocationOutline />
                </span>
                <div>
                  <strong>{region.wilaya}</strong>
                  <span>{region.orders} orders</span>
                </div>
                <em>{Number(region.revenue || 0).toLocaleString()} DA</em>
              </div>
            ))}
            {!analytics.topWilayas?.length ? (
              <p className="dashboard-card__value">Regional demand will appear once orders are placed.</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
