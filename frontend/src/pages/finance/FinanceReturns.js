import { useEffect, useState } from "react";
import { IoCashOutline, IoCheckmarkCircle, IoCloseOutline } from "react-icons/io5";
import { getFinanceReturns, processRefund } from "../../api/productsService";

const STATUS_CLASSES = {
  pending: "admin-badge admin-badge--warning",
  approved: "admin-badge admin-badge--success",
  rejected: "admin-badge admin-badge--danger",
  return_shipped: "admin-badge admin-badge--info",
  return_received: "admin-badge admin-badge--success",
  refunded: "admin-badge admin-badge--success",
  cancelled: "admin-badge",
};

const STATUS_LABELS = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  return_shipped: "Shipped",
  return_received: "Ready for Refund",
  refunded: "Refunded",
  cancelled: "Cancelled",
};

function FinanceReturns() {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    loadReturns();
  }, []);

  const loadReturns = async () => {
    try {
      const data = await getFinanceReturns();
      setReturns(data.data || []);
    } catch (error) {
      console.error("Failed to load returns:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefund = async () => {
    if (!selectedReturn) return;
    setProcessing(true);
    try {
      await processRefund(selectedReturn.id);
      await loadReturns();
      setSelectedReturn(null);
      setShowConfirmModal(false);
    } catch (error) {
      console.error("Failed to process refund:", error);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading returns...</div>
      </div>
    );
  }

  const pendingReturns = returns.filter(r => r.status === "return_received");
  const completedReturns = returns.filter(r => r.status === "refunded");

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1 className="admin-page__title">Refund Processing</h1>
          <p className="admin-page__count">{pendingReturns.length} returns ready for refund</p>
        </div>
      </header>

      {pendingReturns.length > 0 && (
        <>
          <h3 style={{ marginBottom: "16px", color: "#374151" }}>Pending Refunds</h3>
          <div className="admin-table" style={{ marginBottom: "32px" }}>
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Reason</th>
                  <th>Approved Amount</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {pendingReturns.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.order?.orderNumber || item.orderId}</strong></td>
                    <td>
                      {item.user?.firstName} {item.user?.lastName}
                      <div className="admin-table__muted">{item.user?.email}</div>
                    </td>
                    <td>{item.reason}</td>
                    <td><strong>{item.approvedAmount || item.order?.total || 0} DZD</strong></td>
                    <td>
                      <span className={STATUS_CLASSES[item.status] || "admin-badge"}>
                        {STATUS_LABELS[item.status] || item.status}
                      </span>
                    </td>
                    <td className="admin-table__actions">
                      <button
                        type="button"
                        className="admin-btn admin-btn--small admin-btn--success"
                        onClick={() => {
                          setSelectedReturn(item);
                          setShowConfirmModal(true);
                        }}
                      >
                        <IoCashOutline /> Process Refund
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {completedReturns.length > 0 && (
        <>
          <h3 style={{ marginBottom: "16px", color: "#374151" }}>Completed Refunds</h3>
          <div className="admin-table">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Reason</th>
                  <th>Refund Amount</th>
                  <th>Status</th>
                  <th>Processed</th>
                </tr>
              </thead>
              <tbody>
                {completedReturns.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.order?.orderNumber || item.orderId}</strong></td>
                    <td>
                      {item.user?.firstName} {item.user?.lastName}
                      <div className="admin-table__muted">{item.user?.email}</div>
                    </td>
                    <td>{item.reason}</td>
                    <td><strong>{item.approvedAmount || 0} DZD</strong></td>
                    <td>
                      <span className={STATUS_CLASSES[item.status] || "admin-badge"}>
                        {STATUS_LABELS[item.status] || item.status}
                      </span>
                    </td>
                    <td className="admin-table__muted">
                      {item.refundedAt ? new Date(item.refundedAt).toLocaleDateString() : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {returns.length === 0 && (
        <div className="admin-table">
          <table>
            <tbody>
              <tr>
                <td colSpan="6" className="admin-table__empty">No returns to process</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {selectedReturn && showConfirmModal && (
        <div className="admin-modal">
          <div className="admin-modal__backdrop" onClick={() => setShowConfirmModal(false)} />
          <div className="admin-modal__content" style={{ maxWidth: "500px" }}>
            <div className="admin-modal__header">
              <h2>Process Refund</h2>
              <button type="button" className="admin-modal__close" onClick={() => setShowConfirmModal(false)}>
                <IoCloseOutline />
              </button>
            </div>
            <div className="admin-modal__body">
              <div className="admin-form__row">
                <strong>Order:</strong> {selectedReturn.order?.orderNumber}
              </div>
              <div className="admin-form__row">
                <strong>Customer:</strong> {selectedReturn.user?.firstName} {selectedReturn.user?.lastName}
              </div>
              <div className="admin-form__row">
                <strong>Email:</strong> {selectedReturn.user?.email}
              </div>
              <div className="admin-form__row">
                <strong>Reason:</strong> {selectedReturn.reason}
              </div>
              <div className="admin-form__row" style={{ marginTop: "16px", padding: "12px", background: "#f0fdf4", borderRadius: "6px" }}>
                <strong style={{ color: "#166534" }}>Refund Amount: {selectedReturn.approvedAmount || selectedReturn.order?.total || 0} DZD</strong>
              </div>
            </div>
            <div className="admin-modal__footer">
              <button
                type="button"
                className="admin-btn admin-btn--success"
                onClick={handleRefund}
                disabled={processing}
              >
                {processing ? "Processing..." : "Process Refund"}
              </button>
              <button type="button" className="admin-btn admin-btn--ghost" onClick={() => setShowConfirmModal(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FinanceReturns;