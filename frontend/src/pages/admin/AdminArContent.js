import { useEffect, useMemo, useRef, useState } from "react";
import {
  IoBarChartOutline,
  IoCloudUploadOutline,
  IoDownloadOutline,
  IoLayersOutline,
  IoSparklesOutline,
} from "react-icons/io5";
import {
  exportArAssetsCsv,
  getProducts,
  updateProductArContent,
  upload3DModelFile,
} from "../../api/productsService";
import ModelViewerPreview from "../../components/ModelViewerPreview";
import useFeatureFlags from "../../hooks/useFeatureFlags";
import { AR_PRIMARY, getArPrimaryModeFromProduct } from "../../utils/arPrimaryMode";

const MAX_MODEL_UPLOAD_BYTES = 20 * 1024 * 1024;
const SUPPORTED_MODEL_EXTENSIONS = [".glb", ".gltf"];

const defaultForm = {
  arPrimaryMode: AR_PRIMARY.OFF,
  arLevel: "none",
  has3DModel: false,
  modelUrl: "",
  aiTryOnEnabled: false,
  aiTryOnProvider: "fashn",
  aiTryOnEndpoint: "/api/ai-try-on",
  realtimeMode: "none",
  realtimeProvider: "MyWebAR",
  realtimeEmbedUrl: "",
  realtimeLaunchUrl: "",
  realtimeAssetId: "",
};

const getArBadgeLabel = (product) => {
  if (!product || product.arLevel === "none" || product.arPrimaryMode === "off") {
    return "No AR";
  }
  if (product.arPrimaryMode === "incomplete") {
    return "AR (incomplete)";
  }
  if (product.arPrimaryMode === AR_PRIMARY.AI || product.aiTryOnEnabled) {
    return "AI try-on";
  }
  if (product.arPrimaryMode === AR_PRIMARY.VIRTUAL || (product.realtimeMode && product.realtimeMode !== "none")) {
    return product.realtimeMode === "space" ? "Virtual • See in space" : "Virtual try-on";
  }
  return "With AR";
};

