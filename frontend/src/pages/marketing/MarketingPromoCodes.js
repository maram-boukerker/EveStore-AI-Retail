import { useEffect, useState } from "react";
import {
  IoAddOutline,
  IoCloseOutline,
  IoDownloadOutline,
  IoPencilOutline,
  IoSearchOutline,
  IoTrashOutline,
} from "react-icons/io5";
import {
  getPromotions,
  createPromotion,
  updatePromotion,
  deletePromotion,
  exportMarketingPromotions,
} from "../../api/productsService";

const SUPPORTED_PROMO_TYPES = new Set(["percentage", "percent", "fixed", "fixed_amount", "amount"]);

const getPromoTypeLabel = (type) => {
  const normalizedType = String(type || "").toLowerCase();

  if (normalizedType === "percentage" || normalizedType === "percent") {
    return "Percentage";
  }

  if (normalizedType === "fixed" || normalizedType === "fixed_amount" || normalizedType === "amount") {
    return "Fixed amount";
  }

  if (normalizedType === "shipping" || normalizedType === "free_shipping") {
    return "Legacy shipping promo";
  }

  return normalizedType || "Unknown";
};

const defaultForm = {
  code: "",
  type: "percentage",
  value: "",
  minOrderAmount: "",
  maxUses: "",
  usedCount: 0,
  startsAt: "",
  expiresAt: "",
  isActive: true,
};

