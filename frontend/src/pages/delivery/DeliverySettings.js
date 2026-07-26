import { useEffect, useState } from "react";
import { IoCloseOutline, IoPencilOutline } from "react-icons/io5";
import {
  getAdminDeliveryZones,
  updateAdminDeliveryZone,
} from "../../api/productsService";

const defaultForm = {
  fee: "",
  freeShippingThreshold: "",
  isActive: true,
};

function DeliverySettings() {
  const [zones, setZones] = useState([]);
  const [settings, setSettings] = useState({
    freeShippingThreshold: 20000,
    standardShippingFee: 900,
    estimatedDeliveryDays: 3,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [selectedZone, setSelectedZone] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    loadZones();
  }, []);

  const loadZones = async () => {
    setLoading(true);
    try {
      const response = await getAdminDeliveryZones();
      setZones(Array.isArray(response?.data) ? response.data : []);
      setSettings((prev) => ({
        ...prev,
        ...(response?.settings || {}),
      }));
    } catch (error) {
      console.error("Failed to load delivery zones:", error);
      setMessage({ type: "error", text: "Failed to load delivery zones." });
    } finally {
      setLoading(false);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedZone(null);
    setForm(defaultForm);
  };

  const handleEdit = (zone) => {
    setSelectedZone(zone);
    setForm({
      fee: zone.fee ?? "",
      freeShippingThreshold: zone.freeShippingThreshold ?? "",
      isActive: zone.isActive !== false,
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!selectedZone) {
      return;
    }

    setSaving(true);
    setMessage({ type: "", text: "" });

    try {
      const updatedZone = await updateAdminDeliveryZone(selectedZone.id, {
        fee: Number.parseInt(form.fee, 10) || 0,
        freeShippingThreshold:
          form.freeShippingThreshold === ""
            ? null
            : Number.parseInt(form.freeShippingThreshold, 10) || 0,
        isActive: form.isActive,
      });

      setZones((prev) =>
        prev.map((zone) => (zone.id === updatedZone.id ? updatedZone : zone))
      );
      setMessage({ type: "success", text: "Delivery zone updated successfully." });
      closeModal();
    } catch (error) {
      console.error("Failed to update delivery zone:", error);
      setMessage({
        type: "error",
        text: error?.response?.data?.error || "Failed to update delivery zone.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading delivery zones...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Delivery Zones</h1>
          <p className="admin-page__count">{zones.length} wilayas synced from the backend</p>
        </div>
      </header>

      {message.text ? (
        <div className={`import-message import-message--${message.type}`}>{message.text}</div>
      ) : null}

      <div className="delivery-fees-summary">
        <div className="delivery-fees-summary__item">
          <span>Default Standard Fee</span>
          <strong>{settings.standardShippingFee} DA</strong>
        </div>
        <div className="delivery-fees-summary__item">
          <span>Default Free Shipping</span>
          <strong>{settings.freeShippingThreshold} DA</strong>
        </div>
        <div className="delivery-fees-summary__item">
          <span>Estimated Delivery</span>
          <strong>{settings.estimatedDeliveryDays} days</strong>
        </div>
      </div>

      <div className="admin-table">
        <table>
          <thead>
            <tr>
              <th>Wilaya</th>
              <th>Fee</th>
              <th>Free Shipping Threshold</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {zones.map((zone) => (
              <tr key={zone.id}>
                <td>
                  <strong>{zone.wilaya}</strong>
                </td>
                <td>{zone.fee} DA</td>
                <td>
                  {zone.freeShippingThreshold == null
                    ? `Default (${settings.freeShippingThreshold} DA)`
                    : `${zone.freeShippingThreshold} DA`}
                </td>
                <td>
                  <span className={`admin-badge ${zone.isActive ? "admin-badge--green" : "admin-badge--gray"}`}>
                    {zone.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td>
                  <div className="admin-table__actions">
                    <button
                      type="button"
                      className="admin-btn admin-btn--small"
                      onClick={() => handleEdit(zone)}
                    >
                      <IoPencilOutline />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && selectedZone ? (
        <div className="admin-modal">
          <div className="admin-modal__backdrop" onClick={closeModal} />
          <div className="admin-modal__content">
            <div className="admin-modal__header">
              <h2>Edit Delivery Zone</h2>
              <button type="button" className="admin-modal__close" onClick={closeModal}>
                <IoCloseOutline />
              </button>
            </div>

            <div className="admin-modal__body">
              <div className="admin-form">
                <div className="admin-form__row">
                  <label>
                    <span>Wilaya</span>
                    <input type="text" value={selectedZone.wilaya} disabled />
                  </label>
                </div>

                <div className="admin-form__row admin-form__row--half">
                  <label>
                    <span>Shipping Fee (DA)</span>
                    <input
                      type="number"
                      min="0"
                      value={form.fee}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, fee: event.target.value }))
                      }
                    />
                  </label>

                  <label>
                    <span>Free Shipping Threshold (DA)</span>
                    <input
                      type="number"
                      min="0"
                      value={form.freeShippingThreshold}
                      placeholder={`Default ${settings.freeShippingThreshold}`}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          freeShippingThreshold: event.target.value,
                        }))
                      }
                    />
                  </label>
                </div>

                <div className="admin-form__row">
                  <label className="toggle">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, isActive: event.target.checked }))
                      }
                    />
                    <span>Zone is active</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="admin-modal__footer">
              <button type="button" className="admin-btn admin-btn--ghost" onClick={closeModal}>
                Cancel
              </button>
              <button type="button" className="admin-btn" onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : "Save Zone"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default DeliverySettings;
