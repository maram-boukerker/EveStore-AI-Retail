import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { IoCardOutline, IoCashOutline, IoCheckmarkCircleOutline, IoCloseCircleOutline } from "react-icons/io5";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { getFinancePayments, getFinanceReports } from "../../api/productsService";

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

const normalizePaymentMethodLabel = (method) => {
  const normalizedMethod = String(method || "").toLowerCase();

  if (normalizedMethod === "cod") {
    return "Cash on Delivery";
  }

  if (normalizedMethod === "edahabia") {
    return "Dahabia";
  }

  return "Legacy / Other";
};

const groupPaymentMethodBreakdown = (entries = []) => {
  const grouped = entries.reduce((accumulator, entry) => {
    const label = normalizePaymentMethodLabel(entry.method);
    const existing = accumulator.get(label) || { method: label, count: 0, amount: 0 };

    existing.count += Number(entry.count || 0);
    existing.amount += Number(entry.amount || 0);
    accumulator.set(label, existing);
    return accumulator;
  }, new Map());

  return Array.from(grouped.values());
};

function FinanceDashboard() {
  const [stats, setStats] = useState({
    totalRevenue: 0,
    pendingPayments: 0,
    validatedPayments: 0,
    failedPayments: 0,
    codOrders: 0,
    edahabiaPayments: 0,
    legacyPayments: 0,
  });
  const [analytics, setAnalytics] = useState(null);
  const [period, setPeriod] = useState(30);
  const [loading, setLoading] = useState(true);

  const loadStats = useCallback(async () => {
    try {
      const response = await getFinancePayments({ limit: 500 });
      const payments = Array.isArray(response?.data) ? response.data : [];

      const totalRevenue = payments
        .filter((payment) => payment.status === "validated" || payment.status === "paid")
        .reduce((sum, payment) => sum + (payment.amount || 0), 0);

      const pendingPayments = payments.filter((payment) => payment.status === "pending").length;
      const validatedPayments = payments.filter(
        (payment) => payment.status === "validated" || payment.status === "paid"
      ).length;
      const failedPayments = payments.filter((payment) => payment.status === "failed").length;

      const codOrders = payments.filter((payment) => payment.method === "cod").length;
      const edahabiaPayments = payments.filter((payment) => payment.method === "edahabia").length;
      const legacyPayments = payments.filter(
        (payment) => !["cod", "edahabia"].includes(String(payment.method || "").toLowerCase())
      ).length;

      setStats({
        totalRevenue,
        pendingPayments,
        validatedPayments,
        failedPayments,
        codOrders,
        edahabiaPayments,
        legacyPayments,
      });
    } catch (error) {
      console.error("Failed to load stats:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAnalytics = useCallback(async () => {
    try {
      const [data, paymentsResponse] = await Promise.all([
        getFinanceReports({ period, granularity: period > 90 ? "monthly" : "daily" }),
        getFinancePayments({ limit: 500 }),
      ]);
      const payments = Array.isArray(paymentsResponse?.data) ? paymentsResponse.data : [];
      const statusCounts = payments.reduce(
        (accumulator, payment) => {
          const key = String(payment.status || "pending").toLowerCase();
          accumulator[key] = (accumulator[key] || 0) + 1;
          return accumulator;
        },
        {}
      );

      setAnalytics({
        revenueData: data?.revenueOverTime || [],
        ordersByPayment: groupPaymentMethodBreakdown(data?.paymentMethodBreakdown || []),
        ordersByStatus: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
      });
    } catch (error) {
      console.error("Failed to load analytics:", error);
    }
  }, [period]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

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
          <p className="admin-page__count">Financial overview</p>
        </div>
      </header>

      <div className="dashboard-stats">
        <div className="dashboard-stat">
          <div className="dashboard-stat__icon dashboard-stat__icon--success">
            <IoCashOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.totalRevenue.toLocaleString()} DA</span>
            <span className="dashboard-stat__label">Total Revenue</span>
          </div>
        </div>

        <div className="dashboard-stat">
          <div className="dashboard-stat__icon">
            <IoCardOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.pendingPayments}</span>
            <span className="dashboard-stat__label">Pending Payments</span>
          </div>
        </div>

        <div className="dashboard-stat dashboard-stat--success">
          <div className="dashboard-stat__icon">
            <IoCheckmarkCircleOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.validatedPayments}</span>
            <span className="dashboard-stat__label">Validated</span>
          </div>
        </div>

        <div className="dashboard-stat dashboard-stat--warning">
          <div className="dashboard-stat__icon">
            <IoCloseCircleOutline />
          </div>
          <div className="dashboard-stat__content">
            <span className="dashboard-stat__value">{stats.failedPayments}</span>
            <span className="dashboard-stat__label">Failed</span>
          </div>
        </div>
      </div>

      <div className="dashboard-cards">
        <div className="dashboard-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <h3>Payment Methods</h3>
            <select 
              value={period} 
              onChange={(e) => setPeriod(e.target.value)}
              style={{ padding: "6px 12px", borderRadius: "6px", border: "1px solid #ddd" }}
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </select>
          </div>
          <div className="payment-methods">
            <div className="payment-method">
              <span className="payment-method__label">Cash on Delivery</span>
              <span className="payment-method__value">{stats.codOrders}</span>
            </div>
            <div className="payment-method">
              <span className="payment-method__label">Dahabia</span>
              <span className="payment-method__value">{stats.edahabiaPayments}</span>
            </div>
            {stats.legacyPayments > 0 ? (
              <div className="payment-method">
                <span className="payment-method__label">Legacy / Other</span>
                <span className="payment-method__value">{stats.legacyPayments}</span>
              </div>
            ) : null}
          </div>
        </div>

        <div className="dashboard-card">
          <h3>Quick Actions</h3>
          <div className="dashboard-card__links">
            <Link to="/finance/payments" className="dashboard-card__link">
              View Payment Records
            </Link>
            <Link to="/finance/reports" className="dashboard-card__link">
              Generate Reports
            </Link>
            <Link to="/finance/reconciliation" className="dashboard-card__link">
              Reconciliation
            </Link>
          </div>
        </div>
      </div>

      {analytics && (
        <div style={{ marginTop: "24px" }}>
          <h3 style={{ marginBottom: "16px" }}>Revenue Overview</h3>
          <div style={{ 
            background: "#fff", 
            padding: "24px", 
            borderRadius: "12px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.06)"
          }}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.revenueData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip 
                  formatter={(value) => [`${value.toLocaleString()} DA`, 'Revenue']}
                  labelFormatter={(label) => `Date: ${label}`}
                />
                <Bar dataKey="revenue" fill="#1a1a1a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {analytics && analytics.ordersByPayment && analytics.ordersByPayment.length > 0 && (
        <div style={{ marginTop: "24px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
          <div style={{ 
            background: "#fff", 
            padding: "24px", 
            borderRadius: "12px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.06)"
          }}>
            <h3 style={{ marginBottom: "16px" }}>Orders by Payment Method</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={analytics.ordersByPayment}
                  dataKey="count"
                  nameKey="method"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {analytics.ordersByPayment.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div style={{ 
            background: "#fff", 
            padding: "24px", 
            borderRadius: "12px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.06)"
          }}>
            <h3 style={{ marginBottom: "16px" }}>Orders by Status</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={analytics.ordersByStatus}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {analytics.ordersByStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

export default FinanceDashboard;
