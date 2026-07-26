import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IoCardOutline, IoCubeOutline } from "react-icons/io5";
import { getShippingConfig, initiateChargilyPayment } from "../api/productsService";
import ALGERIAN_WILAYAS from "../constants/algerianWilayas";
import useCart from "../hooks/useCart";
import useAuth from "../hooks/useAuth";
import { calculatePromotionDiscount } from "../utils/promotions";
import {
  DEFAULT_SHIPPING_CONFIG,
  calculateShippingFee,
  getFreeShippingRemaining,
} from "../utils/shipping";

const paymentMethods = [
  { id: "edahabia", title: "Dahabia Card Payment", subtitle: "Secure checkout powered by Chargily" },
  { id: "cod", title: "Cash On Delivery", subtitle: "Pay when your order arrives" },
];

function Checkout() {
  const navigate = useNavigate();
  const { currentUser, addAddress, placeOrder } = useAuth();
  const { cartItems, clearCart, subtotal, appliedPromo } = useCart();

  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    label: "Home",
    fullName: "",
    phone: "",
    wilaya: "",
    commune: "",
    addressLine: "",
    postalCode: "",
    country: "Algeria",
  });
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [statusMessage, setStatusMessage] = useState({ type: "", text: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [shippingConfig, setShippingConfig] = useState(DEFAULT_SHIPPING_CONFIG);

  useEffect(() => {
    const loadShippingConfig = async () => {
      try {
        const config = await getShippingConfig();
        setShippingConfig(config);
      } catch (error) {
        setShippingConfig(DEFAULT_SHIPPING_CONFIG);
      }
    };

    loadShippingConfig();
  }, []);

  useEffect(() => {
    if (!currentUser) {
      return;
    }
    const defaultAddress = (currentUser.addresses || []).find((address) => address.isDefault);
    const resolvedFullName = [currentUser.firstName, currentUser.lastName]
      .filter(Boolean)
      .join(" ")
      .trim();
    const hasSavedAddresses = Boolean(currentUser.addresses?.length);
    setUseNewAddress(!hasSavedAddresses);
    setSelectedAddressId(defaultAddress?.id ?? currentUser.addresses?.[0]?.id ?? null);
    setNewAddress((previous) => ({
      ...previous,
      fullName: resolvedFullName || previous.fullName || "",
      phone: currentUser.phone || "",
    }));
  }, [currentUser]);

  const selectedSavedAddress = (currentUser?.addresses || []).find(
    (address) => address.id === selectedAddressId
  );
  const selectedWilaya = useNewAddress
    ? newAddress.wilaya
    : selectedSavedAddress?.wilaya || "";

  const standardDelivery = useMemo(
    () => ({
      id: "standard",
      title: "Standard Delivery",
      fee: calculateShippingFee(subtotal, "standard", shippingConfig, selectedWilaya),
      eta: `${shippingConfig.estimatedDeliveryDays || 3} day${
        (shippingConfig.estimatedDeliveryDays || 3) === 1 ? "" : "s"
      }`,
      icon: IoCubeOutline,
    }),
    [selectedWilaya, shippingConfig, subtotal]
  );

  const deliveryFee = cartItems.length
    ? calculateShippingFee(subtotal, "standard", shippingConfig, selectedWilaya)
    : 0;
  const discountAmount = cartItems.length
    ? calculatePromotionDiscount(subtotal, appliedPromo)
    : 0;
  const freeShippingRemaining = getFreeShippingRemaining(subtotal, shippingConfig, selectedWilaya);
  const total = Math.max(0, subtotal - discountAmount + deliveryFee);
  const activePayment = paymentMethods.find((method) => method.id === paymentMethod) || paymentMethods[0];
  const StandardDeliveryIcon = standardDelivery.icon;

  if (cartItems.length === 0) {
    return (
      <section className="checkout-page page page--footer-tease">
        <h1 className="checkout-page__title">Checkout</h1>
        <div className="empty-state empty-state--soft">
          <p className="empty-state__text">Your cart is empty. Add products before checkout.</p>
          <Link to="/shop" className="empty-state__link">
            Back to shop
          </Link>
        </div>
      </section>
    );
  }

  if (!currentUser) {
    return (
      <section className="checkout-page page page--footer-tease">
        <h1 className="checkout-page__title">Checkout</h1>
        <div className="empty-state empty-state--soft">
          <p className="empty-state__text">
            Sign in to choose your saved addresses, place your order, and track refunds.
          </p>
          <div className="checkout-page__guest-actions">
            <button
              type="button"
              className="checkout-page__button"
              onClick={() => {
                window.dispatchEvent(new CustomEvent("eve:open-signin"));
              }}
            >
              Sign in
            </button>
            <button
              type="button"
              className="checkout-page__button checkout-page__button--ghost"
              onClick={() => navigate("/create-account")}
            >
              Create account
            </button>
            <Link to="/cart" className="checkout-page__button checkout-page__button--ghost">
              Return to cart
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const handlePlaceOrder = async (event) => {
    event.preventDefault();
    setStatusMessage({ type: "", text: "" });
    setFieldErrors({});

    try {
      let shippingAddress = (currentUser.addresses || []).find(
        (address) => address.id === selectedAddressId
      );
      const nextFieldErrors = {};
      const contactEmail = String(currentUser.email || "").trim();

      if (!contactEmail) {
        nextFieldErrors.email = "Email is required to place your order.";
      }

      if (useNewAddress) {
        if (!newAddress.fullName?.trim()) {
          nextFieldErrors.fullName = "Full name is required.";
        }
        if (!newAddress.phone?.trim()) {
          nextFieldErrors.phone = "Phone is required.";
        }
        if (!newAddress.wilaya?.trim()) {
          nextFieldErrors.wilaya = "Wilaya is required.";
        }
        if (!newAddress.commune?.trim()) {
          nextFieldErrors.commune = "Commune or city is required.";
        }
        if (!newAddress.addressLine?.trim()) {
          nextFieldErrors.addressLine = "Exact address is required.";
        }
      }

      if (Object.keys(nextFieldErrors).length > 0) {
        setFieldErrors(nextFieldErrors);
        throw new Error("Please complete the required delivery details.");
      }

      if (useNewAddress) {
        const savedAddress = await addAddress({
          label: newAddress.label,
          fullName: newAddress.fullName,
          phone: newAddress.phone,
          wilaya: newAddress.wilaya,
          commune: newAddress.commune,
          addressLine: newAddress.addressLine,
          postalCode: newAddress.postalCode,
        });
        shippingAddress = savedAddress;
      }

      if (!shippingAddress) {
        setFieldErrors({ shippingAddress: "Please select or add a delivery address." });
        throw new Error("Please select or add a delivery address.");
      }

      if (
        !shippingAddress.fullName?.trim() ||
        !shippingAddress.phone?.trim() ||
        !shippingAddress.wilaya?.trim() ||
        !shippingAddress.commune?.trim() ||
        !shippingAddress.addressLine?.trim()
      ) {
        setFieldErrors({
          shippingAddress:
            "The selected address is incomplete. Please add a full address before placing your order.",
        });
        throw new Error("The selected address is incomplete.");
      }

      const orderItems = cartItems.map((item) => ({
        productId: item.productId || item.id,
        variantId: item.variantId || null,
        quantity: item.quantity,
        size: item.selectedSize || item.size,
        color: item.selectedColor || item.color,
      }));

      const createdOrder = await placeOrder({
        items: orderItems,
        shippingAddress,
        contactEmail,
        paymentMethod,
        deliveryMethod: "standard",
        promoCode: appliedPromo?.promoCode || null,
      });

      if (paymentMethod === "edahabia") {
        setStatusMessage({
          type: "success",
          text: "Order created. Redirecting you to Chargily to complete your Dahabia payment...",
        });

        const paymentSession = await initiateChargilyPayment({
          orderId: createdOrder.id,
          amount: createdOrder.total,
          customerEmail: contactEmail,
        });

        await clearCart();
        window.location.assign(paymentSession.redirectUrl);
        return;
      }

      await clearCart();
      setStatusMessage({
        type: "success",
        text: `Order ${createdOrder.orderNumber || createdOrder.id} placed successfully.`,
      });

      window.setTimeout(() => {
        navigate("/order-confirmation", {
          state: {
            orderId: createdOrder.id,
            orderNumber: createdOrder.orderNumber || null,
          },
        });
      }, 900);
    } catch (error) {
      const errorText =
        error?.response?.data?.error ||
        error?.message ||
        "Unable to place order.";
      setStatusMessage({
        type: "error",
        text: errorText,
      });
    }
  };

  return (
    <section className="checkout-page page page--footer-tease">
      <header className="checkout-page__head">
        <div>
          <h1 className="checkout-page__title">Checkout</h1>
          <p className="checkout-page__subtitle">Finalize your Eve order with secure payment.</p>
          <p className="checkout-page__trust-inline">
            Free shipping on qualifying orders • 14-day returns • Secure payment
          </p>
          <ol className="checkout-page__progress" aria-label="Checkout progress">
            <li className="is-active">Contact</li>
            <li className="is-active">Shipping</li>
            <li className="is-active">Delivery</li>
            <li className="is-active">Payment</li>
            <li className="is-active">Review</li>
          </ol>
        </div>
      </header>

      <form className="checkout-page__layout" onSubmit={handlePlaceOrder}>
        <div className="checkout-page__main">
          <section className="checkout-page__card">
            <h2>Contact</h2>
            <div className="checkout-page__row">
              <label className="checkout-page__field">
                <span>Email</span>
                <input
                  type="email"
                  value={currentUser.email || ""}
                  readOnly
                  aria-invalid={Boolean(fieldErrors.email)}
                />
                {fieldErrors.email ? (
                  <small className="checkout-page__field-error">{fieldErrors.email}</small>
                ) : null}
              </label>
              <label className="checkout-page__field">
                <span>Phone</span>
                <input
                  type="tel"
                  value={newAddress.phone}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  onChange={(event) => setNewAddress({ ...newAddress, phone: event.target.value })}
                />
                {fieldErrors.phone ? (
                  <small className="checkout-page__field-error">{fieldErrors.phone}</small>
                ) : null}
              </label>
            </div>
            <p className="checkout-page__helper">
              We will use these details for order confirmation and delivery updates.
            </p>
          </section>

          <section className="checkout-page__card">
            <h2>Shipping Address</h2>
            <div className="checkout-page__address-list">
              {(currentUser.addresses || []).map((address) => (
                <label key={address.id} className="checkout-page__choice">
                  <input
                    type="radio"
                    name="address"
                    checked={!useNewAddress && selectedAddressId === address.id}
                    onChange={() => {
                      setUseNewAddress(false);
                      setSelectedAddressId(address.id);
                    }}
                  />
                  <div>
                    <p>{address.label}</p>
                    <small>
                      {address.addressLine}, {address.commune}
                    </small>
                  </div>
                </label>
              ))}
            </div>
            {fieldErrors.shippingAddress ? (
              <p className="checkout-page__field-error">{fieldErrors.shippingAddress}</p>
            ) : null}

            <button
              type="button"
              className="checkout-page__switch-address"
              onClick={() => setUseNewAddress((previous) => !previous)}
            >
              {useNewAddress ? "Use saved address" : "Enter new address"}
            </button>

            {useNewAddress ? (
              <div className="checkout-page__new-address">
                <div className="checkout-page__row">
                  <label className="checkout-page__field">
                    <span>Label</span>
                    <input
                      type="text"
                      value={newAddress.label}
                      onChange={(event) => setNewAddress({ ...newAddress, label: event.target.value })}
                    />
                  </label>
                  <label className="checkout-page__field">
                    <span>Full name</span>
                    <input
                      type="text"
                      value={newAddress.fullName}
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      onChange={(event) => setNewAddress({ ...newAddress, fullName: event.target.value })}
                    />
                    {fieldErrors.fullName ? (
                      <small className="checkout-page__field-error">{fieldErrors.fullName}</small>
                    ) : null}
                  </label>
                </div>
                <label className="checkout-page__field">
                  <span>Exact address</span>
                  <input
                    type="text"
                    value={newAddress.addressLine}
                    aria-invalid={Boolean(fieldErrors.addressLine)}
                    onChange={(event) => setNewAddress({ ...newAddress, addressLine: event.target.value })}
                  />
                  {fieldErrors.addressLine ? (
                    <small className="checkout-page__field-error">{fieldErrors.addressLine}</small>
                  ) : null}
                </label>
                <div className="checkout-page__row">
                  <label className="checkout-page__field">
                    <span>Wilaya</span>
                    <select
                      value={newAddress.wilaya}
                      aria-invalid={Boolean(fieldErrors.wilaya)}
                      onChange={(event) => setNewAddress({ ...newAddress, wilaya: event.target.value })}
                    >
                      <option value="">Select a wilaya</option>
                      {ALGERIAN_WILAYAS.map((wilaya) => (
                        <option key={wilaya} value={wilaya}>
                          {wilaya}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.wilaya ? (
                      <small className="checkout-page__field-error">{fieldErrors.wilaya}</small>
                    ) : null}
                  </label>
                  <label className="checkout-page__field">
                    <span>Commune / City</span>
                    <input
                      type="text"
                      value={newAddress.commune}
                      aria-invalid={Boolean(fieldErrors.commune)}
                      onChange={(event) => setNewAddress({ ...newAddress, commune: event.target.value })}
                    />
                    {fieldErrors.commune ? (
                      <small className="checkout-page__field-error">{fieldErrors.commune}</small>
                    ) : null}
                  </label>
                </div>
                <div className="checkout-page__row">
                  <label className="checkout-page__field">
                    <span>Postal code</span>
                    <input
                      type="text"
                      value={newAddress.postalCode}
                      onChange={(event) => setNewAddress({ ...newAddress, postalCode: event.target.value })}
                    />
                  </label>
                </div>
              </div>
            ) : null}
          </section>

          <section className="checkout-page__card">
            <h2>Delivery Method</h2>
            <div className="checkout-page__method-list">
              <div className="checkout-page__choice checkout-page__choice--method">
                <div>
                  <p>
                    <StandardDeliveryIcon /> <span>{standardDelivery.title}</span>
                  </p>
                  <small>
                    {standardDelivery.eta} • {deliveryFee} DA
                  </small>
                </div>
              </div>
            </div>
          </section>

          <section className="checkout-page__card">
            <h2>Secure Payment</h2>
            <div className="checkout-page__method-list">
              {paymentMethods.map((method) => (
                <label key={method.id} className="checkout-page__choice checkout-page__choice--method">
                  <input
                    type="radio"
                    name="payment-method"
                    checked={paymentMethod === method.id}
                    onChange={() => setPaymentMethod(method.id)}
                  />
                  <div>
                    <p>
                      <IoCardOutline /> <span>{method.title}</span>
                    </p>
                    <small>{method.subtitle}</small>
                  </div>
                </label>
              ))}
            </div>
          </section>
        </div>

        <div className="checkout-page__summary-column">
          <aside className="checkout-page__summary">
            <h2>Final Summary</h2>
            <div className="checkout-page__summary-items">
              {cartItems.map((item) => (
                <p key={item.lineId || item.id}>
                  <span>
                    {item.title} x{item.quantity}
                  </span>
                  <strong>{item.price * item.quantity} DA</strong>
                </p>
              ))}
            </div>
            <p className="checkout-page__summary-line">
              <span>Subtotal</span>
              <strong>{subtotal} DA</strong>
            </p>
            {appliedPromo ? (
              <p className="checkout-page__summary-line checkout-page__summary-line--discount">
                <span>Promo ({appliedPromo.promoCode})</span>
                <strong>-{discountAmount} DA</strong>
              </p>
            ) : null}
            <p className="checkout-page__summary-line">
              <span>Standard delivery</span>
              <strong>{deliveryFee} DA</strong>
            </p>
            <p className="checkout-page__summary-note">
              {freeShippingRemaining === 0
                ? "Free standard shipping unlocked on this order."
                : `Add ${freeShippingRemaining} DA more to unlock free standard shipping${
                    selectedWilaya ? ` for ${selectedWilaya}` : ""
                  }.`}
            </p>
            <p className="checkout-page__summary-total">
              <span>Total</span>
              <strong>{total} DA</strong>
            </p>
            <div className="checkout-page__trust-list" aria-label="Payment and return reassurance">
              <p>✓ {activePayment.subtitle}</p>
              {paymentMethod === "edahabia" ? <p>✓ You will be redirected to Chargily after review</p> : null}
              <p>✓ 14-day returns available after delivery</p>
            </div>

            {statusMessage.text ? (
              <p
                className={`checkout-page__status checkout-page__status--${statusMessage.type}`}
                role="status"
                aria-live="polite"
              >
                {statusMessage.text}
              </p>
            ) : null}

            <button type="submit" className="checkout-page__button checkout-page__button--primary">
              Confirm Order
            </button>
            <Link to="/cart" className="checkout-page__button checkout-page__button--ghost">
              Back to cart
            </Link>
          </aside>

        </div>
      </form>
    </section>
  );
}

export default Checkout;
