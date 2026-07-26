import { useEffect, useState, useRef } from "react";
import { IoAddOutline, IoCloseOutline, IoPencilOutline, IoSearchOutline, IoTrashOutline, IoCloudUploadOutline } from "react-icons/io5";
import { createProduct, deleteProduct, getCategories, getCollections, getProducts, updateProduct, uploadProductImage } from "../../api/productsService";
import { AR_PRIMARY, getArPrimaryModeFromProduct } from "../../utils/arPrimaryMode";

const defaultForm = {
  name: { en: "", ar: "", fr: "" },
  description: { en: "", ar: "", fr: "" },
  price: "",
  compareAtPrice: "",
  categoryId: "",
  collectionIds: [],
  images: [],
  dressingRoomImage: "",
  dressingRoomAssetType: "auto_fit_cutout",
  dressingRoomOverlayImage: "",
  dressingRoomUpperImage: "",
  dressingRoomLowerImage: "",
  dressingRoomAccessoryImage: "",
  dressingRoomLayer: "auto",
  dressingRoomTop: "",
  dressingRoomLeft: "",
  dressingRoomWidth: "",
  dressingRoomScale: "",
  sizes: [],
  colors: [],
  stock: "",
  isFeatured: false,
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

const DRESSING_ROOM_LAYER_OPTIONS = [
  { value: "auto", label: "Auto" },
  { value: "dresses", label: "Full outfit / Suit / Dress" },
  { value: "tops", label: "Top" },
  { value: "jackets", label: "Jacket / Outerwear" },
  { value: "bottoms", label: "Bottom" },
  { value: "shoes", label: "Shoes" },
  { value: "bags", label: "Bag" },
  { value: "accessories", label: "Accessory / Head" },
];

const DRESSING_ROOM_ASSET_TYPE_OPTIONS = [
  { value: "auto_fit_cutout", label: "Auto-fit cutout" },
  { value: "aligned_full_stage_overlay", label: "Aligned full-stage overlay" },
  { value: "multi_part_outfit", label: "Multi-part outfit" },
];

function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  const cutoutFileInputRef = useRef(null);
  const uploadPromiseRef = useRef(null);
  const uploadInProgressRef = useRef(false);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [productsData, categoriesData, collectionsData] = await Promise.all([
        getProducts(),
        getCategories(),
        getCollections(),
      ]);
      setProducts(productsData);
      setCategories(categoriesData);
      setCollections(collectionsData || []);
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingId(null);
    setForm(defaultForm);
    setShowModal(true);
  };

  const handleEdit = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name || { en: "", ar: "", fr: "" },
      description: product.description || { en: "", ar: "", fr: "" },
      price: product.price ?? "",
      compareAtPrice: product.compareAtPrice ?? "",
      categoryId: product.categoryId || "",
      collectionIds: product.collections?.map(c => c.id) || [],
      images: product.images || [],
      dressingRoomImage: product.dressingRoomImage || "",
      dressingRoomAssetType: product.dressingRoomAssetType || "auto_fit_cutout",
      dressingRoomOverlayImage: product.dressingRoomOverlayImage || "",
      dressingRoomUpperImage: product.dressingRoomUpperImage || "",
      dressingRoomLowerImage: product.dressingRoomLowerImage || "",
      dressingRoomAccessoryImage: product.dressingRoomAccessoryImage || "",
      dressingRoomLayer: product.dressingRoomLayer || "auto",
      dressingRoomTop:
        product.dressingRoomPosition?.top !== undefined && product.dressingRoomPosition?.top !== null
          ? String(product.dressingRoomPosition.top)
          : "",
      dressingRoomLeft:
        product.dressingRoomPosition?.left !== undefined && product.dressingRoomPosition?.left !== null
          ? String(product.dressingRoomPosition.left)
          : "",
      dressingRoomWidth:
        product.dressingRoomPosition?.width !== undefined && product.dressingRoomPosition?.width !== null
          ? String(product.dressingRoomPosition.width)
          : "",
      dressingRoomScale:
        product.dressingRoomScale !== undefined && product.dressingRoomScale !== null
          ? String(product.dressingRoomScale)
          : "",
      sizes: product.sizes || [],
      colors: product.colors || [],
      stock: product.stock ?? 0,
      isFeatured: product.isFeatured || false,
      arPrimaryMode: getArPrimaryModeFromProduct(product),
      arLevel: product.arLevel || "none",
      has3DModel: Boolean(product.has3DModel),
      modelUrl: product.modelUrl || "",
      aiTryOnEnabled: Boolean(product.aiTryOnEnabled),
      aiTryOnProvider: product.aiTryOnProvider || "fashn",
      aiTryOnEndpoint: product.aiTryOnEndpoint || "/api/ai-try-on",
      realtimeMode: product.realtimeMode || "none",
      realtimeProvider: product.realtimeProvider || "MyWebAR",
      realtimeEmbedUrl: product.realtimeEmbedUrl || "",
      realtimeLaunchUrl: product.realtimeLaunchUrl || "",
      realtimeAssetId: product.realtimeAssetId || "",
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) return;
    try {
      const result = await deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      if (result?.softDeleted) {
        alert("Product archived because it already has order history.");
      }
    } catch (error) {
      console.error("Failed to delete product:", error);
      alert(error?.response?.data?.error || "Failed to delete product");
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (uploadPromiseRef.current) {
        await uploadPromiseRef.current;
      }

      // Always send arPrimaryMode on create/update so backend AR normalization always runs.
      const arPrimaryMode = form.arPrimaryMode ?? AR_PRIMARY.OFF;
      const isArProduct = arPrimaryMode !== AR_PRIMARY.OFF;
      const dressingRoomPosition = {};
      if (form.dressingRoomTop !== "") dressingRoomPosition.top = Number(form.dressingRoomTop);
      if (form.dressingRoomLeft !== "") dressingRoomPosition.left = Number(form.dressingRoomLeft);
      if (form.dressingRoomWidth !== "") dressingRoomPosition.width = Number(form.dressingRoomWidth);
      const productData = {
        name: form.name,
        description: form.description,
        price: parseInt(form.price) || 0,
        compareAtPrice: form.compareAtPrice ? parseInt(form.compareAtPrice) : null,
        categoryId: form.categoryId || null,
        collectionIds: form.collectionIds || [],
        images: form.images,
        dressingRoomImage: form.dressingRoomImage || null,
        dressingRoomAssetType: form.dressingRoomAssetType || "auto_fit_cutout",
        dressingRoomOverlayImage: form.dressingRoomOverlayImage || null,
        dressingRoomUpperImage: form.dressingRoomUpperImage || null,
        dressingRoomLowerImage: form.dressingRoomLowerImage || null,
        dressingRoomAccessoryImage: form.dressingRoomAccessoryImage || null,
        dressingRoomLayer: form.dressingRoomLayer === "auto" ? null : form.dressingRoomLayer,
        dressingRoomPosition: Object.keys(dressingRoomPosition).length ? dressingRoomPosition : null,
        dressingRoomScale:
          form.dressingRoomScale === "" ? null : Number(form.dressingRoomScale),
        sizes: form.sizes,
        colors: form.colors,
        stock: parseInt(form.stock) || 0,
        isFeatured: form.isFeatured,
        arPrimaryMode,
        arLevel: isArProduct ? "basic" : "none",
        has3DModel: isArProduct ? Boolean(form.has3DModel || form.modelUrl) : false,
        modelUrl: isArProduct ? form.modelUrl || null : null,
        aiTryOnEnabled: arPrimaryMode === AR_PRIMARY.AI,
        aiTryOnProvider: arPrimaryMode === AR_PRIMARY.AI ? form.aiTryOnProvider || "fashn" : null,
        aiTryOnEndpoint: arPrimaryMode === AR_PRIMARY.AI ? form.aiTryOnEndpoint || "/api/ai-try-on" : null,
        realtimeMode:
          arPrimaryMode === AR_PRIMARY.VIRTUAL ? form.realtimeMode || "space" : "none",
        realtimeProvider:
          arPrimaryMode === AR_PRIMARY.VIRTUAL && form.realtimeMode && form.realtimeMode !== "none"
            ? form.realtimeProvider || "MyWebAR"
            : null,
        realtimeEmbedUrl:
          arPrimaryMode === AR_PRIMARY.VIRTUAL && form.realtimeMode && form.realtimeMode !== "none"
            ? form.realtimeEmbedUrl || null
            : null,
        realtimeLaunchUrl:
          arPrimaryMode === AR_PRIMARY.VIRTUAL && form.realtimeMode && form.realtimeMode !== "none"
            ? form.realtimeLaunchUrl || null
            : null,
        realtimeAssetId:
          arPrimaryMode === AR_PRIMARY.VIRTUAL && form.realtimeMode && form.realtimeMode !== "none"
            ? form.realtimeAssetId || null
            : null,
        slug: editingId
          ? products.find((p) => p.id === editingId)?.slug
          : form.name.en.toLowerCase().replace(/\s+/g, "-"),
      };

      if (editingId) {
        const updated = await updateProduct(editingId, productData);
        setProducts((prev) => prev.map((p) => (p.id === editingId ? updated : p)));
      } else {
        const created = await createProduct(productData);
        setProducts((prev) => [...prev, created]);
      }
      setShowModal(false);
    } catch (error) {
      console.error("Failed to save product:", error);
      alert(error?.response?.data?.error || error?.message || "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  const removeImage = (url) => {
    setForm((prev) => ({ ...prev, images: prev.images.filter((i) => i !== url) }));
  };

  const handleImageUpload = (file) => {
    if (!file || !file.type.startsWith("image/")) {
      return Promise.resolve(null);
    }

    const uploadTask = (async () => {
      uploadInProgressRef.current = true;
      setUploading(true);
      try {
        const url = await uploadProductImage(file);
        setForm((prev) => ({ ...prev, images: [...prev.images, url] }));
        return url;
      } catch (error) {
        console.error("Failed to upload image:", error);
        alert(error?.response?.data?.error || error?.message || "Failed to upload image");
        throw error;
      } finally {
        uploadInProgressRef.current = false;
        setUploading(false);
      }
    })();

    uploadPromiseRef.current = uploadTask.finally(() => {
      uploadPromiseRef.current = null;
    });

    return uploadPromiseRef.current;
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) {
      handleImageUpload(file).catch(() => {});
    }
  };

  const handleCutoutUpload = async (file) => {
    if (!file || !file.type.startsWith("image/")) {
      return;
    }

    const uploadTask = (async () => {
      setUploading(true);
      try {
        const url = await uploadProductImage(file);
        setForm((prev) => ({ ...prev, dressingRoomImage: url }));
        return url;
      } catch (error) {
        console.error("Failed to upload dressing room image:", error);
        alert(error?.response?.data?.error || error?.message || "Failed to upload cutout image");
        throw error;
      } finally {
        setUploading(false);
      }
    })();

    uploadPromiseRef.current = uploadTask.finally(() => {
      uploadPromiseRef.current = null;
    });

    return uploadPromiseRef.current;
  };

  const handleCutoutFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) {
      handleCutoutUpload(file).catch(() => {});
    }
  };

  const handleDressingAssetUpload = async (field, file) => {
    if (!file || !file.type.startsWith("image/")) {
      return;
    }
    const uploadTask = (async () => {
      setUploading(true);
      try {
        const url = await uploadProductImage(file);
        setForm((prev) => ({ ...prev, [field]: url }));
        return url;
      } catch (error) {
        console.error("Failed to upload dressing room asset:", error);
        alert(error?.response?.data?.error || error?.message || "Failed to upload dressing-room asset");
        throw error;
      } finally {
        setUploading(false);
      }
    })();

    uploadPromiseRef.current = uploadTask.finally(() => {
      uploadPromiseRef.current = null;
    });
    return uploadPromiseRef.current;
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleImageUpload(file).catch(() => {});
    }
  };

  const triggerFilePicker = () => {
    if (uploadInProgressRef.current || uploading) {
      return;
    }

    fileInputRef.current?.click();
  };

  const triggerCutoutPicker = () => {
    if (uploadInProgressRef.current || uploading) {
      return;
    }
    cutoutFileInputRef.current?.click();
  };

  const filteredProducts = products.filter(
    (p) =>
      !filter ||
      p.name?.toLowerCase().includes(filter.toLowerCase()) ||
      p.slug?.toLowerCase().includes(filter.toLowerCase())
  );

  const getStockBadgeClass = (stockValue) => {
    if (stockValue <= 0) {
      return "admin-badge admin-badge--danger";
    }

    if (stockValue <= 5) {
      return "admin-badge admin-badge--orange";
    }

    return "admin-badge admin-badge--green";
  };

  const getStockLabel = (stockValue) => {
    if (stockValue <= 0) {
      return "Out of stock";
    }

    if (stockValue <= 5) {
      return `Low stock (${stockValue})`;
    }

    return `In stock (${stockValue})`;
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading products...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Products</h1>
          <p className="admin-page__count">{filteredProducts.length} products</p>
        </div>
        <button type="button" className="admin-btn" onClick={handleAdd}>
          <IoAddOutline />
          <span>Add Product</span>
        </button>
      </header>

      <div className="admin-page__filters">
        <div className="admin-page__search">
          <IoSearchOutline />
          <input
            type="text"
            placeholder="Search products..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
      </div>

      <div className="admin-table">
        <table>
          <thead>
            <tr>
              <th>Image</th>
              <th>Name</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Featured</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.map((product) => (
              <tr key={product.id}>
                <td>
                  <img
                    src={product.image || "/images/placeholder.jpg"}
                    alt={product.name}
                    className="admin-table__image"
                  />
                </td>
                <td>
                  <strong>{product.name}</strong>
                  <br />
                  <small>{product.slug}</small>
                </td>
                <td>{product.price?.toLocaleString()} DA</td>
                <td>
                  <span className={getStockBadgeClass(product.stock || 0)}>
                    {getStockLabel(product.stock || 0)}
                  </span>
                </td>
                <td>
                  {product.isFeatured && (
                    <span className="admin-badge admin-badge--green">Featured</span>
                  )}
                </td>
                <td>
                  <div className="admin-table__actions">
                    <button
                      type="button"
                      className="admin-btn admin-btn--small"
                      onClick={() => handleEdit(product)}
                    >
                      <IoPencilOutline />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--danger admin-btn--small"
                      onClick={() => handleDelete(product.id)}
                    >
                      <IoTrashOutline />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredProducts.length === 0 && (
          <div className="admin-table__empty">No products found</div>
        )}
      </div>

      {showModal && (
        <div className="admin-modal">
          <div className="admin-modal__backdrop" onClick={() => setShowModal(false)} />
          <div className="admin-modal__content">
            <div className="admin-modal__header">
              <h2>{editingId ? "Edit Product" : "Add Product"}</h2>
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
                    <span>Name (English)</span>
                    <input
                      type="text"
                      value={form.name.en}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          name: { ...prev.name, en: e.target.value },
                        }))
                      }
                    />
                  </label>
                </div>

                <div className="admin-form__row">
                  <label>
                    <span>Description (English)</span>
                    <textarea
                      value={form.description.en}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          description: { ...prev.description, en: e.target.value },
                        }))
                      }
                      rows={3}
                    />
                  </label>
                </div>

                <div className="admin-form__row admin-form__row--half">
                  <label>
                    <span>Price (DA)</span>
                    <input
                      type="number"
                      value={form.price}
                      onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
                    />
                  </label>
                  <label>
                    <span>Compare Price (DA)</span>
                    <input
                      type="number"
                      value={form.compareAtPrice}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, compareAtPrice: e.target.value }))
                      }
                    />
                  </label>
                </div>

                <div className="admin-form__row admin-form__row--half">
                  <label>
                    <span>Stock</span>
                    <input
                      type="number"
                      min="0"
                      value={form.stock}
                      onChange={(e) => setForm((prev) => ({ ...prev, stock: e.target.value }))}
                    />
                  </label>
                  <label>
                    <span>Category</span>
                    <select
                      value={form.categoryId}
                      onChange={(e) => setForm((prev) => ({ ...prev, categoryId: e.target.value }))}
                    >
                      <option value="">Select category</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {collections.length > 0 && (
                  <div className="admin-form__row">
                    <label>Collections</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                      {collections.map((col) => (
                        <label key={col.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={form.collectionIds?.includes(col.id) || false}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setForm((prev) => ({ ...prev, collectionIds: [...(prev.collectionIds || []), col.id] }));
                              } else {
                                setForm((prev) => ({ ...prev, collectionIds: (prev.collectionIds || []).filter((id) => id !== col.id) }));
                              }
                            }}
                          />
                          <span>{typeof col.name === 'object' ? col.name.en || col.name.ar || col.name.fr : col.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <div className="admin-form__row">
                  <label>
                    <span>Images</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      disabled={uploading}
                      style={{ display: "none" }}
                    />
                    <div className="admin-form__images">
                      {form.images.map((url, idx) => (
                        <div key={idx} className="admin-form__image-item">
                          <img src={url} alt="" />
                          <button type="button" onClick={() => removeImage(url)}>
                            <IoCloseOutline />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div
                      className={`admin-form__upload ${dragActive ? "is-dragging" : ""}`}
                      onClick={triggerFilePicker}
                      onDragEnter={handleDrag}
                      onDragLeave={handleDrag}
                      onDragOver={handleDrag}
                      onDrop={handleDrop}
                    >
                      <div className="admin-form__upload-icon">
                        <IoCloudUploadOutline />
                      </div>
                      <div className="admin-form__upload-text">
                        {uploading ? "Uploading..." : "Click or drag to upload"}
                        <small>JPG, PNG - 800x800 recommended</small>
                      </div>
                    </div>
                  </label>
                </div>

                <div className="admin-form__row">
                  <label>
                    <span>Dressing Room Image / Transparent Cutout</span>
                    <small>
                      This transparent image is used only in the Dressing Room. It will not appear on the public product page.
                    </small>
                    <input
                      ref={cutoutFileInputRef}
                      type="file"
                      accept="image/png,image/webp,image/*"
                      onChange={handleCutoutFileChange}
                      disabled={uploading}
                      style={{ display: "none" }}
                    />
                    {form.dressingRoomImage ? (
                      <div className="admin-form__images">
                        <div className="admin-form__image-item">
                          <img src={form.dressingRoomImage} alt="Dressing room cutout" />
                          <button
                            type="button"
                            onClick={() => setForm((prev) => ({ ...prev, dressingRoomImage: "" }))}
                          >
                            <IoCloseOutline />
                          </button>
                        </div>
                      </div>
                    ) : null}
                    <button
                      type="button"
                      className="admin-btn admin-btn--ghost admin-btn--small"
                      onClick={triggerCutoutPicker}
                      disabled={uploading}
                    >
                      <IoCloudUploadOutline />
                      <span>
                        {uploading ? "Uploading..." : form.dressingRoomImage ? "Replace Cutout Image" : "Upload Cutout Image"}
                      </span>
                    </button>
                  </label>
                </div>

                <div className="admin-form__row admin-form__row--half">
                  <label>
                    <span>Dressing Room Asset Type</span>
                    <select
                      value={form.dressingRoomAssetType}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, dressingRoomAssetType: event.target.value }))
                      }
                    >
                      {DRESSING_ROOM_ASSET_TYPE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>Layer / Body Area</span>
                    <select
                      value={form.dressingRoomLayer}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, dressingRoomLayer: event.target.value }))
                      }
                    >
                      {DRESSING_ROOM_LAYER_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="admin-form__row admin-form__row--half">
                  <label>
                    <span>Top %</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={form.dressingRoomTop}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, dressingRoomTop: event.target.value }))
                      }
                      placeholder="Auto"
                    />
                  </label>
                  <label>
                    <span>Left %</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={form.dressingRoomLeft}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, dressingRoomLeft: event.target.value }))
                      }
                      placeholder="Auto"
                    />
                  </label>
                </div>

                <div className="admin-form__row admin-form__row--half">
                  <label>
                    <span>Width %</span>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={form.dressingRoomWidth}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, dressingRoomWidth: event.target.value }))
                      }
                      placeholder="Auto"
                    />
                  </label>
                  <label>
                    <span>Scale</span>
                    <input
                      type="number"
                      min="0.2"
                      max="5"
                      step="0.05"
                      value={form.dressingRoomScale}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, dressingRoomScale: event.target.value }))
                      }
                      placeholder="Auto"
                    />
                  </label>
                </div>

                <div className="admin-form__notice">
                  <strong>Advanced Fit Controls</strong>
                  <span>Leave empty to use automatic placement based on category.</span>
                </div>

                {form.dressingRoomAssetType === "aligned_full_stage_overlay" ? (
                  <div className="admin-form__row">
                    <label>
                      <span>Aligned Full-Stage Overlay (transparent PNG/WebP)</span>
                      <small>Designed for the exact avatar stage. Rendered edge-to-edge in Dressing Room.</small>
                      {form.dressingRoomOverlayImage ? (
                        <div className="admin-form__images">
                          <div className="admin-form__image-item">
                            <img src={form.dressingRoomOverlayImage} alt="Full stage overlay" />
                            <button
                              type="button"
                              onClick={() => setForm((prev) => ({ ...prev, dressingRoomOverlayImage: "" }))}
                            >
                              <IoCloseOutline />
                            </button>
                          </div>
                        </div>
                      ) : null}
                      <input
                        type="file"
                        accept="image/png,image/webp,image/*"
                        disabled={uploading}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = "";
                          if (file) {
                            handleDressingAssetUpload("dressingRoomOverlayImage", file).catch(() => {});
                          }
                        }}
                      />
                    </label>
                  </div>
                ) : null}

                {form.dressingRoomAssetType === "multi_part_outfit" ? (
                  <div className="admin-form__row admin-form__row--half">
                    <label>
                      <span>Upper Layer (jacket/top)</span>
                      {form.dressingRoomUpperImage ? (
                        <div className="admin-form__images">
                          <div className="admin-form__image-item">
                            <img src={form.dressingRoomUpperImage} alt="Upper layer" />
                            <button
                              type="button"
                              onClick={() => setForm((prev) => ({ ...prev, dressingRoomUpperImage: "" }))}
                            >
                              <IoCloseOutline />
                            </button>
                          </div>
                        </div>
                      ) : null}
                      <input
                        type="file"
                        accept="image/png,image/webp,image/*"
                        disabled={uploading}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = "";
                          if (file) {
                            handleDressingAssetUpload("dressingRoomUpperImage", file).catch(() => {});
                          }
                        }}
                      />
                    </label>
                    <label>
                      <span>Lower Layer (pants/skirt)</span>
                      {form.dressingRoomLowerImage ? (
                        <div className="admin-form__images">
                          <div className="admin-form__image-item">
                            <img src={form.dressingRoomLowerImage} alt="Lower layer" />
                            <button
                              type="button"
                              onClick={() => setForm((prev) => ({ ...prev, dressingRoomLowerImage: "" }))}
                            >
                              <IoCloseOutline />
                            </button>
                          </div>
                        </div>
                      ) : null}
                      <input
                        type="file"
                        accept="image/png,image/webp,image/*"
                        disabled={uploading}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = "";
                          if (file) {
                            handleDressingAssetUpload("dressingRoomLowerImage", file).catch(() => {});
                          }
                        }}
                      />
                    </label>
                    <label>
                      <span>Accessory Layer (optional)</span>
                      {form.dressingRoomAccessoryImage ? (
                        <div className="admin-form__images">
                          <div className="admin-form__image-item">
                            <img src={form.dressingRoomAccessoryImage} alt="Accessory layer" />
                            <button
                              type="button"
                              onClick={() => setForm((prev) => ({ ...prev, dressingRoomAccessoryImage: "" }))}
                            >
                              <IoCloseOutline />
                            </button>
                          </div>
                        </div>
                      ) : null}
                      <input
                        type="file"
                        accept="image/png,image/webp,image/*"
                        disabled={uploading}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = "";
                          if (file) {
                            handleDressingAssetUpload("dressingRoomAccessoryImage", file).catch(() => {});
                          }
                        }}
                      />
                    </label>
                  </div>
                ) : null}

                <div className="admin-form__row">
                  <label className="admin-form__checkbox">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, isFeatured: e.target.checked }))
                      }
                    />
                    <span>Featured Product</span>
                  </label>
                </div>

                <div className="admin-form__row admin-form__row--half">
                  <label>
                    <span>AR experience</span>
                    <select
                      value={form.arPrimaryMode}
                      onChange={(e) => {
                        const v = e.target.value;
                        setForm((prev) => ({
                          ...prev,
                          arPrimaryMode: v,
                          arLevel: v === AR_PRIMARY.OFF ? "none" : "basic",
                          aiTryOnEnabled: v === AR_PRIMARY.AI,
                          realtimeMode:
                            v === AR_PRIMARY.VIRTUAL
                              ? prev.realtimeMode && prev.realtimeMode !== "none"
                                ? prev.realtimeMode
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
                      disabled={form.arPrimaryMode !== AR_PRIMARY.VIRTUAL}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, realtimeMode: e.target.value }))
                      }
                    >
                      <option value="none">None (pick below)</option>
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
                      disabled={form.arPrimaryMode === AR_PRIMARY.OFF}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, has3DModel: e.target.checked }))
                      }
                    />
                    <span>Optional 3D model</span>
                  </label>
                </div>

                <div className="admin-form__row">
                  <label>
                    <span>3D Model URL</span>
                    <input
                      type="url"
                      value={form.modelUrl}
                      disabled={form.arPrimaryMode === AR_PRIMARY.OFF}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, modelUrl: e.target.value }))
                      }
                      placeholder="https://example.com/model.glb"
                    />
                  </label>
                </div>

                <div className="admin-form__row admin-form__row--half">
                  <label>
                    <span>AI Provider</span>
                    <input
                      type="text"
                      value={form.aiTryOnProvider}
                      disabled={form.arPrimaryMode !== AR_PRIMARY.AI}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, aiTryOnProvider: e.target.value }))
                      }
                      placeholder="fashn"
                    />
                  </label>
                  <label>
                    <span>AI Endpoint</span>
                    <input
                      type="text"
                      value={form.aiTryOnEndpoint}
                      disabled={form.arPrimaryMode !== AR_PRIMARY.AI}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, aiTryOnEndpoint: e.target.value }))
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
                      disabled={form.arPrimaryMode !== AR_PRIMARY.VIRTUAL}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, realtimeProvider: e.target.value }))
                      }
                      placeholder="MyWebAR"
                    />
                  </label>
                  <label>
                    <span>Realtime Asset ID</span>
                    <input
                      type="text"
                      value={form.realtimeAssetId}
                      disabled={form.arPrimaryMode !== AR_PRIMARY.VIRTUAL}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, realtimeAssetId: e.target.value }))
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
                      disabled={form.arPrimaryMode !== AR_PRIMARY.VIRTUAL}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, realtimeEmbedUrl: e.target.value }))
                      }
                      placeholder="https://example.com/embed"
                    />
                  </label>
                </div>

                <div className="admin-form__row">
                  <label>
                    <span>Realtime Launch URL</span>
                    <input
                      type="url"
                      value={form.realtimeLaunchUrl}
                      disabled={form.arPrimaryMode !== AR_PRIMARY.VIRTUAL}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, realtimeLaunchUrl: e.target.value }))
                      }
                      placeholder="https://example.com/launch"
                    />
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
              <button
                type="button"
                className="admin-btn"
                onClick={handleSave}
                disabled={saving || uploading}
              >
                {saving ? "Saving..." : uploading ? "Uploading..." : "Save Product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminProducts;
