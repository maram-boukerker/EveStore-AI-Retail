import { useEffect, useState } from "react";
import { IoSettingsOutline, IoSparklesOutline } from "react-icons/io5";
import {
  getAdminDeliverySettings,
  getAdminFeatureFlags,
  getSettings,
  updateAdminFeatureFlag,
  updateAdminDeliverySettings,
  updateSettings,
} from "../../api/productsService";
import useFeatureFlags from "../../hooks/useFeatureFlags";

function AdminSettings() {
  const [settings, setSettings] = useState({
    storeName: "",
    storeDescription: "",
    freeShippingThreshold: 20000,
    standardShippingFee: 900,
    expressShippingFee: 1500,
    collectionPointFee: 400,
    estimatedDeliveryDays: 3,
  });
  const [featureFlags, setFeatureFlags] = useState({
    chatbot: true,
    ar: true,
  });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: "", text: "" });
  const { refreshFeatureFlags } = useFeatureFlags();

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const [settingsData, flagsData, deliverySettingsData] = await Promise.all([
        getSettings(),
        getAdminFeatureFlags(),
        getAdminDeliverySettings(),
      ]);
      const data = {
        ...(settingsData || {}),
        ...(deliverySettingsData || {}),
      };
      setSettings(data);
      setFeatureFlags({
        chatbot: flagsData?.chatbot ?? true,
        ar: flagsData?.ar ?? true,
      });
    } catch (error) {
      console.error("Failed to load settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeliverySettingsSave = async () => {
    try {
      const updated = await updateAdminDeliverySettings({
        estimatedDeliveryDays: settings.estimatedDeliveryDays,
      });
      setSettings((prev) => ({ ...prev, ...updated }));
      setMessage({ type: "success", text: "Delivery settings saved successfully" });
      setTimeout(() => setMessage({ type: "", text: "" }), 3000);
    } catch (error) {
      console.error("Failed to save delivery settings:", error);
      setMessage({ type: "error", text: "Failed to save delivery settings" });
    }
  };

  const handleSave = async (field) => {
    try {
      const updated = await updateSettings({ [field]: settings[field] });
      setSettings((prev) => ({ ...prev, ...updated }));
      setMessage({ type: "success", text: "Settings saved successfully" });
      setTimeout(() => setMessage({ type: "", text: "" }), 3000);
    } catch (error) {
      console.error("Failed to save settings:", error);
      setMessage({ type: "error", text: "Failed to save settings" });
    }
  };

  const handleFeatureToggle = async (key) => {
    const newValue = !featureFlags[key];
    setFeatureFlags((prev) => ({ ...prev, [key]: newValue }));

    try {
      const updated = await updateAdminFeatureFlag(key, newValue);
      setFeatureFlags((prev) => ({
        ...prev,
        ...(updated?.flags || {}),
      }));
      await refreshFeatureFlags();
      setMessage({ type: "success", text: "Settings saved successfully" });
      setTimeout(() => setMessage({ type: "", text: "" }), 3000);
    } catch (error) {
      setFeatureFlags((prev) => ({ ...prev, [key]: !newValue }));
      setMessage({ type: "error", text: "Failed to save settings" });
    }
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>System Settings</h1>
          <p className="admin-page__count">Configure your store settings</p>
        </div>
      </header>

      {message.text && (
        <div className={`import-message import-message--${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="settings-section">
        <h3 className="settings-section__title">
          <IoSettingsOutline /> Store Information
        </h3>
        
        <div className="settings-row">
          <div>
            <div className="settings-row__label">Store Name</div>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <input
              type="text"
              value={settings.storeName}
              onChange={(e) => setSettings((prev) => ({ ...prev, storeName: e.target.value }))}
              onBlur={() => handleSave("storeName")}
              style={{
                padding: "8px 12px",
                border: "1px solid #e5e5e5",
                borderRadius: "6px",
                fontSize: "14px",
              }}
            />
          </div>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row__label">Store Description</div>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <input
              type="text"
              value={settings.storeDescription || ""}
              onChange={(e) => setSettings((prev) => ({ ...prev, storeDescription: e.target.value }))}
              onBlur={() => handleSave("storeDescription")}
              style={{
                padding: "8px 12px",
                border: "1px solid #e5e5e5",
                borderRadius: "6px",
                fontSize: "14px",
                width: "200px",
              }}
            />
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h3 className="settings-section__title">Shipping Fees</h3>
        
        <div className="settings-row">
          <div>
            <div className="settings-row__label">Free Shipping Threshold</div>
            <div className="settings-row__description">Orders above this amount get free shipping</div>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <input
              type="number"
              value={settings.freeShippingThreshold}
              onChange={(e) => setSettings((prev) => ({ ...prev, freeShippingThreshold: parseInt(e.target.value) || 0 }))}
              onBlur={() => handleSave("freeShippingThreshold")}
              style={{
                padding: "8px 12px",
                border: "1px solid #e5e5e5",
                borderRadius: "6px",
                fontSize: "14px",
                width: "120px",
              }}
            />
            <span style={{ color: "#666" }}>DA</span>
          </div>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row__label">Standard Shipping Fee</div>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <input
              type="number"
              value={settings.standardShippingFee}
              onChange={(e) => setSettings((prev) => ({ ...prev, standardShippingFee: parseInt(e.target.value) || 0 }))}
              onBlur={() => handleSave("standardShippingFee")}
              style={{
                padding: "8px 12px",
                border: "1px solid #e5e5e5",
                borderRadius: "6px",
                fontSize: "14px",
                width: "120px",
              }}
            />
            <span style={{ color: "#666" }}>DA</span>
          </div>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row__label">Express Shipping Fee</div>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <input
              type="number"
              value={settings.expressShippingFee}
              onChange={(e) => setSettings((prev) => ({ ...prev, expressShippingFee: parseInt(e.target.value) || 0 }))}
              onBlur={() => handleSave("expressShippingFee")}
              style={{
                padding: "8px 12px",
                border: "1px solid #e5e5e5",
                borderRadius: "6px",
                fontSize: "14px",
                width: "120px",
              }}
            />
            <span style={{ color: "#666" }}>DA</span>
          </div>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row__label">Collection Point Fee</div>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <input
              type="number"
              value={settings.collectionPointFee}
              onChange={(e) => setSettings((prev) => ({ ...prev, collectionPointFee: parseInt(e.target.value) || 0 }))}
              onBlur={() => handleSave("collectionPointFee")}
              style={{
                padding: "8px 12px",
                border: "1px solid #e5e5e5",
                borderRadius: "6px",
                fontSize: "14px",
                width: "120px",
              }}
            />
            <span style={{ color: "#666" }}>DA</span>
          </div>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row__label">Estimated Delivery Days</div>
            <div className="settings-row__description">
              Used to calculate the expected delivery date on new orders.
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <input
              type="number"
              min="1"
              value={settings.estimatedDeliveryDays}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  estimatedDeliveryDays: parseInt(e.target.value, 10) || 1,
                }))
              }
              onBlur={handleDeliverySettingsSave}
              style={{
                padding: "8px 12px",
                border: "1px solid #e5e5e5",
                borderRadius: "6px",
                fontSize: "14px",
                width: "120px",
              }}
            />
            <span style={{ color: "#666" }}>days</span>
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h3 className="settings-section__title">
          <IoSettingsOutline /> Platform Features
        </h3>
        
        <div className="settings-row">
          <div>
            <div className="settings-row__label">Enable Eva Chatbot</div>
            <div className="settings-row__description">Allow customers to chat with Eva assistant</div>
          </div>
          <label className="toggle">
            <input
              type="checkbox"
              checked={featureFlags.chatbot}
              onChange={() => handleFeatureToggle("chatbot")}
            />
            <span className="toggle__slider"></span>
          </label>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-row__label">
              <IoSparklesOutline style={{ marginRight: 8, verticalAlign: "middle" }} />
              Enable AR Experiences
            </div>
            <div className="settings-row__description">
              Controls customer immersive previews and AR upload endpoints.
            </div>
          </div>
          <label className="toggle">
            <input
              type="checkbox"
              checked={featureFlags.ar}
              onChange={() => handleFeatureToggle("ar")}
            />
            <span className="toggle__slider"></span>
          </label>
        </div>
      </div>
    </div>
  );
}

export default AdminSettings;
