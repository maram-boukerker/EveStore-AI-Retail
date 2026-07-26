import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { IoCheckmarkCircle } from "react-icons/io5";
import { downloadOrderInvoice, getOrderById, syncChargilyPayment } from "../api/productsService";

function OrderConfirmation() {
  const location = useLocation();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [invoiceError, setInvoiceError] = useState("");

  const queryParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const orderId = location.state?.orderId || queryParams.get("orderId");
  const orderNumber = location.state?.orderNumber;
  const paymentResult = queryParams.get("payment");

  const handleDownloadInvoice = async () => {
    if (!order?.id) {
      return;
    }

    try {
      setInvoiceError("");
      const invoiceBlob = await downloadOrderInvoice(order.id);
      const blobUrl = window.URL.createObjectURL(invoiceBlob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `invoice-${order.orderNumber || order.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      setInvoiceError(
        error?.response?.data?.error ||
          "Invoice is not ready yet. Please try again in a moment."
      );
    }
  };

  useEffect(() => {
    if (!orderId) {
      navigate("/");
      return;
    }

    let isCancelled = false;
    let pollTimer = null;

    const fetchOrder = async () => {
      try {
        const foundOrder = await getOrderById(orderId);
        if (!isCancelled) {
          setOrder(foundOrder);
        }
        return foundOrder;
      } catch (error) {
        console.error("Failed to fetch order:", error);
        return null;
      }
    };

    const run = async () => {
      const initialOrder = await fetchOrder();
      if (isCancelled) {
        return;
      }

      setIsLoading(false);

      const shouldSyncWithChargily =
        paymentResult === "success" &&
        initialOrder?.paymentMethod === "edahabia" &&
        !["validated", "paid"].includes(String(initialOrder?.paymentStatus || "").toLowerCase());

      if (!shouldSyncWithChargily) {
        return;
      }

      try {
        const syncResult = await syncChargilyPayment(orderId);
        if (!isCancelled && syncResult?.order) {
          setOrder(syncResult.order);
        }
      } catch (syncError) {
        console.error("Failed to sync Chargily payment:", syncError);
      }

      pollTimer = window.setInterval(async () => {
        const latestOrder = await fetchOrder();
        if (
          latestOrder &&
          ["validated", "paid"].includes(String(latestOrder.paymentStatus || "").toLowerCase())
        ) {
          window.clearInterval(pollTimer);
        }
      }, 5000);
    };

    run();

    return () => {
      isCancelled = true;
      if (pollTimer) {
        window.clearInterval(pollTimer);
      }
    };
  }, [orderId, navigate, paymentResult]);

  if (isLoading) {
    return (
      <section className="page page--centered">
        <p>Loading order details...</p>
      </section>
    );
  }

  return (
    <section className="page page--footer-tease">
      <div className="order-confirmation">
        <div className="order-confirmation__icon">
          <IoCheckmarkCircle />
        </div>
        
        <h1 className="order-confirmation__title">Thank You!</h1>
        <p className="order-confirmation__subtitle">
          {paymentResult === "failed"
            ? "Your order was created, but the payment was not completed."
            : "Your order has been placed successfully."}
        </p>

        {orderId && (
          <p className="order-confirmation__order-id">
            Order Number: <strong>{order?.orderNumber || orderNumber || orderId}</strong>
          </p>
        )}

        {order && (
          <div className="order-confirmation__details">
            <div className="order-confirmation__row">
              <span>Total Amount</span>
              <strong>{order.total?.toLocaleString()} DA</strong>
            </div>
            <div className="order-confirmation__row">
              <span>Payment Method</span>
              <span>{order.paymentMethod === "edahabia" ? "Dahabia via Chargily" : "Cash on Delivery"}</span>
            </div>
            <div className="order-confirmation__row">
              <span>Order Status</span>
              <span className="order-confirmation__status">{order.status || "Processing"}</span>
            </div>
            {order.paymentMethod === "edahabia" ? (
              <div className="order-confirmation__row">
                <span>Payment Status</span>
                <span className="order-confirmation__status">{order.paymentStatus || "pending"}</span>
              </div>
            ) : null}
          </div>
        )}

        <p className="order-confirmation__message">
          {paymentResult === "success" && order?.paymentStatus !== "validated"
            ? "We are waiting for Chargily to confirm your payment. Refresh this page in a moment if the status is still pending."
            : order?.paymentMethod === "cod" && order?.status === "pending"
              ? "Your order is waiting for confirmation from our team. We'll notify you when it is confirmed."
              : "Your confirmation is ready here, and you can track your order anytime from your account."}
        </p>

        {order && (order.invoiceUrl || order.paymentMethod === "cod" || order.paymentStatus === "validated") ? (
          <div className="order-confirmation__actions">
            <button type="button" className="order-confirmation__button" onClick={handleDownloadInvoice}>
              Download invoice
            </button>
          </div>
        ) : null}

        {invoiceError ? <p className="order-confirmation__message">{invoiceError}</p> : null}

        <div className="order-confirmation__actions">
          <Link to="/account" className="order-confirmation__button">
            View My Orders
          </Link>
          <Link to="/shop" className="order-confirmation__button order-confirmation__button--secondary">
            Continue Shopping
          </Link>
        </div>
      </div>
    </section>
  );
}

export default OrderConfirmation;
