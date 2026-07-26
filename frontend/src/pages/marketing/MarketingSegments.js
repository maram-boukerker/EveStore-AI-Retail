import { useEffect, useMemo, useState } from "react";
import {
  IoAddOutline,
  IoCloseOutline,
  IoPencilOutline,
  IoTrashOutline,
} from "react-icons/io5";
import {
  createMarketingSegment,
  deleteMarketingSegment,
  getCategories,
  getMarketingSegments,
  getPromotions,
  updateMarketingSegment,
} from "../../api/productsService";

const defaultForm = {
  name: "",
  description: "",
  minSpend: "",
  minOrders: "",
  categoryIds: [],
  promotionIds: [],
  isActive: true,
};

const buildConditionsSummary = (segment, categoriesById) => {
  const parts = [];
  const conditions = segment.conditions || {};

  if (Number(conditions.minSpend || 0) > 0) {
    parts.push(`Spent at least ${Number(conditions.minSpend).toLocaleString()} DA`);
  }

  if (Number(conditions.minOrders || 0) > 0) {
    parts.push(`Placed ${conditions.minOrders}+ orders`);
  }

  if (Array.isArray(conditions.categoryIds) && conditions.categoryIds.length) {
    const labels = conditions.categoryIds
      .map((categoryId) => categoriesById.get(categoryId))
      .filter(Boolean);
    if (labels.length) {
      parts.push(`Bought from ${labels.join(", ")}`);
    }
  }

  return parts.length ? parts.join(" • ") : "All signed-in customers";
};

