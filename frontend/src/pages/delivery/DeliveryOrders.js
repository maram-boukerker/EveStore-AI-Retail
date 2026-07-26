import { useEffect, useState } from "react";
import {
  IoCheckmarkCircleOutline,
  IoCubeOutline,
  IoDownloadOutline,
  IoLocationOutline,
  IoSearchOutline,
} from "react-icons/io5";
import {
  exportOrdersFile,
  getOrders,
  updateOrderDelivery,
  updateOrderStatus,
} from "../../api/productsService";

function DeliveryOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updating, setUpdating] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [savingTracking, setSavingTracking] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [trackingForm, setTrackingForm] = useState({
    deliveryProvider: "",
    trackingNumber: "",
    externalStatus: "",
    estimatedDeliveryDate: "",
  });

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const data = await getOrders();
      setOrders(data);
    } catch (error) {
      console.error("Failed to load orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    setUpdating(orderId);
    try {
      await updateOrderStatus(orderId, newStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
    } catch (error) {
      console.error("Failed to update status:", error);
      alert("Failed to update order status");
    } finally {
      setUpdating(null);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await exportOrdersFile();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `orders_export_${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to export orders:", error);
      alert("Failed to export orders");
    } finally {
      setExporting(false);
    }
  };

  const handleOpenOrder = (order) => {
    setSelectedOrder(order);
    setTrackingForm({
      deliveryProvider: order.deliveryProvider || "",
      trackingNumber: order.trackingNumber || "",
      externalStatus: order.externalStatus || "",
      estimatedDeliveryDate: order.estimatedDeliveryDate
        ? new Date(order.estimatedDeliveryDate).toISOString().slice(0, 10)
        : order.expectedDelivery
          ? new Date(order.expectedDelivery).toISOString().slice(0, 10)
          : "",
    });
  };

  const handleSaveTracking = async () => {
    if (!selectedOrder) {
      return;
    }

    setSavingTracking(true);
    try {
      const updatedOrder = await updateOrderDelivery(selectedOrder.id, {
        estimatedDeliveryDate: trackingForm.estimatedDeliveryDate || null,
        trackingNumber: trackingForm.trackingNumber || null,
        deliveryProvider: trackingForm.deliveryProvider || null,
        externalStatus: trackingForm.externalStatus || null,
      });

      const refreshedOrder = await getOrders();
      const resolvedOrder =
        refreshedOrder.find((order) => order.id === updatedOrder.id) || updatedOrder;

      setOrders(refreshedOrder);
      setSelectedOrder(resolvedOrder);
    } catch (error) {
      console.error("Failed to update tracking:", error);
      alert(error?.response?.data?.error || "Failed to update delivery info");
    } finally {
      setSavingTracking(false);
    }
  };

  const filteredOrders = orders.filter((o) => {
    const matchesSearch =
      !filter ||
      o.orderNumber?.toLowerCase().includes(filter.toLowerCase()) ||
      o.id?.toLowerCase().includes(filter.toLowerCase());
    
    const matchesStatus =
      statusFilter === "all" ||
      o.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status) => {
    const statusMap = {
      pending: { label: "Pending", class: "admin-badge--orange" },
      confirmed: { label: "Confirmed", class: "admin-badge--green" },
      shipped: { label: "Shipped", class: "admin-badge--blue" },
      delivered: { label: "Delivered", class: "admin-badge--green" },
      cancelled: { label: "Cancelled", class: "admin-badge--danger" },
    };
    const info = statusMap[status] || { label: status, class: "admin-badge--gray" };
    return <span className={`admin-badge ${info.class}`}>{info.label}</span>;
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading orders...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Assigned Orders</h1>
          <p className="admin-page__count">{filteredOrders.length} orders</p>
        </div>
        <button type="button" className="admin-btn" onClick={handleExport} disabled={exporting}>
          <IoDownloadOutline />
          <span>{exporting ? "Exporting..." : "Export Orders"}</span>
        </button>
      </header>

      <div className="admin-page__filters">
        <div className="admin-page__search">
          <IoSearchOutline />
          <input
            type="text"
            placeholder="Search by order number..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
        <select
          className="admin-page__select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
        </select>
      </div>

      <div className="admin-table">
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Delivery Address</th>
              <th>Amount</th>
              <th>Tracking</th>
              <th>Estimated Delivery</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.map((order) => (
              <tr key={order.id}>
                <td>
                  <strong>{order.orderNumber || order.id.slice(0, 8)}</strong>
                  <br />
                  <small className="admin-table__muted">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </small>
                </td>
                <td>
                  <div>{order.shippingAddress?.fullName || "N/A"}</div>
                  <small className="admin-table__muted">{order.shippingAddress?.phone || ""}</small>
                </td>
                <td>
                  <div className="delivery-address">
                    <IoLocationOutline />
                    <span>
                      {order.shippingAddress?.commune || ""}, {order.shippingAddress?.wilaya || ""}
                    </span>
                  </div>
                </td>
                <td>
                  <strong>{(order.total || 0).toLocaleString()} DA</strong>
                </td>
                <td>
                  <div>{order.deliveryProvider || "Manual"}</div>
                  <small className="admin-table__muted">
                    {order.trackingNumber || "No tracking yet"}
                  </small>
                </td>
                <td>
                  <small className="admin-table__muted">
                    {order.estimatedDeliveryDate
                      ? new Date(order.estimatedDeliveryDate).toLocaleDateString()
                      : order.expectedDelivery
                        ? new Date(order.expectedDelivery).toLocaleDateString()
                        : "Not set"}
                  </small>
                </td>
                <td>{getStatusBadge(order.status)}</td>
                <td>
                  <div className="admin-table__actions">
                    {order.status === "confirmed" && (
                      <button
                        className="admin-btn admin-btn--small"
                        onClick={() => handleUpdateStatus(order.id, "shipped")}
                        disabled={updating === order.id}
                        title="Mark as Shipped"
                      >
                        <IoCubeOutline />
                      </button>
                    )}
                    {order.status === "shipped" && (
                      <button
                        className="admin-btn admin-btn--small"
                        onClick={() => handleUpdateStatus(order.id, "delivered")}
                        disabled={updating === order.id}
                        title="Mark as Delivered"
                      >
                        <IoCheckmarkCircleOutline />
                      </button>
                    )}
                    <button
                      className="admin-btn admin-btn--small admin-btn--ghost"
                      onClick={() => handleOpenOrder(order)}
                      title="View Details"
                    >
                      <IoLocationOutline />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredOrders.length === 0 && (
          <div className="admin-table__empty">No orders found</div>
        )}
      </div>

      {selectedOrder && (
        <div className="admin-modal">
          <div className="admin-modal__backdrop" onClick={() => setSelectedOrder(null)} />
          <div className="admin-modal__content">
            <div className="admin-modal__header">
              <h2>Order Details</h2>
              <button
                type="button"
                className="admin-modal__close"
                onClick={() => setSelectedOrder(null)}
              >
                ×
              </button>
            </div>
            <div className="admin-modal__body">
              <div className="order-detail">
                <h4>Order #{selectedOrder.orderNumber || selectedOrder.id.slice(0, 8)}</h4>
                <div className="order-detail__section">
                  <h5>Customer Information</h5>
                  <p><strong>Name:</strong> {selectedOrder.shippingAddress?.fullName}</p>
                  <p><strong>Phone:</strong> {selectedOrder.shippingAddress?.phone}</p>
                </div>
                <div className="order-detail__section">
                  <h5>Delivery Address</h5>
                  <p>{selectedOrder.shippingAddress?.addressLine}</p>
                  <p>{selectedOrder.shippingAddress?.commune}, {selectedOrder.shippingAddress?.wilaya}</p>
                  <p>{selectedOrder.shippingAddress?.postalCode}</p>
                </div>
                <div className="order-detail__section">
                  <h5>Tracking</h5>
                  <div className="admin-form">
                    <div className="admin-form__row admin-form__row--half">
                      <label>
                        <span>Delivery Provider</span>
                        <input
                          type="text"
                          value={trackingForm.deliveryProvider}
                          onChange={(event) =>
                            setTrackingForm((prev) => ({
                              ...prev,
                              deliveryProvider: event.target.value,
                            }))
                          }
                          placeholder="Yalidine, Maystro, internal..."
                        />
                      </label>
                      <label>
                        <span>Tracking Number</span>
                        <input
                          type="text"
                          value={trackingForm.trackingNumber}
                          onChange={(event) =>
                            setTrackingForm((prev) => ({
                              ...prev,
                              trackingNumber: event.target.value,
                            }))
                          }
                          placeholder="Tracking reference"
                        />
                      </label>
                    </div>
                    <div className="admin-form__row">
                      <label>
                        <span>Estimated Delivery Date</span>
                        <input
                          type="date"
                          value={trackingForm.estimatedDeliveryDate}
                          onChange={(event) =>
                            setTrackingForm((prev) => ({
                              ...prev,
                              estimatedDeliveryDate: event.target.value,
                            }))
                          }
                        />
                      </label>
                    </div>
                    <div className="admin-form__row">
                      <label>
                        <span>External Status</span>
                        <input
                          type="text"
                          value={trackingForm.externalStatus}
                          onChange={(event) =>
                            setTrackingForm((prev) => ({
                              ...prev,
                              externalStatus: event.target.value,
                            }))
                          }
                          placeholder="shipment_created, in_transit..."
                        />
                      </label>
                    </div>
                    <div className="admin-form__row">
                      <button
                        type="button"
                        className="admin-btn admin-btn--small"
                        onClick={handleSaveTracking}
                        disabled={savingTracking}
                      >
                        {savingTracking ? "Saving..." : "Save Tracking"}
                      </button>
                    </div>
                  </div>
                  <p>
                    <strong>Estimated delivery:</strong>{" "}
                    {selectedOrder.estimatedDeliveryDate
                      ? new Date(selectedOrder.estimatedDeliveryDate).toLocaleDateString()
                      : selectedOrder.expectedDelivery
                        ? new Date(selectedOrder.expectedDelivery).toLocaleDateString()
                        : "Not set"}
                  </p>
                </div>
                <div className="order-detail__section">
                  <h5>Order Items</h5>
                  {selectedOrder.items?.map((item, idx) => (
                    <div key={idx} className="order-item">
                      <span>{item.title || item.name}</span>
                      <span>×{item.quantity}</span>
                      <span>{item.price} DA</span>
                    </div>
                  ))}
                </div>
                <div className="order-detail__total">
                  <strong>Total: {(selectedOrder.total || 0).toLocaleString()} DA</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DeliveryOrders;
