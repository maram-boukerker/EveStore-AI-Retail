import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  IoCheckmarkCircleOutline,
  IoCubeOutline,
  IoLocationOutline,
  IoRefreshOutline,
  IoSearchOutline,
  IoTimeOutline,
} from "react-icons/io5";
import { getOrderById, getOrders } from "../api/productsService";
import useAuth from "../hooks/useAuth";

const POLL_INTERVAL_MS = 10000;

const statusSteps = [
  { key: "pending", label: "Pending", icon: IoTimeOutline },
  { key: "confirmed", label: "Confirmed", icon: IoCheckmarkCircleOutline },
  { key: "shipped", label: "Shipped", icon: IoCubeOutline },
  { key: "delivered", label: "Delivered", icon: IoCheckmarkCircleOutline },
];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const formatOrderDate = (value) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value || "";
  }

  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatOrderReference = (order) => order?.orderNumber || order?.id || "";

const getTrackingStage = (status) => {
  const normalizedStatus = String(status || "").toLowerCase();

  if (normalizedStatus === "delivered") {
    return "delivered";
  }

  if (normalizedStatus === "shipped") {
    return "shipped";
  }

  if (normalizedStatus === "confirmed") {
    return "confirmed";
  }

  return "pending";
};

const getStatusCopy = (status) => {
  const normalizedStatus = String(status || "").toLowerCase();

  if (normalizedStatus === "delivered") {
    return "Your order has been delivered.";
  }

  if (normalizedStatus === "shipped") {
    return "Your parcel is on the way.";
  }

  if (normalizedStatus === "confirmed") {
    return "Your order is confirmed and being prepared.";
  }

  if (normalizedStatus === "cancelled") {
    return "This order was cancelled.";
  }

  if (normalizedStatus === "pending") {
    return "Your order is waiting for confirmation.";
  }

  return "We received your order and it is waiting to be shipped.";
};