function MarketingSegments() {
  const [segments, setSegments] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(defaultForm);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [segmentsData, promotionsData, categoriesData] = await Promise.all([
          getMarketingSegments(),
          getPromotions(),
          getCategories(),
        ]);

        setSegments(Array.isArray(segmentsData) ? segmentsData : []);
        setPromotions(Array.isArray(promotionsData) ? promotionsData : []);
        setCategories(Array.isArray(categoriesData) ? categoriesData : []);
      } catch (error) {
        console.error("Failed to load marketing segments:", error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const categoriesById = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories]
  );

  const openCreateModal = () => {
    setEditingId(null);
    setForm(defaultForm);
    setShowModal(true);
  };

  const openEditModal = (segment) => {
    setEditingId(segment.id);
    setForm({
      name: segment.name || "",
      description: segment.description || "",
      minSpend: segment.conditions?.minSpend ? String(segment.conditions.minSpend) : "",
      minOrders: segment.conditions?.minOrders ? String(segment.conditions.minOrders) : "",
      categoryIds: Array.isArray(segment.conditions?.categoryIds) ? segment.conditions.categoryIds : [],
      promotionIds: Array.isArray(segment.promotionIds) ? segment.promotionIds : [],
      isActive: segment.isActive !== false,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(defaultForm);
  };

  const toggleArraySelection = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: previous[field].includes(value)
        ? previous[field].filter((entry) => entry !== value)
        : [...previous[field], value],
    }));
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      alert("Segment name is required.");
      return;
    }

    setSaving(true);
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      isActive: form.isActive,
      conditions: {
        minSpend: form.minSpend ? parseInt(form.minSpend, 10) || 0 : 0,
        minOrders: form.minOrders ? parseInt(form.minOrders, 10) || 0 : 0,
        categoryIds: form.categoryIds,
      },
      promotionIds: form.promotionIds,
    };

    try {
      if (editingId) {
        const updated = await updateMarketingSegment(editingId, payload);
        setSegments((previous) =>
          previous.map((segment) => (segment.id === editingId ? updated : segment))
        );
      } else {
        const created = await createMarketingSegment(payload);
        setSegments((previous) => [created, ...previous]);
      }

      closeModal();
    } catch (error) {
      console.error("Failed to save marketing segment:", error);
      alert(error?.response?.data?.error || "Failed to save user segment.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (segment) => {
    if (!window.confirm(`Delete the segment "${segment.name}"?`)) {
      return;
    }

    try {
      await deleteMarketingSegment(segment.id);
      setSegments((previous) => previous.filter((entry) => entry.id !== segment.id));
    } catch (error) {
      console.error("Failed to delete marketing segment:", error);
      alert(error?.response?.data?.error || "Failed to delete user segment.");
    }
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading user segments...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Personalized Promotions</h1>
          <p className="admin-page__count">{segments.length} user segments configured</p>
        </div>
        <button type="button" className="admin-btn" onClick={openCreateModal}>
          <IoAddOutline />
          <span>Create Segment</span>
        </button>
      </header>

      <div className="admin-table">
        <table>
          <thead>
            <tr>
              <th>Segment</th>
              <th>Rules</th>
              <th>Promo Codes</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {segments.map((segment) => (
              <tr key={segment.id}>
                <td>
                  <strong>{segment.name}</strong>
                  <br />
                  <small className="admin-table__muted">{segment.description || "No description"}</small>
                </td>
                <td>{buildConditionsSummary(segment, categoriesById)}</td>
                <td>
                  {(segment.promotions || []).length
                    ? segment.promotions.map((promotion) => promotion.code).join(", ")
                    : "No promotions linked"}
                </td>
                <td>
                  <span
                    className={`admin-badge ${
                      segment.isActive ? "admin-badge--green" : "admin-badge--gray"
                    }`}
                  >
                    {segment.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td>
                  <div className="admin-table__actions">
                    <button
                      type="button"
                      className="admin-btn admin-btn--small"
                      onClick={() => openEditModal(segment)}
                    >
                      <IoPencilOutline />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--danger admin-btn--small"
                      onClick={() => handleDelete(segment)}
                    >
                      <IoTrashOutline />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!segments.length ? (
          <div className="admin-table__empty">No user segments defined yet.</div>
        ) : null}
      </div>

      {showModal ? (
        <div className="admin-modal">
          <div className="admin-modal__backdrop" onClick={closeModal} />
          <div className="admin-modal__content">
            <div className="admin-modal__header">
              <h2>{editingId ? "Edit Segment" : "Create Segment"}</h2>
              <button type="button" className="admin-modal__close" onClick={closeModal}>
                <IoCloseOutline />
              </button>
            </div>
            <div className="admin-modal__body">
              <div className="admin-form">
                <div className="admin-form__row">
                  <label>
                    <span>Segment name</span>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(event) =>
                        setForm((previous) => ({ ...previous, name: event.target.value }))
                      }
                    />
                  </label>
                </div>
                <div className="admin-form__row">
                  <label>
                    <span>Description</span>
                    <textarea
                      rows="3"
                      value={form.description}
                      onChange={(event) =>
                        setForm((previous) => ({ ...previous, description: event.target.value }))
                      }
                    />
                  </label>
                </div>
                <div className="admin-form__row admin-form__row--double">
                  <label>
                    <span>Minimum spend (DA)</span>
                    <input
                      type="number"
                      min="0"
                      value={form.minSpend}
                      onChange={(event) =>
                        setForm((previous) => ({ ...previous, minSpend: event.target.value }))
                      }
                    />
                  </label>
                  <label>
                    <span>Minimum orders</span>
                    <input
                      type="number"
                      min="0"
                      value={form.minOrders}
                      onChange={(event) =>
                        setForm((previous) => ({ ...previous, minOrders: event.target.value }))
                      }
                    />
                  </label>
                </div>
                <div className="admin-form__row">
                  <div>
                    <span className="admin-form__label">Purchased categories</span>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                        gap: "10px",
                        marginTop: "10px",
                      }}
                    >
                      {categories.map((category) => (
                        <label
                          key={category.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            padding: "10px 12px",
                            borderRadius: "12px",
                            border: "1px solid rgba(15, 23, 42, 0.08)",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={form.categoryIds.includes(category.id)}
                            onChange={() => toggleArraySelection("categoryIds", category.id)}
                          />
                          <span>{category.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="admin-form__row">
                  <div>
                    <span className="admin-form__label">Assigned promo codes</span>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                        gap: "10px",
                        marginTop: "10px",
                      }}
                    >
                      {promotions.map((promotion) => (
                        <label
                          key={promotion.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            padding: "10px 12px",
                            borderRadius: "12px",
                            border: "1px solid rgba(15, 23, 42, 0.08)",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={form.promotionIds.includes(promotion.id)}
                            onChange={() => toggleArraySelection("promotionIds", promotion.id)}
                          />
                          <span>
                            {promotion.code} ({promotion.type === "percentage" ? `${promotion.value}%` : `${promotion.value} DA`})
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="admin-form__row">
                  <label
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "10px",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(event) =>
                        setForm((previous) => ({ ...previous, isActive: event.target.checked }))
                      }
                    />
                    <span>Segment is active</span>
                  </label>
                </div>
              </div>
            </div>
            <div className="admin-modal__footer">
              <button type="button" className="admin-btn admin-btn--ghost" onClick={closeModal}>
                Cancel
              </button>
              <button type="button" className="admin-btn" onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : editingId ? "Update Segment" : "Create Segment"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default MarketingSegments;
