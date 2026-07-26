import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { IoBarChartOutline, IoRefreshOutline, IoSparklesOutline, IoTimeOutline } from "react-icons/io5";
import { getArAnalyticsSummary } from "../../api/productsService";

const PERIOD_OPTIONS = [7, 30, 90];

function AdminArAnalytics() {
  const [period, setPeriod] = useState(30);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadSummary = async (selectedPeriod = period, { isRefresh = false } = {}) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const data = await getArAnalyticsSummary({ period: selectedPeriod });
      setSummary(data);
      setError("");
    } catch (loadError) {
      console.error("Failed to load AR analytics summary:", loadError);
      setError("Unable to load AR analytics right now.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadSummary(period);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period]);

  const productRows = useMemo(() => summary?.products || [], [summary]);
  const topViewedProducts = useMemo(() => summary?.topViewedProducts || [], [summary]);
  const loadTimeTrend = useMemo(() => summary?.loadTimeTrend || [], [summary]);
  const totals = summary?.totals || {
    totalProductsWithAr: 0,
    totalEvents: 0,
    totalModelViews: 0,
    totalRealtimeViews: 0,
    averageModelLoadTime: 0,
    averageRealtimeLoadTime: 0,
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading AR analytics...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>AR Analytics</h1>
          <p className="admin-page__count">
            Track 3D preview performance, realtime AR usage, and product-level load times.
          </p>
        </div>
        <div className="admin-ar-analytics__toolbar">
          <label className="admin-ar-analytics__period">
            <span>Period</span>
            <select value={period} onChange={(event) => setPeriod(Number(event.target.value) || 30)}>
              {PERIOD_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  Last {option} days
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="admin-btn admin-btn--ghost"
            onClick={() => loadSummary(period, { isRefresh: true })}
            disabled={refreshing}
          >
            <IoRefreshOutline />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
        </div>
      </header>

      {error ? <p className="admin-feedback admin-feedback--error">{error}</p> : null}

      <div className="dashboard-stats">
        <div className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoSparklesOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{totals.totalProductsWithAr}</span>
            <span className="dashboard-stat__label">Products with AR</span>
          </div>
        </div>

        <div className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoBarChartOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{totals.totalEvents}</span>
            <span className="dashboard-stat__label">Tracked AR events</span>
          </div>
        </div>

        <div className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoTimeOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{totals.averageModelLoadTime} ms</span>
            <span className="dashboard-stat__label">Avg 3D model load</span>
          </div>
        </div>

        <div className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoTimeOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{totals.averageRealtimeLoadTime} ms</span>
            <span className="dashboard-stat__label">Avg MyWebAR load</span>
          </div>
        </div>
      </div>

      <div className="dashboard-cards admin-ar-analytics__charts">
        <div className="dashboard-card">
          <h3>Top viewed AR products</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topViewedProducts}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="productName" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="totalViews" fill="#8a001f" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="dashboard-card">
          <h3>Load time trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={loadTimeTrend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="modelAverageLoadTime" stroke="#8a001f" strokeWidth={2} />
              <Line type="monotone" dataKey="realtimeAverageLoadTime" stroke="#d4af37" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="dashboard-card">
        <h3>Product AR performance</h3>
        <div className="admin-table__wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>AR Level</th>
                <th>Total Views</th>
                <th>3D Views</th>
                <th>Realtime Views</th>
                <th>Avg 3D Load</th>
                <th>Avg Realtime Load</th>
              </tr>
            </thead>
            <tbody>
              {productRows.map((product) => (
                <tr key={product.productId}>
                  <td>
                    <div className="admin-ar-analytics__product-cell">
                      <strong>{product.productName}</strong>
                      <span>{product.slug}</span>
                    </div>
                  </td>
                  <td>{product.arLevel}</td>
                  <td>{product.totalViews}</td>
                  <td>{product.modelViews}</td>
                  <td>{product.realtimeViews}</td>
                  <td>{product.averageModelLoadTime ? `${product.averageModelLoadTime} ms` : "—"}</td>
                  <td>{product.averageRealtimeLoadTime ? `${product.averageRealtimeLoadTime} ms` : "—"}</td>
                </tr>
              ))}
              {!productRows.length ? (
                <tr>
                  <td colSpan="7" className="admin-table__empty">
                    No AR products found for this period yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AdminArAnalytics;
