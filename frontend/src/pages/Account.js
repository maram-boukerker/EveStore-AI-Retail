import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  IoCameraOutline,
  IoCheckmarkCircle,
  IoHeart,
  IoLocationOutline,
  IoLogOutOutline,
  IoPencilOutline,
  IoTrashOutline,
} from "react-icons/io5";
import useAuth from "../hooks/useAuth";
import useCart from "../hooks/useCart";
import {
  downloadOrderInvoice,
  getNotificationPreferences,
  getOrders,
  getReturns,
  updateNotificationPreferences,
} from "../api/productsService";
import ALGERIAN_WILAYAS from "../constants/algerianWilayas";

const preferenceOptions = {
  colors: ["Burgundy", "Black", "Cream", "Beige", "Brown", "Red", "White"],
  styles: ["Classic", "Feminine", "Minimal", "Old-Money", "Corporate", "Evening"],
  occasions: ["Work", "Casual", "Soiree", "Wedding", "Travel", "Eid"],
};

const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024;

const normalizeWilaya = (value) => {
  const trimmedValue = String(value || "").trim();

  if (!trimmedValue) {
    return "";
  }

  const exactMatch = ALGERIAN_WILAYAS.find(
    (wilaya) => wilaya.toLowerCase() === trimmedValue.toLowerCase()
  );

  return exactMatch || trimmedValue;
};

const createInitialAddressForm = (currentUser) => ({
  label: "Home",
  fullName: currentUser?.name || "",
  phone: currentUser?.phone || "",
  wilaya: "",
  commune: "",
  addressLine: "",
  postalCode: "",
  country: "Algeria",
});

