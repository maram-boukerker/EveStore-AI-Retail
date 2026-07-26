import { useCallback, useEffect, useState } from "react";
import { IoCashOutline, IoRefreshOutline } from "react-icons/io5";
import { getOrders } from "../../api/productsService";

function FinanceReconciliation() {
  const [loading, setLoading] = useState(true);
  const [reconciliationData, setReconciliationData] = useState([]);

  const loadOrders = useCallback(async () => {
    try {
      const data = await getOrders();
      prepareReconciliation(data);
    } catch (error) {
      console.error("Failed to load orders:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const prepareReconciliation = (ordersData) => {
    const data = {};
    
    ordersData.forEach(order => {
      const date = new Date(order.createdAt).toISOString().split("T")[0];
      const normalizedMethod = String(order.paymentMethod || "cod").toLowerCase();
      const method = ["cod", "edahabia"].includes(normalizedMethod) ? normalizedMethod : "legacy";
      
      if (!data[date]) {
        data[date] = {
          date,
          cod: { count: 0, amount: 0 },
          edahabia: { count: 0, amount: 0 },
          legacy: { count: 0, amount: 0 },
          total: { count: 0, amount: 0 },
        };
      }
      
      if (!data[date][method]) {
        data[date][method] = { count: 0, amount: 0 };
      }
      
      const amount = order.total || 0;
      const status = order.status;
      
      if (status === "delivered" || status === "confirmed" || status === "shipped") {
        data[date][method].count += 1;
        data[date][method].amount += amount;
        data[date].total.count += 1;
        data[date].total.amount += amount;
      }
    });
    
    setReconciliationData(Object.values(data).sort((a, b) => new Date(b.date) - new Date(a.date)));
  };

  const getTotals = () => {
    return reconciliationData.reduce((acc, day) => ({
      cod: { count: acc.cod.count + day.cod.count, amount: acc.cod.amount + day.cod.amount },
      edahabia: { count: acc.edahabia.count + day.edahabia.count, amount: acc.edahabia.amount + day.edahabia.amount },
      legacy: { count: acc.legacy.count + day.legacy.count, amount: acc.legacy.amount + day.legacy.amount },
      total: { count: acc.total.count + day.total.count, amount: acc.total.amount + day.total.amount },
    }), { cod: { count: 0, amount: 0 }, edahabia: { count: 0, amount: 0 }, legacy: { count: 0, amount: 0 }, total: { count: 0, amount: 0 } });
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading reconciliation...</div>
      </div>
    );
  }

  const totals = getTotals();

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Reconciliation</h1>
          <p className="admin-page__count">Payment reconciliation by date</p>
        </div>
      </header>

      <div className="reconciliation-summary">
        <div className="reconciliation-summary__item">
          <IoRefreshOutline />
          <div>
            <span className="reconciliation-summary__value">{totals.total.count}</span>
            <span className="reconciliation-summary__label">Total Transactions</span>
          </div>
        </div>
        <div className="reconciliation-summary__item">
          <IoCashOutline />
          <div>
            <span className="reconciliation-summary__value">{totals.total.amount.toLocaleString()} DA</span>
            <span className="reconciliation-summary__label">Total Amount</span>
          </div>
        </div>
      </div>

      <div className="admin-table">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>COD</th>
              <th>EDAHABIA</th>
              <th>Legacy / Other</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {reconciliationData.map((day) => (
              <tr key={day.date}>
                <td>
                  <strong>{new Date(day.date).toLocaleDateString()}</strong>
                </td>
                <td>
                  <div className="reconciliation-cell">
                    <span>{day.cod.count} orders</span>
                    <span className="reconciliation-cell__amount">{day.cod.amount.toLocaleString()} DA</span>
                  </div>
                </td>
                <td>
                  <div className="reconciliation-cell">
                    <span>{day.edahabia.count} orders</span>
                    <span className="reconciliation-cell__amount">{day.edahabia.amount.toLocaleString()} DA</span>
                  </div>
                </td>
                <td>
                  <div className="reconciliation-cell">
                    <span>{day.legacy.count} orders</span>
                    <span className="reconciliation-cell__amount">{day.legacy.amount.toLocaleString()} DA</span>
                  </div>
                </td>
                <td>
                  <div className="reconciliation-cell">
                    <strong>{day.total.count} orders</strong>
                    <strong className="reconciliation-cell__amount">{day.total.amount.toLocaleString()} DA</strong>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td><strong>Total</strong></td>
              <td>
                <div className="reconciliation-cell">
                  <span>{totals.cod.count} orders</span>
                  <span className="reconciliation-cell__amount">{totals.cod.amount.toLocaleString()} DA</span>
                </div>
              </td>
              <td>
                <div className="reconciliation-cell">
                  <span>{totals.edahabia.count} orders</span>
                  <span className="reconciliation-cell__amount">{totals.edahabia.amount.toLocaleString()} DA</span>
                </div>
              </td>
              <td>
                <div className="reconciliation-cell">
                  <span>{totals.legacy.count} orders</span>
                  <span className="reconciliation-cell__amount">{totals.legacy.amount.toLocaleString()} DA</span>
                </div>
              </td>
              <td>
                <div className="reconciliation-cell">
                  <strong>{totals.total.count} orders</strong>
                  <strong className="reconciliation-cell__amount">{totals.total.amount.toLocaleString()} DA</strong>
                </div>
              </td>
            </tr>
          </tfoot>
        </table>
        {reconciliationData.length === 0 && (
          <div className="admin-table__empty">No reconciliation data available</div>
        )}
      </div>
    </div>
  );
}

export default FinanceReconciliation;
