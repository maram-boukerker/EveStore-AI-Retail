import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { IoAddOutline, IoCloseOutline, IoGiftOutline, IoRemoveOutline } from "react-icons/io5";
import { getShippingConfig, validatePromoCodeApi } from "../api/productsService";
import useAuth from "../hooks/useAuth";
import useCart from "../hooks/useCart";
import { calculatePromotionDiscount } from "../utils/promotions";
import {
  DEFAULT_SHIPPING_CONFIG,
  calculateShippingFee,
  getFreeShippingRemaining,
} from "../utils/shipping";

function Cart() {
  const { currentUser } = useAuth();
  const {
    cartItems,
    removeFromCart,
    updateCartQuantity,
    updateCartItemOptions,
    subtotal,
    totalItems,
    appliedPromo,
    setCartPromo,
    clearAppliedPromo,
  } = useCart();

  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [promoMessage, setPromoMessage] = useState("");
  const [shippingConfig, setShippingConfig] = useState(DEFAULT_SHIPPING_CONFIG);
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);
  const [updatingLineId, setUpdatingLineId] = useState("");
  const [itemFeedback, setItemFeedback] = useState({});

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
    setPromoCodeInput(appliedPromo?.promoCode || "");
  }, [appliedPromo?.promoCode]);

  const preferredAddress = useMemo(() => {
    const addresses = Array.isArray(currentUser?.addresses) ? currentUser.addresses : [];
    return addresses.find((address) => address.isDefault) || addresses[0] || null;
  }, [currentUser]);

  const selectedWilaya = preferredAddress?.wilaya || null;
  const hasKnownDeliveryWilaya = Boolean(selectedWilaya);

  const deliveryFee = useMemo(
    () =>
      hasKnownDeliveryWilaya
        ? calculateShippingFee(subtotal, "standard", shippingConfig, selectedWilaya)
        : null,
    [hasKnownDeliveryWilaya, selectedWilaya, shippingConfig, subtotal]
  );

  const discountAmount = useMemo(() => {
    return calculatePromotionDiscount(subtotal, appliedPromo);
  }, [appliedPromo, subtotal]);

  const totalBeforeDelivery = Math.max(0, subtotal - discountAmount);
  const total = Math.max(0, totalBeforeDelivery + (deliveryFee || 0));
  const freeShippingRemaining = getFreeShippingRemaining(subtotal, shippingConfig, selectedWilaya);

  const revalidatePromo = async (promoCode, { showSuccessMessage = true } = {}) => {
    const normalizedCode = String(promoCode || "").trim().toUpperCase();
    if (!normalizedCode) {
      clearAppliedPromo();
      setPromoMessage("Enter a promo code first.");
      return;
    }

    setIsApplyingPromo(true);

    try {
      const response = await validatePromoCodeApi({
        promoCode: normalizedCode,
        subtotal,
        items: cartItems.map((item) => ({
          productId: item.productId || item.id,
          variantId: item.variantId || null,
          quantity: item.quantity,
          size: item.selectedSize,
          color: item.selectedColor,
        })),
      });

      if (!response.valid) {
        clearAppliedPromo();
        setPromoMessage(response.message || "Invalid promo code.");
        return;
      }

      setCartPromo({
        ...response,
        minOrderAmount: response.minOrderAmount ?? appliedPromo?.minOrderAmount ?? null,
        autoApplied:
          appliedPromo?.autoApplied && appliedPromo?.source === "segment"
            ? true
            : response.autoApplied,
        keepWhenCartEmpty:
          appliedPromo?.autoApplied && appliedPromo?.source === "segment"
            ? true
            : response.keepWhenCartEmpty,
        source:
          appliedPromo?.autoApplied && appliedPromo?.source === "segment"
            ? "segment"
            : response.source,
        segmentName:
          appliedPromo?.autoApplied && appliedPromo?.source === "segment"
            ? appliedPromo.segmentName || ""
            : response.segmentName || "",
      });
      setPromoMessage(showSuccessMessage ? response.message || "Promo applied." : "");
    } catch (error) {
      clearAppliedPromo();
      setPromoMessage(error?.response?.data?.error || "Unable to validate promo code.");
    } finally {
      setIsApplyingPromo(false);
    }
  };

  useEffect(() => {
    if (!appliedPromo?.promoCode || cartItems.length === 0) {
      return;
    }

    revalidatePromo(appliedPromo.promoCode, { showSuccessMessage: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appliedPromo?.promoCode, subtotal, cartItems]);

  const handleApplyPromo = async (event) => {
    event.preventDefault();
    await revalidatePromo(promoCodeInput, { showSuccessMessage: true });
  };

  const handleVariantChange = async (item, changes) => {
    const targetId = item.lineId || item.id;
    setUpdatingLineId(targetId);
    setItemFeedback((previous) => ({
      ...previous,
      [targetId]: "",
    }));

    try {
      await updateCartItemOptions(targetId, changes);
    } catch (error) {
      setItemFeedback((previous) => ({
        ...previous,
        [targetId]:
          error?.response?.data?.error ||
          error?.message ||
          "Unable to update this selection right now.",
      }));
    } finally {
      setUpdatingLineId("");
    }
  };

  return (
    <section className="cart-page page page--footer-tease">
      <div className="cart-page__header">
        <h1 className="cart-page__title">Your Cart</h1>
        <p className="cart-page__subtitle">Curate your order before checkout.</p>
      </div>

      {cartItems.length === 0 ? (
        <div className="empty-state empty-state--soft">
          <p className="empty-state__text">Your cart is empty for now.</p>
          <Link to="/shop" className="empty-state__link">
            Continue shopping
          </Link>
        </div>
      ) : (
        <div className="cart-page__layout cart-page__layout--elevated">
          <div className="cart-page__list">
            {cartItems.map((item) => {
              const colorChoices = Array.from(
                new Set([item.selectedColor, ...(Array.isArray(item.colors) ? item.colors : [])].filter(Boolean))
              );
              const sizeChoices = Array.from(
                new Set(
                  Array.isArray(item.sizes) && item.sizes.length
                    ? item.sizes.filter(Boolean)
                    : [item.selectedSize].filter(Boolean)
                )
              );
              const targetId = item.lineId || item.id;
              const isUpdatingOptions = updatingLineId === targetId;
              const feedbackMessage = itemFeedback[targetId];

              return (
                <article key={item.lineId || item.id} className="cart-page__item cart-page__item--rich">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="cart-page__image"
                    loading="lazy"
                    decoding="async"
                    sizes="(max-width: 760px) 84px, 120px"
                    onError={(event) => {
                      event.currentTarget.src = "/images/gigi.jpg";
                    }}
                  />
                  <div className="cart-page__content">
                    <h3 className="cart-page__name">{item.title}</h3>
                    <p className="cart-page__meta">{item.price} DA each</p>

                    <div className="cart-page__options">
                      {sizeChoices.length > 1 ? (
                        <label className="cart-page__option">
                          <span>Size</span>
                          <select
                            value={item.selectedSize || ""}
                            disabled={isUpdatingOptions}
                            onChange={(event) =>
                              handleVariantChange(item, {
                                selectedSize: event.target.value,
                              })
                            }
                          >
                            {sizeChoices.map((size) => (
                              <option key={size} value={size}>
                                {size}
                              </option>
                            ))}
                          </select>
                        </label>
                      ) : item.selectedSize ? (
                        <p className="cart-page__meta">Size: {item.selectedSize}</p>
                      ) : null}

                      {colorChoices.length > 1 ? (
                        <label className="cart-page__option">
                          <span>Color</span>
                          <select
                            value={item.selectedColor || ""}
                            disabled={isUpdatingOptions}
                            onChange={(event) =>
                              handleVariantChange(item, {
                                selectedColor: event.target.value,
                              })
                            }
                          >
                            {colorChoices.map((color) => (
                              <option key={`${item.lineId}-${color}`} value={color}>
                                {color}
                              </option>
                            ))}
                          </select>
                        </label>
                      ) : item.selectedColor ? (
                        <p className="cart-page__meta">Color: {item.selectedColor}</p>
                      ) : null}
                    </div>
                    {feedbackMessage ? (
                      <p className="cart-page__meta cart-page__meta--error">{feedbackMessage}</p>
                    ) : null}
                    {isUpdatingOptions ? (
                      <p className="cart-page__meta">Updating selection...</p>
                    ) : null}

                    <div className="cart-page__qty-row">
                      <p className="cart-page__meta">Qty</p>
                      <div className="cart-page__qty">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.lineId || item.id, item.quantity - 1)}
                          aria-label="Decrease quantity"
                        >
                          <IoRemoveOutline />
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.lineId || item.id, item.quantity + 1)}
                          aria-label="Increase quantity"
                        >
                          <IoAddOutline />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="cart-page__right">
                    <p className="cart-page__line-total">{item.price * item.quantity} DA</p>
                    <button
                      type="button"
                      className="cart-page__remove"
                      onClick={() => removeFromCart(item.lineId || item.id)}
                      aria-label={`Remove ${item.title}`}
                    >
                      <IoCloseOutline />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <aside className="cart-page__summary cart-page__summary--premium">
            <div className="cart-page__sticker">
              <IoGiftOutline />
              <span>Eve Privilege</span>
            </div>

            <h2 className="cart-page__summary-title">Order Summary</h2>
            <p className="cart-page__summary-line">
              <span>Items ({totalItems})</span>
              <strong>{subtotal} DA</strong>
            </p>
            <p className="cart-page__summary-line">
              <span>Delivery fees</span>
              <strong>{deliveryFee == null ? "Calculated at checkout" : `${deliveryFee} DA`}</strong>
            </p>
            <p className="cart-page__shipping-hint">
              {!hasKnownDeliveryWilaya
                ? "Delivery fee will be confirmed at checkout once you choose a delivery address."
                : freeShippingRemaining === 0
                  ? `Free shipping unlocked for ${selectedWilaya}.`
                  : `Based on delivery to ${selectedWilaya}. Add ${freeShippingRemaining} DA more to unlock free shipping.`}
            </p>
            {appliedPromo ? (
              <p className="cart-page__summary-line cart-page__summary-line--discount">
                <span>Promo ({appliedPromo.promoCode})</span>
                <strong>-{discountAmount} DA</strong>
              </p>
            ) : null}

            <form className="cart-page__promo" onSubmit={handleApplyPromo}>
              <input
                type="text"
                value={promoCodeInput}
                onChange={(event) => setPromoCodeInput(event.target.value)}
                placeholder="Promo code"
              />
              <button type="submit" disabled={isApplyingPromo}>
                {isApplyingPromo ? "Applying..." : "Apply"}
              </button>
            </form>
            {promoMessage ? <p className="cart-page__promo-message">{promoMessage}</p> : null}

            <p className="cart-page__total">
              <span>{deliveryFee == null ? "Total before delivery" : "Total"}</span>
              <strong>{deliveryFee == null ? `${totalBeforeDelivery} DA +` : `${total} DA`}</strong>
            </p>
            <div className="cart-page__trust-list" aria-label="Checkout reassurance">
              <p>✓ 14-day returns on eligible items</p>
              <p>✓ Secure checkout and protected payments</p>
            </div>
            <Link to="/checkout" className="cart-page__checkout">
              Proceed to checkout
            </Link>
          </aside>
        </div>
      )}
    </section>
  );
}

export default Cart;