function MarketingPromoCodes() {
  const [promoCodes, setPromoCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    loadPromoCodes();
  }, []);

  const loadPromoCodes = async () => {
    try {
      const data = await getPromotions();
      setPromoCodes(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to load promo codes:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingId(null);
    setForm(defaultForm);
    setShowModal(true);
  };

  const handleEdit = (promoCode) => {
    setEditingId(promoCode.id);
    setForm({
      code: promoCode.code || "",
      type: promoCode.discountType || promoCode.type || "percentage",
      value: promoCode.discountValue || promoCode.value || "",
      minOrderAmount: promoCode.minOrderAmount || "",
      maxUses: promoCode.maxUses || "",
      usedCount: promoCode.usedCount || 0,
      startsAt: promoCode.startsAt ? promoCode.startsAt.split("T")[0] : "",
      expiresAt: promoCode.expiresAt ? promoCode.expiresAt.split("T")[0] : "",
      isActive: promoCode.isActive ?? true,
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this promo code?")) return;
    try {
      await deletePromotion(id);
      setPromoCodes((prev) => prev.filter((p) => p.id !== id));
    } catch (error) {
      console.error("Failed to delete promo code:", error);
    }
  };

  const handleSave = async () => {
    if (!form.code || !form.value) {
      alert("Code and value are required");
      return;
    }

    if (!SUPPORTED_PROMO_TYPES.has(String(form.type || "").toLowerCase())) {
      alert("Only percentage or fixed discount promo codes are supported.");
      return;
    }

    const promoData = {
      code: form.code.toUpperCase(),
      discountType: form.type,
      discountValue: parseInt(form.value) || 0,
      minOrderAmount: form.minOrderAmount ? parseInt(form.minOrderAmount) : 0,
      maxUses: form.maxUses ? parseInt(form.maxUses) : null,
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
      expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      isActive: form.isActive,
    };

    try {
      if (editingId) {
        const updated = await updatePromotion(editingId, promoData);
        setPromoCodes((prev) => prev.map((p) => (p.id === editingId ? updated : p)));
      } else {
        const created = await createPromotion(promoData);
        setPromoCodes((prev) => [...prev, created]);
      }
      setShowModal(false);
    } catch (error) {
      console.error("Failed to save promo code:", error);
      alert("Failed to save promo code");
    }
  };

  const handleToggleActive = async (promo) => {
    try {
      const updated = await updatePromotion(promo.id, { isActive: !promo.isActive });
      setPromoCodes((prev) => prev.map((p) => (p.id === promo.id ? updated : p)));
    } catch (error) {
      console.error("Failed to toggle promo code:", error);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const { blob, filename } = await exportMarketingPromotions();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to export promotions:", error);
      alert(error?.response?.data?.error || "Failed to export promotions.");
    } finally {
      setExporting(false);
    }
  };

  const filteredPromoCodes = promoCodes.filter(
    (p) =>
      !filter ||
      p.code?.toLowerCase().includes(filter.toLowerCase())
  );

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading promo codes...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Promo Codes</h1>
          <p className="admin-page__count">{filteredPromoCodes.length} promo codes</p>
        </div>
        <div style={{ display: "flex", gap: "12px" }}>
          <button type="button" className="admin-btn admin-btn--ghost" onClick={handleExport} disabled={exporting}>
            <IoDownloadOutline />
            <span>{exporting ? "Exporting..." : "Export"}</span>
          </button>
          <button type="button" className="admin-btn" onClick={handleAdd}>
            <IoAddOutline />
            <span>Add Promo Code</span>
          </button>
        </div>
      </header>

      <div className="admin-page__filters">
        <div className="admin-page__search">
          <IoSearchOutline />
          <input
            type="text"
            placeholder="Search promo codes..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
      </div>

      <div className="admin-table">
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Discount</th>
              <th>Min Order</th>
              <th>Usage</th>
              <th>Valid Until</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredPromoCodes.map((promo) => (
              <tr key={promo.id}>
                <td>
                  <strong>{promo.code}</strong>
                </td>
                <td>
                  {promo.discountType === "percentage" || promo.type === "percentage"
                    ? `${promo.discountValue || promo.value}%`
                    : promo.discountType === "fixed" ||
                        promo.type === "fixed" ||
                        promo.discountType === "fixed_amount" ||
                        promo.type === "fixed_amount" ||
                        promo.discountType === "amount" ||
                        promo.type === "amount"
                      ? `${promo.discountValue || promo.value} DA`
                      : getPromoTypeLabel(promo.discountType || promo.type)}
                </td>
                <td>
                  {promo.minOrderAmount ? `${promo.minOrderAmount} DA` : "-"}
                </td>
                <td>
                  {promo.usedCount || 0}
                  {promo.maxUses ? ` / ${promo.maxUses}` : ""}
                </td>
                <td>
                  {promo.expiresAt
                    ? new Date(promo.expiresAt).toLocaleDateString()
                    : "No expiry"}
                </td>
                <td>
                  <button
                    className={`admin-btn admin-btn--small ${promo.isActive ? "" : "admin-btn--ghost"}`}
                    onClick={() => handleToggleActive(promo)}
                  >
                    {promo.isActive ? "Active" : "Inactive"}
                  </button>
                </td>
                <td>
                  <div className="admin-table__actions">
                    <button
                      type="button"
                      className="admin-btn admin-btn--small"
                      onClick={() => handleEdit(promo)}
                    >
                      <IoPencilOutline />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--danger admin-btn--small"
                      onClick={() => handleDelete(promo.id)}
                    >
                      <IoTrashOutline />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredPromoCodes.length === 0 && (
          <div className="admin-table__empty">No promo codes found</div>
        )}
      </div>

      {showModal && (
        <div className="admin-modal">
          <div className="admin-modal__backdrop" onClick={() => setShowModal(false)} />
          <div className="admin-modal__content">
            <div className="admin-modal__header">
              <h2>{editingId ? "Edit Promo Code" : "Add Promo Code"}</h2>
              <button
                type="button"
                className="admin-modal__close"
                onClick={() => setShowModal(false)}
              >
                <IoCloseOutline />
              </button>
            </div>

            <div className="admin-modal__body">
              <div className="admin-form">
                <div className="admin-form__row">
                  <label>
                    <span>Code *</span>
                    <input
                      type="text"
                      value={form.code}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))
                      }
                      placeholder="e.g., SUMMER20"
                    />
                  </label>
                </div>

                <div className="admin-form__row admin-form__row--half">
                  <label>
                    <span>Discount Type</span>
                    <select
                      value={form.type}
                      onChange={(e) => setForm((prev) => ({ ...prev, type: e.target.value }))}
                    >
                      {!SUPPORTED_PROMO_TYPES.has(String(form.type || "").toLowerCase()) ? (
                        <option value={form.type} disabled>
                          {getPromoTypeLabel(form.type)} (unsupported)
                        </option>
                      ) : null}
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed Amount (DA)</option>
                    </select>
                  </label>
                  <label>
                    <span>Value *</span>
                    <input
                      type="number"
                      value={form.value}
                      onChange={(e) => setForm((prev) => ({ ...prev, value: e.target.value }))}
                      placeholder={form.type === "percentage" ? "10" : "500"}
                    />
                  </label>
                </div>

                <div className="admin-form__row admin-form__row--half">
                  <label>
                    <span>Min Order (DA)</span>
                    <input
                      type="number"
                      value={form.minOrderAmount}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, minOrderAmount: e.target.value }))
                      }
                      placeholder="0"
                    />
                  </label>
                  <label>
                    <span>Max Uses</span>
                    <input
                      type="number"
                      value={form.maxUses}
                      onChange={(e) => setForm((prev) => ({ ...prev, maxUses: e.target.value }))}
                      placeholder="Unlimited"
                    />
                  </label>
                </div>

                <div className="admin-form__row admin-form__row--half">
                  <label>
                    <span>Start Date</span>
                    <input
                      type="date"
                      value={form.startsAt}
                      onChange={(e) => setForm((prev) => ({ ...prev, startsAt: e.target.value }))}
                    />
                  </label>
                  <label>
                    <span>Expiry Date</span>
                    <input
                      type="date"
                      value={form.expiresAt}
                      onChange={(e) => setForm((prev) => ({ ...prev, expiresAt: e.target.value }))}
                    />
                  </label>
                </div>

                <div className="admin-form__row">
                  <label className="admin-form__checkbox">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                      }
                    />
                    <span>Active</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="admin-modal__footer">
              <button
                type="button"
                className="admin-btn admin-btn--ghost"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>
              <button type="button" className="admin-btn" onClick={handleSave}>
                Save Promo Code
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MarketingPromoCodes;
