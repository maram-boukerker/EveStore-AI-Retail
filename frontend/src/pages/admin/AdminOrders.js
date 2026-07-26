import { Fragment, useEffect, useState } from "react";
import { IoChevronDown, IoSearchOutline } from "react-icons/io5";
import { getOrders, updateOrderStatus } from "../../api/productsService";

const statusOptions = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getStatusColor = (status) => {
  const colors = {
    pending: "#f59e0b",
    confirmed: "#3b82f6",
    shipped: "#8b5cf6",
    delivered: "#10b981",
    cancelled: "#ef4444",
  };
  return colors[status] || "#6b7280";
};

const formatPaymentStatus = (status) => {
  const normalizedStatus = String(status || "pending").toLowerCase();
  const labels = {
    pending: "Pending",
    initiated: "Pending",
    failed: "Pending",
    validated: "Paid",
    paid: "Paid",
    refunded: "Refunded",
  };

  return labels[normalizedStatus] || normalizedStatus;
};

const getPaymentBadgeClass = (status) => {
  const normalizedStatus = String(status || "pending").toLowerCase();

  if (normalizedStatus === "refunded") {
    return "admin-badge admin-badge--danger";
  }

  if (normalizedStatus === "validated" || normalizedStatus === "paid") {
    return "admin-badge admin-badge--green";
  }

  return "admin-badge admin-badge--orange";
};

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [updating, setUpdating] = useState(null);
  const [expandedOrder, setExpandedOrder] = useState(null);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const data = await getOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to load orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    setUpdating(orderId);
    try {
      const updated = await updateOrderStatus(orderId, newStatus);
      setOrders((prev) =>
        prev.map((order) => (order.id === orderId ? { ...order, status: updated.status } : order))
      );
    } catch (error) {
      console.error("Failed to update order:", error);
    } finally {
      setUpdating(null);
    }
  };

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      !filter ||
      order.orderNumber?.toLowerCase().includes(filter.toLowerCase()) ||
      order.shippingAddress?.fullName?.toLowerCase().includes(filter.toLowerCase()) ||
      order.shippingAddress?.phone?.includes(filter);
    const matchesStatus = !statusFilter || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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
        <h1>Orders</h1>
        <p className="admin-page__count">{filteredOrders.length} orders</p>
      </header>

      <div className="admin-page__filters">
        <div className="admin-page__search">
          <IoSearchOutline />
          <input
            type="text"
            placeholder="Search by order number, name, or phone..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="admin-page__select"
        >
          <option value="">All Status</option>
          {statusOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="admin-table">
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Total</th>
              <th>Status</th>
              <th>Payment Status</th>
              <th>Date</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.map((order) => (
              <Fragment key={order.id}>
                <tr key={order.id}>
                  <td>
                    <strong>{order.orderNumber}</strong>
                  </td>
                  <td>
                    <div>
                      <p>{order.shippingAddress?.fullName || "Guest"}</p>
                      <small>{order.shippingAddress?.phone}</small>
                    </div>
                  </td>
                  <td>{order.items?.length || 0} items</td>
                  <td>
                    <strong>{order.total?.toLocaleString()} DA</strong>
                  </td>
                  <td>
                    <span
                      className="admin-badge"
                      style={{ backgroundColor: getStatusColor(order.status) }}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td>
                    <span className={getPaymentBadgeClass(order.paymentStatus)}>
                      {formatPaymentStatus(order.paymentStatus)}
                    </span>
                  </td>
                  <td>
                    <small>{formatDate(order.createdAt)}</small>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="admin-btn admin-btn--small"
                      onClick={() =>
                        setExpandedOrder(expandedOrder === order.id ? null : order.id)
                      }
                    >
                      <IoChevronDown />
                    </button>
                  </td>
                </tr>
                {expandedOrder === order.id && (
                  <tr className="admin-table__details">
                    <td colSpan={8}>
                      <div className="admin-order-details">
                        <div className="admin-order-details__section">
                          <h4>Order Items</h4>
                          <ul>
                            {order.items?.map((item, idx) => (
                              <li key={idx}>
                                <span>
                                  {item.title} x {item.quantity}
                                </span>
                                <span>
                                  {item.size && `Size: ${item.size}`}
                                  {item.color && `, Color: ${item.color}`}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="admin-order-details__section">
                          <h4>Shipping Address</h4>
                          <p>
                            {order.shippingAddress?.fullName}
                            <br />
                            {order.shippingAddress?.addressLine}
                            <br />
                            {order.shippingAddress?.commune}, {order.shippingAddress?.wilaya}
                            <br />
                            {order.shippingAddress?.phone}
                          </p>
                        </div>
                        <div className="admin-order-details__section">
                          <h4>Payment</h4>
                          <p>
                            Method: {order.paymentMethod?.toUpperCase()}
                            <br />
                            Status: {formatPaymentStatus(order.paymentStatus)}
                          </p>
                        </div>
                        <div className="admin-order-details__section">
                          <h4>Update Status</h4>
                          <select
                            value={order.status}
                            onChange={(e) => handleStatusChange(order.id, e.target.value)}
                            disabled={updating === order.id}
                          >
                            {statusOptions.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
        {filteredOrders.length === 0 && (
          <div className="admin-table__empty">No orders found</div>
        )}
      </div>
    </div>
  );
}

export default AdminOrders;