function AdminArContent() {
  const { isFeatureEnabled } = useFeatureFlags();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const fileInputRef = useRef(null);
  const arEnabled = isFeatureEnabled("ar");

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const data = await getProducts({ limit: 100 });
        setProducts(data);
        setSelectedProductId((previous) => previous || data[0]?.id || null);
      } catch (error) {
        console.error("Failed to load products for AR content:", error);
        setFeedback({ type: "error", text: "Unable to load products right now." });
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    const searchValue = filter.trim().toLowerCase();
    if (!searchValue) {
      return products;
    }

    return products.filter((product) => {
      const haystack = [product.title, product.slug, product.category?.title || ""]
        .join(" ")
        .toLowerCase();
      return haystack.includes(searchValue);
    });
  }, [filter, products]);

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === selectedProductId) || null,
    [products, selectedProductId]
  );

  useEffect(() => {
    if (!selectedProduct) {
      setForm(defaultForm);
      return;
    }

    setForm({
      arPrimaryMode: getArPrimaryModeFromProduct(selectedProduct),
      arLevel: selectedProduct.arLevel || "none",
      has3DModel: Boolean(selectedProduct.has3DModel),
      modelUrl: selectedProduct.modelUrl || "",
      aiTryOnEnabled: Boolean(selectedProduct.aiTryOnEnabled),
      aiTryOnProvider: selectedProduct.aiTryOnProvider || "fashn",
      aiTryOnEndpoint: selectedProduct.aiTryOnEndpoint || "/api/ai-try-on",
      realtimeMode: selectedProduct.realtimeMode || "none",
      realtimeProvider: selectedProduct.realtimeProvider || "MyWebAR",
      realtimeEmbedUrl: selectedProduct.realtimeEmbedUrl || "",
      realtimeLaunchUrl: selectedProduct.realtimeLaunchUrl || "",
      realtimeAssetId: selectedProduct.realtimeAssetId || "",
    });
    setFeedback({ type: "", text: "" });
  }, [selectedProduct]);

  const handleUploadModel = async (event) => {
    if (!arEnabled) {
      return;
    }

    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const normalizedName = file.name.toLowerCase();
    const hasSupportedExtension = SUPPORTED_MODEL_EXTENSIONS.some((extension) =>
      normalizedName.endsWith(extension)
    );

    if (!hasSupportedExtension) {
      setFeedback({ type: "error", text: "Please upload a .glb or .gltf file." });
      if (event.target) {
        event.target.value = "";
      }
      return;
    }

    if (file.size > MAX_MODEL_UPLOAD_BYTES) {
      setFeedback({ type: "error", text: "3D model files must be 20 MB or smaller." });
      if (event.target) {
        event.target.value = "";
      }
      return;
    }

    setUploading(true);
    setFeedback({ type: "", text: "" });

    try {
      const uploaded = await upload3DModelFile(file);
      setForm((previous) => ({
        ...previous,
        has3DModel: true,
        modelUrl: uploaded.url || previous.modelUrl,
      }));
      setFeedback({ type: "success", text: "3D model uploaded successfully." });
    } catch (error) {
      console.error("Failed to upload 3D model:", error);
      setFeedback({ type: "error", text: "Failed to upload 3D model." });
    } finally {
      setUploading(false);
      if (event.target) {
        event.target.value = "";
      }
    }
  };

  const handleExport = async () => {
    setExporting(true);

    try {
      const { blob, filename } = await exportArAssetsCsv();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error("Failed to export AR assets:", error);
      setFeedback({ type: "error", text: "Unable to export AR assets right now." });
    } finally {
      setExporting(false);
    }
  };

  const handleSave = async () => {
    if (!selectedProduct || !arEnabled) {
      return;
    }

    if (form.arPrimaryMode === AR_PRIMARY.VIRTUAL && form.realtimeMode === "none") {
      setFeedback({
        type: "error",
        text: "Virtual try-on requires a realtime mode (See in your space or Virtual try-on).",
      });
      return;
    }

    setSaving(true);
    setFeedback({ type: "", text: "" });

    try {
      // Always send arPrimaryMode so backend AR normalization always runs.
      const arPrimaryMode = form.arPrimaryMode ?? AR_PRIMARY.OFF;
      const arOn = arPrimaryMode !== AR_PRIMARY.OFF;
      const payload = {
        arPrimaryMode,
        arLevel: arOn ? "basic" : "none",
        has3DModel: arOn ? Boolean(form.has3DModel || form.modelUrl) : false,
        modelUrl: arOn ? form.modelUrl || null : null,
        aiTryOnEnabled: arPrimaryMode === AR_PRIMARY.AI,
        aiTryOnProvider: arPrimaryMode === AR_PRIMARY.AI ? form.aiTryOnProvider || "fashn" : null,
        aiTryOnEndpoint: arPrimaryMode === AR_PRIMARY.AI ? form.aiTryOnEndpoint || "/api/ai-try-on" : null,
        realtimeMode: arPrimaryMode === AR_PRIMARY.VIRTUAL ? form.realtimeMode || "space" : "none",
        realtimeProvider:
          arPrimaryMode === AR_PRIMARY.VIRTUAL && form.realtimeMode !== "none"
            ? form.realtimeProvider || "MyWebAR"
            : null,
        realtimeEmbedUrl:
          arPrimaryMode === AR_PRIMARY.VIRTUAL && form.realtimeMode !== "none"
            ? form.realtimeEmbedUrl || null
            : null,
        realtimeLaunchUrl:
          arPrimaryMode === AR_PRIMARY.VIRTUAL && form.realtimeMode !== "none"
            ? form.realtimeLaunchUrl || null
            : null,
        realtimeAssetId:
          arPrimaryMode === AR_PRIMARY.VIRTUAL && form.realtimeMode !== "none"
            ? form.realtimeAssetId || null
            : null,
      };

      const updated = await updateProductArContent(selectedProduct.id, payload);
      setProducts((previous) =>
        previous.map((product) => (product.id === selectedProduct.id ? updated : product))
      );
      setSelectedProductId(updated.id);
      setFeedback({ type: "success", text: "AR content updated successfully." });
    } catch (error) {
      console.error("Failed to save AR content:", error);
      setFeedback({
        type: "error",
        text: error?.response?.data?.error || "Unable to save AR content.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading AR content workspace...</div>
      </div>
    );
  }

  return (
    <div className="admin-page admin-page--split">
      <aside className="admin-page__list admin-ar__list">
        <div className="admin-page__header admin-page__header--stacked">
          <div>
            <h1>AR Content</h1>
            <p className="admin-page__count">Manage 3D models, AI try-on, and realtime AR links.</p>
          </div>
          <button type="button" className="admin-btn admin-btn--ghost" onClick={handleExport} disabled={exporting}>
            <IoDownloadOutline />
            <span>{exporting ? "Exporting..." : "Export AR CSV"}</span>
          </button>
        </div>

        <div className="admin-page__search">
          <IoLayersOutline />
          <input
            type="text"
            placeholder="Search products..."
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
        </div>

        <div className="admin-ar__product-list">
          {filteredProducts.map((product) => (
            <button
              key={product.id}
              type="button"
              className={`admin-ar__product-card ${
                selectedProductId === product.id ? "is-active" : ""
              }`.trim()}
              onClick={() => setSelectedProductId(product.id)}
            >
              <img
                src={product.image || "/images/placeholder.jpg"}
                alt={product.title}
                className="admin-ar__product-image"
              />
              <div className="admin-ar__product-copy">
                <strong>{product.title}</strong>
                <span>{product.category?.title || "Product"}</span>
                <em>{getArBadgeLabel(product)}</em>
              </div>
            </button>
          ))}
          {!filteredProducts.length ? (
            <div className="admin-table__empty">No matching products found.</div>
          ) : null}
        </div>
      </aside>

      <section className="admin-page__detail admin-ar__detail">
        {selectedProduct ? (
          <>
            <div className="admin-ar__hero">
              <div>
                <p className="admin-ar__eyebrow">AR / 3D workspace</p>
                <h2>{selectedProduct.title}</h2>
                <p>
                  Control the product’s 3D model, AI try-on setup, and realtime AR launch
                  experience without touching catalogue basics.
                </p>
              </div>
              <div className="admin-ar__hero-badges">
                <span className="admin-badge admin-badge--blue">{getArBadgeLabel(selectedProduct)}</span>
                {form.modelUrl ? <span className="admin-badge admin-badge--green">Model ready</span> : null}
              </div>
            </div>

            {feedback.text ? (
              <p className={`admin-feedback admin-feedback--${feedback.type}`}>{feedback.text}</p>
            ) : null}

            {!arEnabled ? (
              <p className="admin-feedback admin-feedback--warning">
                AR is currently disabled in platform settings. Uploads and AR content updates are temporarily locked.
              </p>
            ) : null}

            <div className="admin-form admin-ar__form">
              <div className="admin-form__row admin-form__row--half">
                <label>
                  <span>AR experience</span>
                  <select
                    value={form.arPrimaryMode}
                    disabled={!arEnabled}
                    onChange={(event) => {
                      const v = event.target.value;
                      setForm((previous) => ({
                        ...previous,
                        arPrimaryMode: v,
                        arLevel: v === AR_PRIMARY.OFF ? "none" : "basic",
                        aiTryOnEnabled: v === AR_PRIMARY.AI,
                        realtimeMode:
                          v === AR_PRIMARY.VIRTUAL
                            ? previous.realtimeMode && previous.realtimeMode !== "none"
                              ? previous.realtimeMode
                              : "space"
                            : "none",
                      }));
                    }}
                  >
                    <option value={AR_PRIMARY.OFF}>No AR</option>
                    <option value={AR_PRIMARY.AI}>AI try-on</option>
                    <option value={AR_PRIMARY.VIRTUAL}>Virtual try-on (MyWebAR)</option>
                  </select>
                </label>

                <label>
                  <span>Realtime sub-mode</span>
                  <select
                    value={form.realtimeMode}
                    disabled={!arEnabled || form.arPrimaryMode !== AR_PRIMARY.VIRTUAL}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, realtimeMode: event.target.value }))
                    }
                  >
                    <option value="none">None (invalid — pick below)</option>
                    <option value="space">See in your space</option>
                    <option value="virtual_try_on">Virtual try-on (camera)</option>
                  </select>
                </label>
              </div>

              <div className="admin-form__row admin-form__row--half">
                <label className="admin-form__checkbox">
                  <input
                    type="checkbox"
                    checked={form.has3DModel}
                    disabled={!arEnabled || form.arPrimaryMode === AR_PRIMARY.OFF}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, has3DModel: event.target.checked }))
                    }
                  />
                  <span>Optional 3D model</span>
                </label>
                <p className="admin-ar__helper" style={{ margin: 0, alignSelf: "end" }}>
                  3D is optional for AI and virtual try-on. No “3D only” state.
                </p>
              </div>

              <div className="admin-form__row">
                <label>
                  <span>3D Model URL</span>
                  <input
                    type="url"
                    value={form.modelUrl}
                    disabled={!arEnabled || form.arPrimaryMode === AR_PRIMARY.OFF}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, modelUrl: event.target.value }))
                    }
                    placeholder="https://example.com/model.glb"
                  />
                </label>
              </div>

              <div className="admin-ar__upload-row">
                <button
                  type="button"
                  className="admin-btn"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={!arEnabled || uploading}
                >
                  <IoCloudUploadOutline />
                  <span>{uploading ? "Uploading model..." : "Upload .glb / .gltf"}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
                  className="admin-ar__file-input"
                  onChange={handleUploadModel}
                />
                <p className="admin-ar__helper">
                  Use direct uploads for Cloudinary-backed models or paste an existing CDN URL above. Accepted formats:
                  .glb / .gltf, up to 20 MB.
                </p>
              </div>

              {form.modelUrl ? (
                <div className="admin-ar__preview">
                  <div className="admin-ar__preview-head">
                    <h3>3D Preview</h3>
                    <span>Validated with model-viewer</span>
                  </div>
                  <ModelViewerPreview
                    modelUrl={form.modelUrl}
                    productId={selectedProduct.id}
                    productTitle={selectedProduct.title}
                  />
                </div>
              ) : null}

              <div className="admin-form__row admin-form__row--half">
                <label>
                  <span>AI Provider</span>
                  <input
                  type="text"
                    value={form.aiTryOnProvider}
                    disabled={!arEnabled || form.arPrimaryMode !== AR_PRIMARY.AI}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, aiTryOnProvider: event.target.value }))
                    }
                    placeholder="Gemini"
                  />
                </label>
                <label>
                  <span>AI Endpoint</span>
                  <input
                  type="text"
                    value={form.aiTryOnEndpoint}
                    disabled={!arEnabled || form.arPrimaryMode !== AR_PRIMARY.AI}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, aiTryOnEndpoint: event.target.value }))
                    }
                    placeholder="/api/ai-try-on"
                  />
                </label>
              </div>

              <div className="admin-form__row admin-form__row--half">
                <label>
                  <span>Realtime Provider</span>
                  <input
                  type="text"
                    value={form.realtimeProvider}
                    disabled={!arEnabled || form.arPrimaryMode !== AR_PRIMARY.VIRTUAL}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, realtimeProvider: event.target.value }))
                    }
                    placeholder="MyWebAR"
                  />
                </label>
                <label>
                  <span>Realtime Asset ID</span>
                  <input
                  type="text"
                    value={form.realtimeAssetId}
                    disabled={!arEnabled || form.arPrimaryMode !== AR_PRIMARY.VIRTUAL}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, realtimeAssetId: event.target.value }))
                    }
                    placeholder="Optional asset id"
                  />
                </label>
              </div>

              <div className="admin-form__row">
                <label>
                  <span>Realtime Embed URL</span>
                  <input
                  type="url"
                    value={form.realtimeEmbedUrl}
                    disabled={!arEnabled || form.arPrimaryMode !== AR_PRIMARY.VIRTUAL}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, realtimeEmbedUrl: event.target.value }))
                    }
                    placeholder="https://example.com/embed"
                  />
                </label>
              </div>
              <p className="admin-ar__helper">
                For MyWebAR realtime AR, paste the embed URL here, for example
                {" "}
                <code>https://mywebar.com/pi/879765</code>.
              </p>

              <div className="admin-form__row">
                <label>
                  <span>Realtime Launch URL</span>
                  <input
                  type="url"
                    value={form.realtimeLaunchUrl}
                    disabled={!arEnabled || form.arPrimaryMode !== AR_PRIMARY.VIRTUAL}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, realtimeLaunchUrl: event.target.value }))
                    }
                    placeholder="https://example.com/launch"
                  />
                </label>
              </div>

              <div className="admin-ar__actions">
                <a href="/admin/ar-analytics" className="admin-btn admin-btn--ghost">
                  <IoBarChartOutline />
                  <span>View AR Analytics</span>
                </a>
                <button
                  type="button"
                  className="admin-btn"
                  onClick={handleSave}
                  disabled={!arEnabled || saving}
                >
                  <IoSparklesOutline />
                  <span>{saving ? "Saving..." : "Save AR Content"}</span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="admin-table__empty">Select a product to manage AR content.</div>
        )}
      </section>
    </div>
  );
}

export default AdminArContent;