const formatOrderDate = (dateString) => {
  const parsedDate = new Date(dateString);
  if (Number.isNaN(parsedDate.getTime())) {
    return dateString;
  }

  return parsedDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const formatOrderReference = (order) => {
  if (order?.orderNumber) {
    return order.orderNumber;
  }

  const fallbackId = String(order?.id || "").replace(/-/g, "").slice(-6).toUpperCase();
  return fallbackId ? `#${fallbackId}` : "#EVE";
};

const summarizeOrderItems = (items = []) => {
  const names = items
    .map((item) => {
      const productName = item?.product?.name || item?.productName || item?.name;
      if (typeof productName === "string") {
        return productName;
      }

      if (productName && typeof productName === "object") {
        return productName.en || productName.fr || productName.ar || "";
      }

      return "";
    })
    .filter(Boolean);

  if (!names.length) {
    return "Product details unavailable";
  }

  if (names.length <= 2) {
    return names.join(" • ");
  }

  return `${names.slice(0, 2).join(" • ")} +${names.length - 2} more`;
};

function Account() {
  const navigate = useNavigate();
  const {
    currentUser,
    updatePersonalInfo,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    saveMeasurements,
    saveStylePreferences,
    requestReturn,
    updateAvatar,
    signOut,
  } = useAuth();
  const { wishlistItems, removeFromWishlist } = useCart();

  const [notificationPrefs, setNotificationPrefs] = useState({
    emailTransactional: true,
    emailMarketing: true,
    emailAccount: true,
  });
  const [notificationPrefsLoaded, setNotificationPrefsLoaded] = useState(false);

  const [profileForm, setProfileForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  });
  const [measurementsForm, setMeasurementsForm] = useState({
    height: "",
    bust: "",
    waist: "",
    hips: "",
  });
  const [preferencesForm, setPreferencesForm] = useState({
    colors: [],
    styles: [],
    occasions: [],
  });
  const [addressForm, setAddressForm] = useState(createInitialAddressForm(null));
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [returnOrderId, setReturnOrderId] = useState("");
  const [returnReason, setReturnReason] = useState("Wrong size");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [orders, setOrders] = useState([]);
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleInvoiceDownload = async (order) => {
    try {
      const invoiceBlob = await downloadOrderInvoice(order.id);
      const blobUrl = window.URL.createObjectURL(invoiceBlob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `invoice-${order.orderNumber || order.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
      setMessage({ type: "success", text: `Invoice downloaded for ${formatOrderReference(order)}.` });
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error?.response?.data?.error ||
          (error instanceof Error ? error.message : "Could not download invoice."),
      });
    }
  };

  useEffect(() => {
    if (!currentUser) {
      return;
    }

    const fetchOrders = async () => {
      setLoading(true);
      try {
        const [ordersData, returnsData] = await Promise.all([
          getOrders(),
          getReturns(),
        ]);
        setOrders(Array.isArray(ordersData) ? ordersData : []);
        setReturns(Array.isArray(returnsData) ? returnsData : []);
      } catch (error) {
        console.error("Failed to load data:", error);
        setOrders([]);
        setReturns([]);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();

    setProfileForm({
      firstName: currentUser.firstName || "",
      lastName: currentUser.lastName || "",
      email: currentUser.email || "",
      phone: currentUser.phone || "",
    });
    setMeasurementsForm({
      height: currentUser.measurements?.height || "",
      bust: currentUser.measurements?.bust || "",
      waist: currentUser.measurements?.waist || "",
      hips: currentUser.measurements?.hips || "",
    });
    setPreferencesForm({
      colors: Array.isArray(currentUser.stylePreferences?.colors)
        ? currentUser.stylePreferences.colors
        : [],
      styles: Array.isArray(currentUser.stylePreferences?.styles)
        ? currentUser.stylePreferences.styles
        : [],
      occasions: Array.isArray(currentUser.stylePreferences?.occasions)
        ? currentUser.stylePreferences.occasions
        : [],
    });
    setAddressForm(createInitialAddressForm(currentUser));
    setEditingAddressId(null);
    setReturnOrderId("");
    setReturnReason("Wrong size");
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) {
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const prefs = await getNotificationPreferences();
        if (!cancelled && prefs) {
          setNotificationPrefs({
            emailTransactional: Boolean(prefs.emailTransactional),
            emailMarketing: Boolean(prefs.emailMarketing),
            emailAccount: Boolean(prefs.emailAccount),
          });
        }
      } catch (error) {
        console.error("Failed to load notification preferences:", error);
      } finally {
        if (!cancelled) {
          setNotificationPrefsLoaded(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentUser]);

  const handleNotificationPrefToggle = async (field) => {
    const nextValue = !notificationPrefs[field];
    setNotificationPrefs((prev) => ({ ...prev, [field]: nextValue }));
    try {
      await updateNotificationPreferences({ [field]: nextValue });
      setMessage({ type: "success", text: "Notification preferences saved." });
    } catch (error) {
      setNotificationPrefs((prev) => ({ ...prev, [field]: !nextValue }));
      setMessage({
        type: "error",
        text: error?.response?.data?.error || "Could not update notification preferences.",
      });
    }
  };

  const orderCount = orders.length;
  const deliveredOrders = useMemo(
    () => orders.filter((order) => order.status === "delivered"),
    [orders]
  );
  const activeReturnOrderIds = useMemo(
    () =>
      new Set(
        (returns || [])
          .filter((request) => String(request?.status || "").toLowerCase() !== "cancelled")
          .map((request) => request.orderId)
          .filter(Boolean)
      ),
    [returns]
  );
  const eligibleDeliveredOrders = useMemo(
    () => deliveredOrders.filter((order) => !activeReturnOrderIds.has(order.id)),
    [deliveredOrders, activeReturnOrderIds]
  );

  if (!currentUser) {
    return (
      <section className="account-page page">
        <div className="empty-state empty-state--soft">
          <p className="empty-state__text">
            You are not signed in yet. Create your account or sign in to manage your profile.
          </p>
          <div className="account-page__guest-actions">
            <button
              type="button"
              className="account-page__button account-page__button--primary"
              onClick={() => navigate("/create-account")}
            >
              Create account
            </button>
            <Link to="/shop" className="account-page__button account-page__button--ghost">
              Continue shopping
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setMessage({ type: "", text: "" });

    try {
      await updatePersonalInfo(profileForm);
      setMessage({ type: "success", text: "Profile updated successfully." });
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "Could not update profile.",
      });
    }
  };

  const handleMeasurementsSubmit = async (event) => {
    event.preventDefault();
    setMessage({ type: "", text: "" });

    try {
      await saveMeasurements(measurementsForm);
      setMessage({ type: "success", text: "Measurements saved for AR fitting." });
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "Could not save measurements.",
      });
    }
  };

  const handlePreferencesSubmit = async (event) => {
    event.preventDefault();
    setMessage({ type: "", text: "" });

    try {
      await saveStylePreferences(preferencesForm);
      setMessage({ type: "success", text: "Style preferences updated." });
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "Could not update preferences.",
      });
    }
  };

  const handleAddressSubmit = async (event) => {
    event.preventDefault();
    setMessage({ type: "", text: "" });

    try {
      if (
        !addressForm.fullName?.trim() ||
        !addressForm.phone?.trim() ||
        !addressForm.wilaya?.trim() ||
        !addressForm.addressLine?.trim() ||
        !addressForm.commune?.trim()
      ) {
        throw new Error("Full name, phone, wilaya, address, and commune are required.");
      }

      if (editingAddressId !== null) {
        await updateAddress(editingAddressId, {
          ...addressForm,
          wilaya: normalizeWilaya(addressForm.wilaya),
        });
        setMessage({ type: "success", text: "Address updated." });
      } else {
        await addAddress({
          ...addressForm,
          wilaya: normalizeWilaya(addressForm.wilaya),
        });
        setMessage({ type: "success", text: "Address added." });
      }

      setAddressForm(createInitialAddressForm(currentUser));
      setEditingAddressId(null);
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "Could not save address.",
      });
    }
  };

  const togglePreference = (group, value) => {
    setPreferencesForm((previousForm) => {
      const groupValues = previousForm[group];
      const exists = groupValues.includes(value);

      return {
        ...previousForm,
        [group]: exists ? groupValues.filter((item) => item !== value) : [...groupValues, value],
      };
    });
  };

  const onEditAddress = (address) => {
    setEditingAddressId(address.id);
    setAddressForm({
      label: address.label || "",
      fullName: address.fullName || "",
      phone: address.phone || "",
      wilaya: normalizeWilaya(address.wilaya),
      commune: address.commune || "",
      addressLine: address.addressLine || "",
      postalCode: address.postalCode || "",
      country: address.country || "",
    });
  };

  const handleAvatarUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setMessage({ type: "error", text: "Please upload an image file." });
      return;
    }

    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      setMessage({ type: "error", text: "Profile image must be 5MB or smaller." });
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const nextAvatar = typeof reader.result === "string" ? reader.result : "";
        await updateAvatar(nextAvatar);
        setMessage({ type: "success", text: "Profile picture updated." });
      } catch (error) {
        setMessage({
          type: "error",
          text: error instanceof Error ? error.message : "Could not update profile picture.",
        });
      }
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleReturnRequest = async (event) => {
    event.preventDefault();
    setMessage({ type: "", text: "" });

    try {
      if (!returnOrderId) {
        throw new Error("Please choose an order for return.");
      }
      if (activeReturnOrderIds.has(returnOrderId)) {
        throw new Error("A return request already exists for this order.");
      }

      const request = await requestReturn({
        orderId: returnOrderId,
        reason: returnReason,
      });

      setReturns((prev) => [...prev, request]);
      setMessage({
        type: "success",
        text: `Return requested successfully. Pre-paid label: ${request.labelId}`,
      });
      setReturnOrderId("");
      setReturnReason("Wrong size");
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error?.response?.data?.error ||
          (error instanceof Error ? error.message : "Could not submit return request."),
      });
    }
  };

  return (
    <section className="account-page page">
      <header className="account-page__header">
        <div className="account-page__identity">
          <div className="account-page__avatar-wrap">
            <img
              src={currentUser.avatar || "/images/user.jpg"}
              alt={currentUser.name}
              className="account-page__avatar"
              onError={(event) => {
                event.currentTarget.src = "/images/user.jpg";
              }}
            />
            <label className="account-page__avatar-edit">
              <IoCameraOutline />
              <span>Edit</span>
              <input type="file" accept="image/*" onChange={handleAvatarUpload} />
            </label>
          </div>

          <div>
            <p className="account-page__eyebrow">User Account Management</p>
            <h1 className="account-page__title">Welcome, {currentUser.name}</h1>
            <div className="account-page__meta">
              <span className={`account-page__badge ${currentUser.isVerified ? "is-verified" : "is-pending"}`}>
                {currentUser.isVerified ? <IoCheckmarkCircle /> : null}
                {currentUser.isVerified ? "Verified account" : "Email verification pending"}
              </span>
              <span>{orderCount} orders</span>
              <span>{wishlistItems.length} wishlist items</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="account-page__button account-page__button--ghost"
          onClick={() => {
            signOut();
            navigate("/");
          }}
        >
          <IoLogOutOutline />
          <span>Sign out</span>
        </button>
      </header>

      {message.text ? (
        <p className={`account-page__message account-page__message--${message.type}`}>{message.text}</p>
      ) : null}

      <div className="account-page__grid">
        <section className="account-page__card">
          <h2>Personal Profile</h2>
          <form className="account-page__form" onSubmit={handleProfileSubmit}>
            <label>
              <span>First name</span>
              <input
                type="text"
                value={profileForm.firstName}
                onChange={(event) => setProfileForm({ ...profileForm, firstName: event.target.value })}
              />
            </label>
            <label>
              <span>Last name</span>
              <input
                type="text"
                value={profileForm.lastName}
                onChange={(event) => setProfileForm({ ...profileForm, lastName: event.target.value })}
              />
            </label>
            <label>
              <span>Email</span>
              <input
                type="email"
                value={profileForm.email}
                onChange={(event) => setProfileForm({ ...profileForm, email: event.target.value })}
              />
            </label>
            <label>
              <span>Phone</span>
              <input
                type="text"
                value={profileForm.phone}
                onChange={(event) => setProfileForm({ ...profileForm, phone: event.target.value })}
              />
            </label>
            <button type="submit" className="account-page__button account-page__button--primary">
              Save profile
            </button>
            <button
              type="button"
              className="account-page__button account-page__button--ghost"
              onClick={async () => {
                try {
                  await updateAvatar("/images/user.jpg");
                  setMessage({ type: "success", text: "Default profile picture restored." });
                } catch (error) {
                  setMessage({
                    type: "error",
                    text: error instanceof Error ? error.message : "Could not restore the default picture.",
                  });
                }
              }}
            >
              Use default picture
            </button>
          </form>
        </section>

        <section className="account-page__card account-page__card--email-prefs">
          <h2 className="account-page__email-prefs-title">Email notifications</h2>
          <p className="account-page__email-prefs-lede account-page__muted">
            Choose which emails we may send you. In-app notifications are not affected.
          </p>
          {!notificationPrefsLoaded ? (
            <p className="account-page__muted account-page__email-prefs-loading">Loading preferences…</p>
          ) : (
            <ul className="account-page__email-prefs-list">
              <li>
                <label className="account-page__email-pref-row">
                  <span className="account-page__email-pref-copy">
                    <span className="account-page__email-pref-label">Orders, payments, and delivery</span>
                    <span className="account-page__email-pref-hint">Confirmations, shipping updates, and receipts.</span>
                  </span>
                  <input
                    type="checkbox"
                    className="account-page__email-pref-check"
                    checked={notificationPrefs.emailTransactional}
                    onChange={() => handleNotificationPrefToggle("emailTransactional")}
                    aria-label="Email me about orders, payments, and delivery"
                  />
                </label>
              </li>
              <li>
                <label className="account-page__email-pref-row">
                  <span className="account-page__email-pref-copy">
                    <span className="account-page__email-pref-label">Marketing and promotions</span>
                    <span className="account-page__email-pref-hint">Occasional offers and curated highlights.</span>
                  </span>
                  <input
                    type="checkbox"
                    className="account-page__email-pref-check"
                    checked={notificationPrefs.emailMarketing}
                    onChange={() => handleNotificationPrefToggle("emailMarketing")}
                    aria-label="Email me marketing and promotions"
                  />
                </label>
              </li>
              <li>
                <label className="account-page__email-pref-row">
                  <span className="account-page__email-pref-copy">
                    <span className="account-page__email-pref-label">Account and security</span>
                    <span className="account-page__email-pref-hint">Important messages about your account.</span>
                  </span>
                  <input
                    type="checkbox"
                    className="account-page__email-pref-check"
                    checked={notificationPrefs.emailAccount}
                    onChange={() => handleNotificationPrefToggle("emailAccount")}
                    aria-label="Email me about account and security"
                  />
                </label>
              </li>
            </ul>
          )}
        </section>

        <section className="account-page__card">
          <h2>Measurements for AR</h2>
          <form className="account-page__form account-page__form--two-cols" onSubmit={handleMeasurementsSubmit}>
            <label>
              <span>Height (cm)</span>
              <input
                type="text"
                value={measurementsForm.height}
                onChange={(event) => setMeasurementsForm({ ...measurementsForm, height: event.target.value })}
              />
            </label>
            <label>
              <span>Bust (cm)</span>
              <input
                type="text"
                value={measurementsForm.bust}
                onChange={(event) => setMeasurementsForm({ ...measurementsForm, bust: event.target.value })}
              />
            </label>
            <label>
              <span>Waist (cm)</span>
              <input
                type="text"
                value={measurementsForm.waist}
                onChange={(event) => setMeasurementsForm({ ...measurementsForm, waist: event.target.value })}
              />
            </label>
            <label>
              <span>Hips (cm)</span>
              <input
                type="text"
                value={measurementsForm.hips}
                onChange={(event) => setMeasurementsForm({ ...measurementsForm, hips: event.target.value })}
              />
            </label>
            <button type="submit" className="account-page__button account-page__button--primary">
              Save measurements
            </button>
          </form>
        </section>

        <section className="account-page__card account-page__card--full">
          <h2>Delivery Addresses</h2>

          <div className="account-page__addresses">
            {(currentUser.addresses || []).length === 0 ? (
              <p className="account-page__muted">No address yet. Add your first delivery address.</p>
            ) : (
              currentUser.addresses.map((address) => (
                <article key={address.id} className="account-page__address-item">
                  <div className="account-page__address-head">
                    <p>
                      <IoLocationOutline />
                      <span>{address.label}</span>
                      {address.isDefault ? <strong>Default</strong> : null}
                    </p>
                  </div>
                  <p>{address.fullName}</p>
                  <p>{address.addressLine}</p>
                  <p>
                    {address.commune}, {address.wilaya} {address.postalCode} {address.country}
                  </p>
                  <p>{address.phone}</p>
                  <div className="account-page__address-actions">
                    <button type="button" onClick={() => onEditAddress(address)}>
                      <IoPencilOutline />
                      <span>Edit</span>
                    </button>
                    <button type="button" onClick={() => setDefaultAddress(address.id)}>
                      Set default
                    </button>
                    <button type="button" onClick={() => deleteAddress(address.id)}>
                      <IoTrashOutline />
                      <span>Delete</span>
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>

          <form className="account-page__form account-page__form--three-cols" onSubmit={handleAddressSubmit}>
            <label>
              <span>Label</span>
              <input
                type="text"
                value={addressForm.label}
                onChange={(event) => setAddressForm({ ...addressForm, label: event.target.value })}
              />
            </label>
            <label>
              <span>Full name</span>
              <input
                type="text"
                value={addressForm.fullName}
                onChange={(event) => setAddressForm({ ...addressForm, fullName: event.target.value })}
              />
            </label>
            <label>
              <span>Phone</span>
              <input
                type="text"
                value={addressForm.phone}
                onChange={(event) => setAddressForm({ ...addressForm, phone: event.target.value })}
              />
            </label>
            <label className="account-page__field--wide">
              <span>Address line</span>
              <input
                type="text"
                value={addressForm.addressLine}
                onChange={(event) => setAddressForm({ ...addressForm, addressLine: event.target.value })}
              />
            </label>
            <label>
              <span>Wilaya</span>
              <select
                value={addressForm.wilaya}
                onChange={(event) => setAddressForm({ ...addressForm, wilaya: event.target.value })}
                required
              >
                <option value="">Select wilaya</option>
                {!ALGERIAN_WILAYAS.includes(addressForm.wilaya) && addressForm.wilaya ? (
                  <option value={addressForm.wilaya}>{addressForm.wilaya}</option>
                ) : null}
                {ALGERIAN_WILAYAS.map((wilaya) => (
                  <option key={wilaya} value={wilaya}>
                    {wilaya}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Commune</span>
              <input
                type="text"
                value={addressForm.commune}
                onChange={(event) => setAddressForm({ ...addressForm, commune: event.target.value })}
              />
            </label>
            <label>
              <span>Postal code</span>
              <input
                type="text"
                value={addressForm.postalCode}
                onChange={(event) => setAddressForm({ ...addressForm, postalCode: event.target.value })}
              />
            </label>
            <label>
              <span>Country</span>
              <input
                type="text"
                value={addressForm.country}
                onChange={(event) => setAddressForm({ ...addressForm, country: event.target.value })}
              />
            </label>
            <div className="account-page__inline-actions">
              <button type="submit" className="account-page__button account-page__button--primary">
                {editingAddressId !== null ? "Update address" : "Add address"}
              </button>
              {editingAddressId !== null ? (
                <button
                  type="button"
                  className="account-page__button account-page__button--ghost"
                  onClick={() => {
                    setAddressForm(createInitialAddressForm(currentUser));
                    setEditingAddressId(null);
                  }}
                >
                  Cancel edit
                </button>
              ) : null}
            </div>
          </form>
        </section>

        <section className="account-page__card">
          <h2>Style Preferences</h2>
          <form className="account-page__form" onSubmit={handlePreferencesSubmit}>
            {Object.entries(preferenceOptions).map(([group, options]) => (
              <div key={group} className="account-page__preference-group">
                <p>{group}</p>
                <div className="account-page__chips">
                  {options.map((option) => (
                    <button
                      key={option}
                      type="button"
                      className={`account-page__chip ${
                        preferencesForm[group].includes(option) ? "is-active" : ""
                      }`.trim()}
                      onClick={() => togglePreference(group, option)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <button type="submit" className="account-page__button account-page__button--primary">
              Save preferences
            </button>
          </form>
        </section>

        <section className="account-page__card">
          <h2>Wishlist Access</h2>
          {wishlistItems.length === 0 ? (
            <p className="account-page__muted">No wishlist items yet. Tap heart icons on products to save.</p>
          ) : (
            <ul className="account-page__wishlist-list">
              {wishlistItems.map((item) => (
                <li key={item.id} className="account-page__wishlist-item">
                  <img
                    src={item.image}
                    alt={item.title}
                    onError={(event) => {
                      event.currentTarget.src = "/images/gigi.jpg";
                    }}
                  />
                  <div>
                    <p>{item.title}</p>
                    <p>{item.price} DA</p>
                  </div>
                  <button type="button" onClick={() => removeFromWishlist(item.id)}>
                    <IoHeart />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Link to="/wishlist" className="account-page__inline-link">
            Open full wishlist
          </Link>
          <Link to="/saved-outfits" className="account-page__inline-link">
            Open saved outfits
          </Link>
        </section>
      </div>

      <section className="account-page__card account-page__card--full account-page__orders">
        <h2>Order History & Tracking</h2>
        {loading ? (
          <p className="account-page__muted">Loading orders...</p>
        ) : orders.length === 0 ? (
          <p className="account-page__muted">No orders yet.</p>
        ) : (
          <>
            {orders.map((order) => (
              <article key={order.id} className="account-page__order">
                <div className="account-page__order-top">
                  <div>
                    <p className="account-page__order-id">{formatOrderReference(order)}</p>
                    <p className="account-page__order-meta">
                      {formatOrderDate(order.createdAt)} • {order.items?.length || 0} item
                      {(order.items?.length || 0) === 1 ? "" : "s"}
                    </p>
                    <p className="account-page__order-items">{summarizeOrderItems(order.items)}</p>
                  </div>
                  <div className="account-page__order-right">
                    <p>{order.total?.toLocaleString()} DA</p>
                    <span className={`account-page__status account-page__status--${order.status?.replace(/\s+/g, "-").toLowerCase()}`}>
                      {order.status}
                    </span>
                    <Link
                      to={`/track/${encodeURIComponent(order.id)}`}
                      className="account-page__inline-link account-page__inline-link--button"
                    >
                      Track order
                    </Link>
                    {order.invoiceUrl || order.paymentMethod === "cod" || order.paymentStatus === "validated" ? (
                      <button
                        type="button"
                        className="account-page__inline-link account-page__inline-link--button"
                        onClick={() => handleInvoiceDownload(order)}
                      >
                        Download invoice
                      </button>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
            <div className="account-page__orders-footer">
              <Link to="/track" className="account-page__button account-page__button--ghost">
                Open tracking page
              </Link>
            </div>
          </>
        )}
      </section>

      <section id="returns" className="account-page__card account-page__card--full">
        <h2>Returns & Refunds</h2>
        <p className="account-page__muted">
          Request returns online within 14 days of delivery. A pre-paid return label is generated automatically.
        </p>

        <form className="account-page__form account-page__form--two-cols" onSubmit={handleReturnRequest}>
          <label>
            <span>Delivered order</span>
            <select
              value={returnOrderId}
              onChange={(event) => setReturnOrderId(event.target.value)}
              className="account-page__select"
            >
              <option value="">Choose order</option>
              {eligibleDeliveredOrders.map((order) => (
                <option key={order.id} value={order.id}>
                  {formatOrderReference(order)} • {formatOrderDate(order.createdAt)}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Return reason</span>
            <select
              value={returnReason}
              onChange={(event) => setReturnReason(event.target.value)}
              className="account-page__select"
            >
              <option value="Wrong size">Wrong size</option>
              <option value="Defect">Defect</option>
              <option value="Change of mind">Change of mind</option>
            </select>
          </label>
          <button type="submit" className="account-page__button account-page__button--primary">
            Submit return request
          </button>
        </form>
        {eligibleDeliveredOrders.length === 0 ? (
          <p className="account-page__muted">
            No delivered orders are currently eligible for a new return request.
          </p>
        ) : null}

        <div className="account-page__returns-list">
          {returns.length === 0 ? (
            <p className="account-page__muted">No return requests yet.</p>
          ) : (
            returns.map((request) => (
              <article key={request.id} className="account-page__return-item">
                <p>
                  <strong>{request.id}</strong> • Order {request.orderId}
                </p>
                <p>Reason: {request.reason}</p>
                <p>Label: {request.labelId}</p>
                <span
                  className={`account-page__status account-page__status--${request.status
                    ?.replace(/\s+/g, "-")
                    .toLowerCase()}`.trim()}
                >
                  {request.status}
                </span>
              </article>
            ))
          )}
        </div>
      </section>
    </section>
  );
}

export default Account;