function OrderTracking() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { orderRef } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialLookup = orderRef || searchParams.get("order") || "";

  const [searchQuery, setSearchQuery] = useState(initialLookup);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);

  const loadOrder = async (reference, { silent = false } = {}) => {
    const normalizedReference = String(reference || "").trim();

    if (!normalizedReference) {
      setOrder(null);
      setError("Please enter an order number.");
      return null;
    }

    if (!silent) {
      setLoading(true);
    }

    setError("");

    try {
      let nextOrder = null;
      const looksLikeId = UUID_PATTERN.test(normalizedReference);

      if (looksLikeId) {
        nextOrder = await getOrderById(normalizedReference);
      } else {
        const allOrders = await getOrders();
        nextOrder =
          allOrders.find(
            (entry) =>
              entry.orderNumber?.toLowerCase() === normalizedReference.toLowerCase() ||
              entry.id?.toLowerCase() === normalizedReference.toLowerCase()
          ) || null;
      }

      if (!nextOrder) {
        setOrder(null);
        setError("We couldn’t find an order with that reference.");
        return null;
      }

      setOrder(nextOrder);
      setLastUpdatedAt(new Date().toISOString());
      return nextOrder;
    } catch (loadError) {
      setOrder(null);
      setError("Failed to load the tracking details. Please try again.");
      return null;
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!currentUser || !initialLookup) {
      return;
    }

    setSearchQuery(initialLookup);
    loadOrder(initialLookup);
  }, [currentUser, initialLookup]);

  useEffect(() => {
    if (!currentUser || !order?.id) {
      return;
    }

    const intervalId = window.setInterval(() => {
      loadOrder(order.id, { silent: true });
    }, POLL_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [currentUser, order?.id]);

  const activeStepIndex = statusSteps.findIndex(
    (step) => step.key === getTrackingStage(order?.status)
  );

  const totalItems = useMemo(
    () =>
      Array.isArray(order?.items)
        ? order.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
        : 0,
    [order?.items]
  );

  const handleSearch = async () => {
    const result = await loadOrder(searchQuery);

    if (!result) {
      return;
    }

    const nextReference = result.orderNumber || result.id;
    setSearchParams({ order: nextReference });
    navigate(`/track/${encodeURIComponent(result.id)}`, { replace: true });
  };

  if (!currentUser) {
    return (
      <div className="track-page">
        <div className="track-page__hero">
          <h1>Track Your Order</h1>
          <p>Sign in to view live order tracking updates from your account.</p>
          <div className="checkout-page__guest-actions">
            <button
              type="button"
              className="checkout-page__button"
              onClick={() => window.dispatchEvent(new CustomEvent("eve:open-signin"))}
            >
              Sign in
            </button>
            <Link to="/shop" className="checkout-page__button checkout-page__button--ghost">
              Continue shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="track-page">
      <div className="track-page__hero">
        <h1>Track Your Order</h1>
        <p>Track any order from your account and watch status changes update automatically.</p>

        <div className="track-page__search">
          <input
            type="text"
            placeholder="Enter order number or order ID"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && handleSearch()}
          />
          <button className="track-page__search-btn" onClick={handleSearch} disabled={loading}>
            <IoSearchOutline />
            <span>{loading ? "Searching..." : "Track"}</span>
          </button>
        </div>

        {error ? <p className="track-page__error">{error}</p> : null}
      </div>

      {order ? (
        <div className="track-page__results">
          <h2>Live tracking</h2>

          <div className="track-order">
            <div className="track-order__header">
              <div>
                <h3>Order #{formatOrderReference(order)}</h3>
                <p>Placed on {formatOrderDate(order.createdAt)}</p>
              </div>
              <div className="track-order__status">
                <span className={`track-order__badge track-order__badge--${order.status}`}>
                  {order.status}
                </span>
                {lastUpdatedAt ? (
                  <small className="track-order__updated">
                    <IoRefreshOutline />
                    Updated {formatOrderDate(lastUpdatedAt)}
                  </small>
                ) : null}
              </div>
            </div>

            <p className="track-order__summary-copy">{getStatusCopy(order.status)}</p>

            {order.status === "cancelled" ? (
              <div className="track-order__cancelled">
                This order is cancelled, so there are no further delivery updates.
              </div>
            ) : (
              <div className="track-order__timeline">
                {statusSteps.map((step, index) => {
                  const isActive = index <= activeStepIndex;
                  const isCurrent = index === activeStepIndex;

                  return (
                    <div
                      key={step.key}
                      className={`track-order__step ${isActive ? "is-active" : ""} ${
                        isCurrent ? "is-current" : ""
                      }`}
                    >
                      <div className="track-order__step-icon">
                        <step.icon />
                      </div>
                      <span className="track-order__step-label">{step.label}</span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="track-order__details">
              <div className="track-order__info">
                <h4>Delivery Address</h4>
                <p>
                  <IoLocationOutline />
                  <span>
                    {order.shippingAddress?.fullName}
                    <br />
                    {order.shippingAddress?.addressLine}
                    <br />
                    {order.shippingAddress?.commune}, {order.shippingAddress?.wilaya}
                    {order.shippingAddress?.postalCode ? ` ${order.shippingAddress.postalCode}` : ""}
                  </span>
                </p>
              </div>
              <div className="track-order__info">
                <h4>Order Summary</h4>
                <p>
                  <strong>Total: {(order.total || 0).toLocaleString()} DA</strong>
                  <br />
                  Items: {totalItems}
                  <br />
                  Payment: {order.paymentMethod === "cod" ? "Cash on Delivery" : order.paymentMethod}
                </p>
              </div>
            </div>

            <div className="track-order__items">
              <h4>Items in this order</h4>
              <ul>
                {(order.items || []).map((item) => (
                  <li key={item.id}>
                    <div>
                      <strong>{item.title}</strong>
                      <span>
                        {item.size ? `Size ${item.size}` : null}
                        {item.size && item.color ? " • " : null}
                        {item.color ? `Color ${item.color}` : null}
                      </span>
                    </div>
                    <span>
                      x{item.quantity} • {(item.price * item.quantity).toLocaleString()} DA
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {order.status !== "delivered" && order.status !== "cancelled" ? (
              <button className="track-order__cta" onClick={() => navigate("/contact")}>
                Have an issue? Contact Us
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="track-page__help">
        <h3>Need Help?</h3>
        <p>Contact our support team for order-related inquiries</p>
        <button onClick={() => navigate("/contact")}>Contact Support</button>
      </div>
    </div>
  );
}

export default OrderTracking;
