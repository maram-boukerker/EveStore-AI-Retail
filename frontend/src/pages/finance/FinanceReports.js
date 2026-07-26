import { useCallback, useEffect, useMemo, useState } from "react";
import { IoCalendarOutline, IoDownloadOutline } from "react-icons/io5";
import {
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
import { getFinanceReports } from "../../api/productsService";

const CHART_COLORS = ["#7f123f", "#fb7185", "#0f766e", "#f59e0b", "#2563eb"];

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

function FinanceReports() {
  const [period, setPeriod] = useState("30");
  const [granularity, setGranularity] = useState("daily");
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState({
    summary: {
      totalRevenue: 0,
      totalRefunds: 0,
      netRevenue: 0,
      transactionCount: 0,
    },
    revenueOverTime: [],
    paymentMethodBreakdown: [],
    topCustomers: [],
  });

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getFinanceReports({ period, granularity });
      setReport(data || {});
    } catch (error) {
      console.error("Failed to load finance reports:", error);
    } finally {
      setLoading(false);
    }
  }, [granularity, period]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const csvContent = useMemo(() => {
    const header = ["Period", "Revenue", "Refunds", "Net Revenue"];
    const rows = (report.revenueOverTime || []).map((entry) =>
      [entry.period, entry.revenue, entry.refunds, entry.netRevenue]
        .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
        .join(",")
    );
    return [header.join(","), ...rows].join("\n");
  }, [report.revenueOverTime]);

  const paymentMethodBreakdown = useMemo(
    () => groupPaymentMethodBreakdown(report.paymentMethodBreakdown || []),
    [report.paymentMethodBreakdown]
  );

  const handleExport = () => {
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `finance_report_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading reports...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Financial Reports</h1>
          <p className="admin-page__count">Revenue, payment methods, and customer spending trends</p>
        </div>
        <button className="admin-btn" onClick={handleExport}>
          <IoDownloadOutline />
          <span>Export CSV</span>
        </button>
      </header>

      <div className="admin-page__filters">
        <div className="admin-page__search">
          <IoCalendarOutline />
          <select
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
            style={{ border: "none", background: "transparent", cursor: "pointer" }}
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last year</option>
          </select>
        </div>
        <select
          className="admin-page__select"
          value={granularity}
          onChange={(event) => setGranularity(event.target.value)}
        >
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
      </div>

      <div className="report-cards">
        <div className="report-card">
          <span className="report-card__label">Total Revenue</span>
          <span className="report-card__value">
            {(report.summary?.totalRevenue || 0).toLocaleString()} DA
          </span>
          <span className="report-card__sub">Validated payments</span>
        </div>

        <div className="report-card">
          <span className="report-card__label">Total Refunds</span>
          <span className="report-card__value">
            {(report.summary?.totalRefunds || 0).toLocaleString()} DA
          </span>
          <span className="report-card__sub">Processed refunds</span>
        </div>

        <div className="report-card">
          <span className="report-card__label">Net Revenue</span>
          <span className="report-card__value">
            {(report.summary?.netRevenue || 0).toLocaleString()} DA
          </span>
          <span className="report-card__sub">Revenue minus refunds</span>
        </div>

        <div className="report-card">
          <span className="report-card__label">Transactions</span>
          <span className="report-card__value">{report.summary?.transactionCount || 0}</span>
          <span className="report-card__sub">Payment records in range</span>
        </div>
      </div>

      <div className="dashboard-charts" style={{ marginTop: "24px" }}>
        <section className="dashboard-card dashboard-card--chart">
          <div className="dashboard-card__header">
            <div>
              <h3>Revenue Over Time</h3>
              <p className="dashboard-card__value">Revenue, refunds, and net result</p>
            </div>
          </div>
          <div className="dashboard-chart">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={report.revenueOverTime || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(127,18,47,0.08)" vertical={false} />
                <XAxis dataKey="period" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#0f766e" radius={[6, 6, 0, 0]} />
                <Bar dataKey="refunds" fill="#ef4444" radius={[6, 6, 0, 0]} />
                <Bar dataKey="netRevenue" fill="#7f123f" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="dashboard-card dashboard-card--chart">
          <div className="dashboard-card__header">
            <div>
              <h3>Payment Method Breakdown</h3>
              <p className="dashboard-card__value">Transaction count and volume by method</p>
            </div>
          </div>
          <div className="dashboard-chart">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={paymentMethodBreakdown}
                  dataKey="amount"
                  nameKey="method"
                  cx="50%"
                  cy="50%"
                  outerRadius={95}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {paymentMethodBreakdown.map((entry, index) => (
                    <Cell key={entry.method} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`${Number(value || 0).toLocaleString()} DA`, "Amount"]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="admin-table" style={{ marginTop: "24px" }}>
        <table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Email</th>
              <th>Orders</th>
              <th>Net Spend</th>
            </tr>
          </thead>
          <tbody>
            {(report.topCustomers || []).map((customer) => (
              <tr key={`${customer.email}-${customer.customer}`}>
                <td>
                  <strong>{customer.customer}</strong>
                </td>
                <td>{customer.email || "Guest"}</td>
                <td>{customer.orders}</td>
                <td>{Number(customer.spent || 0).toLocaleString()} DA</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!report.topCustomers?.length ? (
          <div className="admin-table__empty">No customer spending data available.</div>
        ) : null}
      </div>
    </div>
  );
}

export default FinanceReports;
