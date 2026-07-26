import { useEffect, useState } from "react";
import { IoCheckmarkCircle, IoLocationOutline, IoCloseOutline } from "react-icons/io5";
import { getDeliveryReturns, shipReturn, receiveReturn } from "../../api/productsService";

const STATUS_CLASSES = {
  pending: "admin-badge admin-badge--warning",
  approved: "admin-badge admin-badge--success",
  rejected: "admin-badge admin-badge--danger",
  return_shipped: "admin-badge admin-badge--info",
  return_received: "admin-badge admin-badge--success",
  refunded: "admin-badge",
  cancelled: "admin-badge",
};

const STATUS_LABELS = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  return_shipped: "Shipped",
  return_received: "Received",
  refunded: "Refunded",
  cancelled: "Cancelled",
};

function DeliveryReturns() {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [modalType, setModalType] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState("");

  useEffect(() => {
    loadReturns();
  }, []);

  const loadReturns = async () => {
    try {
      const data = await getDeliveryReturns();
      setReturns(data.data || []);
    } catch (error) {
      console.error("Failed to load returns:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleShip = async () => {
    if (!selectedReturn || !trackingNumber) return;
    setProcessing(true);
    try {
      await shipReturn(selectedReturn.id, trackingNumber);
      await loadReturns();
      setSelectedReturn(null);
      setModalType(null);
      setTrackingNumber("");
    } catch (error) {
      console.error("Failed to ship return:", error);
    } finally {
      setProcessing(false);
    }
  };

  const handleReceive = async () => {
    if (!selectedReturn) return;
    setProcessing(true);
    try {
      await receiveReturn(selectedReturn.id);
      await loadReturns();
      setSelectedReturn(null);
      setModalType(null);
    } catch (error) {
      console.error("Failed to receive return:", error);
    } finally {
      setProcessing(false);
    }
  };

  const closeModal = () => {
    setSelectedReturn(null);
    setModalType(null);
    setTrackingNumber("");
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading returns...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1 className="admin-page__title">Returns Management</h1>
          <p className="admin-page__count">{returns.length} returns to process</p>
        </div>
      </header>

      <div className="admin-table">
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Reason</th>
              <th>Approved Amount</th>
              <th>Status</th>
              <th>Tracking</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {returns.length === 0 ? (
              <tr>
                <td colSpan="7" className="admin-table__empty">No returns to process</td>
              </tr>
            ) : (
              returns.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.order?.orderNumber || item.orderId}</strong></td>
                  <td>
                    {item.user?.firstName} {item.user?.lastName}
                    <div className="admin-table__muted">{item.user?.email}</div>
                  </td>
                  <td>{item.reason}</td>
                  <td>{item.approvedAmount ? `${item.approvedAmount} DZD` : "-"}</td>
                  <td>
                    <span className={STATUS_CLASSES[item.status] || "admin-badge"}>
                      {STATUS_LABELS[item.status] || item.status}
                    </span>
                  </td>
                  <td>
                    {item.trackingNumber ? (
                      <span className="admin-table__tracking">
                        <IoLocationOutline /> {item.trackingNumber}
                      </span>
                    ) : (
                      <span className="admin-table__muted">-</span>
                    )}
                  </td>
                  <td className="admin-table__actions">
                    {item.status === "approved" && (
                      <button
                        type="button"
                        className="admin-btn admin-btn--small"
                        onClick={() => {
                          setSelectedReturn(item);
                          setModalType("ship");
                          setTrackingNumber("");
                        }}
                      >
                        <IoLocationOutline /> Ship
                      </button>
                    )}
                    {item.status === "return_shipped" && (
                      <button
                        type="button"
                        className="admin-btn admin-btn--small admin-btn--success"
                        onClick={() => {
                          setSelectedReturn(item);
                          setModalType("receive");
                        }}
                      >
                        <IoCheckmarkCircle /> Receive
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedReturn && modalType === "ship" && (
        <div className="admin-modal">
          <div className="admin-modal__backdrop" onClick={closeModal} />
          <div className="admin-modal__content" style={{ maxWidth: "480px" }}>
            <div className="admin-modal__header">
              <h2>Mark as Shipped</h2>
              <button type="button" className="admin-modal__close" onClick={closeModal}>
                <IoCloseOutline />
              </button>
            </div>
            <div className="admin-modal__body">
              <div className="admin-form">
                <label className="admin-form__label">
                  <span>Tracking Number *</span>
                  <input
                    type="text"
                    className="admin-form__input"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="Enter tracking number from the courier"
                  />
                </label>
              </div>
            </div>
            <div className="admin-modal__footer">
              <button
                type="button"
                className="admin-btn"
                onClick={handleShip}
                disabled={processing || !trackingNumber}
              >
                {processing ? "Processing..." : "Confirm Shipment"}
              </button>
              <button type="button" className="admin-btn admin-btn--ghost" onClick={closeModal}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedReturn && modalType === "receive" && (
        <div className="admin-modal">
          <div className="admin-modal__backdrop" onClick={closeModal} />
          <div className="admin-modal__content" style={{ maxWidth: "400px" }}>
            <div className="admin-modal__header">
              <h2>Confirm Receipt</h2>
              <button type="button" className="admin-modal__close" onClick={closeModal}>
                <IoCloseOutline />
              </button>
            </div>
            <div className="admin-modal__body">
              <p>Confirm that the returned item has been received at the warehouse for order <strong>{selectedReturn.order?.orderNumber}</strong>?</p>
              {selectedReturn.trackingNumber && (
                <p className="admin-table__muted" style={{ marginTop: "8px" }}>
                  Tracking: {selectedReturn.trackingNumber}
                </p>
              )}
            </div>
            <div className="admin-modal__footer">
              <button
                type="button"
                className="admin-btn admin-btn--success"
                onClick={handleReceive}
                disabled={processing}
              >
                {processing ? "Processing..." : "Confirm Receipt"}
              </button>
              <button type="button" className="admin-btn admin-btn--ghost" onClick={closeModal}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DeliveryReturns;