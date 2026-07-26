import { useCallback, useEffect, useState } from "react";
import {
  IoCheckmarkCircleOutline,
  IoCloseOutline,
  IoRefreshOutline,
  IoSearchOutline,
} from "react-icons/io5";
import {
  createFinanceRefund,
  getFinancePayments,
  validateFinancePayment,
} from "../../api/productsService";

const defaultFilters = {
  search: "",
  user: "",
  paymentMethod: "",
  status: "",
  from: "",
  to: "",
};

const defaultRefundForm = {
  paymentId: "",
  refundAmount: "",
  refundReason: "",
};

function FinancePayments() {
  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState({ total: 0 });
  const [filters, setFilters] = useState(defaultFilters);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [refunding, setRefunding] = useState(false);
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [refundForm, setRefundForm] = useState(defaultRefundForm);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getFinancePayments({ ...filters, limit: 200 });
      setPayments(Array.isArray(response?.data) ? response.data : []);
      setPagination(response?.pagination || { total: 0 });
    } catch (error) {
      console.error("Failed to load payments:", error);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleValidatePayment = async (paymentId) => {
    setUpdating(paymentId);
    try {
      const updatedPayment = await validateFinancePayment(paymentId);
      setPayments((prev) =>
        prev.map((payment) => (payment.id === updatedPayment.id ? updatedPayment : payment))
      );
    } catch (error) {
      console.error("Failed to validate payment:", error);
      alert(error?.response?.data?.error || "Failed to validate payment");
    } finally {
      setUpdating(null);
    }
  };

  const openRefundModal = (payment) => {
    setRefundForm({
      paymentId: payment.id,
      refundAmount: payment.amount,
      refundReason: "",
    });
    setRefundModalOpen(true);
  };

  const closeRefundModal = () => {
    setRefundModalOpen(false);
    setRefundForm(defaultRefundForm);
  };

  const handleRefund = async () => {
    if (!refundForm.paymentId || !refundForm.refundReason.trim()) {
      alert("Refund reason is required.");
      return;
    }

    setRefunding(true);
    try {
      await createFinanceRefund({
        paymentId: refundForm.paymentId,
        refundAmount: parseInt(refundForm.refundAmount, 10) || 0,
        refundReason: refundForm.refundReason.trim(),
      });
      await loadPayments();
      closeRefundModal();
    } catch (error) {
      console.error("Failed to process refund:", error);
      alert(error?.response?.data?.error || "Failed to process refund");
    } finally {
      setRefunding(false);
    }
  };

  const getPaymentStatusBadge = (payment) => {
    const normalizedStatus = String(payment.status || "").toLowerCase();

    if (normalizedStatus === "validated" || normalizedStatus === "paid") {
      return <span className="admin-badge admin-badge--green">Paid</span>;
    }

    if (normalizedStatus === "refunded") {
      return <span className="admin-badge admin-badge--blue">Refunded</span>;
    }

    if (normalizedStatus === "failed") {
      return <span className="admin-badge admin-badge--danger">Failed</span>;
    }

    return <span className="admin-badge admin-badge--orange">Pending</span>;
  };

  const canValidatePayment = (payment) => {
    const normalizedStatus = String(payment?.status || "").toLowerCase();
    return normalizedStatus === "pending" || normalizedStatus === "initiated";
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading payment records...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Payment Records</h1>
          <p className="admin-page__count">{pagination.total || payments.length} transactions</p>
        </div>
      </header>

      <div className="admin-page__filters" style={{ display: "grid", gridTemplateColumns: "2fr repeat(5, 1fr)", gap: "12px" }}>
        <div className="admin-page__search">
          <IoSearchOutline />
          <input
            type="text"
            placeholder="Search order, customer, or email..."
            value={filters.search}
            onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
          />
        </div>
        <input
          type="text"
          className="admin-page__select"
          placeholder="Customer filter"
          value={filters.user}
          onChange={(event) => setFilters((prev) => ({ ...prev, user: event.target.value }))}
        />
        <select
          className="admin-page__select"
          value={filters.paymentMethod}
          onChange={(event) => setFilters((prev) => ({ ...prev, paymentMethod: event.target.value }))}
        >
          <option value="">All methods</option>
          <option value="cod">COD</option>
          <option value="edahabia">EDAHABIA</option>
        </select>
        <select
          className="admin-page__select"
          value={filters.status}
          onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="initiated">Initiated</option>
          <option value="paid">Paid</option>
          <option value="validated">Validated</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
        <input
          type="date"
          className="admin-page__select"
          value={filters.from}
          onChange={(event) => setFilters((prev) => ({ ...prev, from: event.target.value }))}
        />
        <input
          type="date"
          className="admin-page__select"
          value={filters.to}
          onChange={(event) => setFilters((prev) => ({ ...prev, to: event.target.value }))}
        />
      </div>

      <div className="admin-table">
        <table>
          <thead>
            <tr>
              <th>Order Reference</th>
              <th>Customer</th>
              <th>Amount</th>
              <th>Payment Method</th>
              <th>Status</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((payment) => (
              <tr key={payment.id}>
                <td>
                  <strong>{payment.orderReference || payment.order?.orderNumber || payment.orderId}</strong>
                  <br />
                  <small className="admin-table__muted">{payment.id.slice(0, 8)}</small>
                </td>
                <td>
                  <div>{payment.customerName || "Guest"}</div>
                  <small className="admin-table__muted">{payment.customerEmail || payment.phone || ""}</small>
                </td>
                <td>
                  <strong>{(payment.amount || 0).toLocaleString()} DA</strong>
                </td>
                <td>{String(payment.method || "").toUpperCase()}</td>
                <td>{getPaymentStatusBadge(payment)}</td>
                <td>
                  <small className="admin-table__muted">
                    {new Date(payment.createdAt).toLocaleDateString()}
                  </small>
                </td>
                <td>
                  <div className="admin-table__actions">
                    {canValidatePayment(payment) ? (
                      <button
                        type="button"
                        className="admin-btn admin-btn--small"
                        onClick={() => handleValidatePayment(payment.id)}
                        disabled={updating === payment.id}
                        title="Validate Payment"
                      >
                        <IoCheckmarkCircleOutline />
                      </button>
                    ) : null}
                    {(payment.status === "validated" || payment.status === "paid") && !payment.refunds?.length ? (
                      <button
                        type="button"
                        className="admin-btn admin-btn--small admin-btn--ghost"
                        onClick={() => openRefundModal(payment)}
                        disabled={updating === payment.id}
                        title="Refund Payment"
                      >
                        <IoRefreshOutline />
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {payments.length === 0 ? (
          <div className="admin-table__empty">No payment records found.</div>
        ) : null}
      </div>

      {refundModalOpen ? (
        <div className="admin-modal">
          <div className="admin-modal__backdrop" onClick={closeRefundModal} />
          <div className="admin-modal__content">
            <div className="admin-modal__header">
              <h2>Process Refund</h2>
              <button type="button" className="admin-modal__close" onClick={closeRefundModal}>
                <IoCloseOutline />
              </button>
            </div>
            <div className="admin-modal__body">
              <div className="admin-form">
                <div className="admin-form__row">
                  <label>
                    <span>Refund Amount (DA)</span>
                    <input
                      type="number"
                      min="1"
                      value={refundForm.refundAmount}
                      onChange={(event) =>
                        setRefundForm((prev) => ({ ...prev, refundAmount: event.target.value }))
                      }
                    />
                  </label>
                </div>
                <div className="admin-form__row">
                  <label>
                    <span>Refund Reason</span>
                    <textarea
                      rows="4"
                      value={refundForm.refundReason}
                      onChange={(event) =>
                        setRefundForm((prev) => ({ ...prev, refundReason: event.target.value }))
                      }
                    />
                  </label>
                </div>
              </div>
            </div>
            <div className="admin-modal__footer">
              <button type="button" className="admin-btn admin-btn--ghost" onClick={closeRefundModal}>
                Cancel
              </button>
              <button type="button" className="admin-btn" onClick={handleRefund} disabled={refunding}>
                {refunding ? "Refunding..." : "Process Refund"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default FinancePayments;
