import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  IoAddOutline,
  IoCloseOutline,
  IoCloudUploadOutline,
  IoPencilOutline,
  IoSearchOutline,
  IoTrashOutline,
} from "react-icons/io5";
import {
  createProduct,
  deleteProduct,
  getCategories,
  getCollections,
  getProducts,
  updateProduct,
  uploadProductImage,
} from "../../api/productsService";

const createEmptyVariant = () => ({
  id: null,
  sku: "",
  size: "",
  color: "",
  price: "",
  stock: "",
  images: [],
  attributesText: "{}",
});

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
  status: "draft",
  metaTitle: "",
  metaDescription: "",
  isFeatured: false,
  variants: [],
};

const productStatuses = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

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

const getStatusBadgeClass = (status) => {
  if (status === "archived") {
    return "admin-badge admin-badge--danger";
  }

  if (status === "draft") {
    return "admin-badge admin-badge--orange";
  }

  return "admin-badge admin-badge--green";
};

const normalizeVariantForForm = (variant) => ({
  id: variant?.id || null,
  sku: variant?.sku || "",
  size: variant?.size || "",
  color: variant?.color || "",
  price:
    variant?.price !== undefined && variant?.price !== null ? String(variant.price) : "",
  stock:
    variant?.stock !== undefined && variant?.stock !== null ? String(variant.stock) : "",
  images: Array.isArray(variant?.images) ? variant.images : [],
  attributesText: JSON.stringify(variant?.attributes || {}, null, 2),
});

const parseCommaSeparatedList = (value = "") =>
  String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

function CatalogueProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [sizesInput, setSizesInput] = useState("");
  const [colorsInput, setColorsInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadTarget, setUploadTarget] = useState(null);
  const [formError, setFormError] = useState("");
  const fileInputRef = useRef(null);
  const cutoutFileInputRef = useRef(null);
  const uploadPromiseRef = useRef(null);
  const uploadTargetRef = useRef(null);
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
    setSizesInput("");
    setColorsInput("");
    setFormError("");
    setShowModal(true);
  };

  const handleEdit = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.nameTranslations || { en: product.name || "", ar: "", fr: "" },
      description:
        product.descriptionTranslations || {
          en: product.description || "",
          ar: "",
          fr: "",
        },
      price: product.price ?? "",
      compareAtPrice: product.compareAtPrice ?? "",
      categoryId: product.categoryId || "",
      collectionIds: product.collections?.map((c) => c.id) || [],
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
      status: product.status || "published",
      metaTitle: product.metaTitle || "",
      metaDescription: product.metaDescription || "",
      isFeatured: product.isFeatured || product.featured || false,
      variants: Array.isArray(product.variants)
        ? product.variants.map(normalizeVariantForForm)
        : [],
    });
    setSizesInput((product.sizes || []).join(", "));
    setColorsInput((product.colors || []).join(", "));
    setFormError("");
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      await deleteProduct(id);
      setProducts((prev) => prev.filter((product) => product.id !== id));
    } catch (error) {
      console.error("Failed to delete product:", error);
    }
  };

  const parseVariantPayload = () =>
    form.variants.map((variant) => {
      let attributes = {};

      if (variant.attributesText?.trim()) {
        try {
          attributes = JSON.parse(variant.attributesText);
        } catch (error) {
          throw new Error(`Variant ${variant.sku || variant.size || variant.color || "row"} has invalid JSON attributes.`);
        }
      }

      return {
        id: variant.id || undefined,
        sku: variant.sku || null,
        size: variant.size || null,
        color: variant.color || null,
        price: variant.price === "" ? null : parseInt(variant.price, 10),
        stock: variant.stock === "" ? 0 : parseInt(variant.stock, 10) || 0,
        images: variant.images || [],
        attributes,
      };
    });

  const handleSave = async () => {
    setSaving(true);
    setFormError("");

    try {
      if (uploadPromiseRef.current) {
        await uploadPromiseRef.current;
      }

      const variantPayload = parseVariantPayload();
      const dressingRoomPosition = {};
      if (form.dressingRoomTop !== "") dressingRoomPosition.top = Number(form.dressingRoomTop);
      if (form.dressingRoomLeft !== "") dressingRoomPosition.left = Number(form.dressingRoomLeft);
      if (form.dressingRoomWidth !== "") dressingRoomPosition.width = Number(form.dressingRoomWidth);

      const productData = {
        name: form.name,
        description: form.description,
        price: parseInt(form.price, 10) || 0,
        compareAtPrice: form.compareAtPrice ? parseInt(form.compareAtPrice, 10) : null,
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
        stock: parseInt(form.stock, 10) || 0,
        status: form.status,
        metaTitle: form.metaTitle || null,
        metaDescription: form.metaDescription || null,
        isFeatured: form.isFeatured,
        variants: variantPayload,
        slug: editingId
          ? products.find((product) => product.id === editingId)?.slug
          : form.name.en.toLowerCase().replace(/\s+/g, "-"),
      };

      if (editingId) {
        const updated = await updateProduct(editingId, productData);
        setProducts((prev) =>
          prev.map((product) => (product.id === editingId ? updated : product))
        );
      } else {
        const created = await createProduct(productData);
        setProducts((prev) => [...prev, created]);
      }

      setShowModal(false);
    } catch (error) {
      console.error("Failed to save product:", error);
      setFormError(error?.message || "Failed to save product.");
    } finally {
      setSaving(false);
    }
  };

  const removeImage = (url, target = { type: "product" }) => {
    if (target.type === "variant") {
      setForm((prev) => ({
        ...prev,
        variants: prev.variants.map((variant, index) =>
          index === target.index
            ? { ...variant, images: variant.images.filter((image) => image !== url) }
            : variant
        ),
      }));
      return;
    }

    setForm((prev) => ({ ...prev, images: prev.images.filter((image) => image !== url) }));
  };

  const handleImageUpload = (file, target = uploadTargetRef.current || uploadTarget) => {
    if (!file || !file.type.startsWith("image/")) {
      return Promise.resolve(null);
    }

    const currentTarget = target || { type: "product" };

    const uploadTask = (async () => {
      uploadInProgressRef.current = true;
      setUploading(true);

      try {
        const url = await uploadProductImage(file);

        if (currentTarget?.type === "variant") {
          setForm((prev) => ({
            ...prev,
            variants: prev.variants.map((variant, index) =>
              index === currentTarget.index
                ? { ...variant, images: [...variant.images, url] }
                : variant
            ),
          }));
        } else {
          setForm((prev) => ({ ...prev, images: [...prev.images, url] }));
        }

        return url;
      } catch (error) {
        console.error("Failed to upload image:", error);
        alert(error?.response?.data?.error || error?.message || "Failed to upload image");
        throw error;
      } finally {
        uploadInProgressRef.current = false;
        setUploading(false);
        setUploadTarget(null);
        uploadTargetRef.current = null;
      }
    })();

    uploadPromiseRef.current = uploadTask.finally(() => {
      uploadPromiseRef.current = null;
    });

    return uploadPromiseRef.current;
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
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

  const handleDrag = (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (event.type === "dragenter" || event.type === "dragover") {
      setDragActive(true);
    } else if (event.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      handleImageUpload(file).catch(() => {});
    }
  };

  const openImagePicker = (target = { type: "product" }) => {
    if (uploadInProgressRef.current || uploading) {
      return;
    }

    uploadTargetRef.current = target;
    setUploadTarget(target);
    fileInputRef.current?.click();
  };

  const openCutoutPicker = () => {
    if (uploadInProgressRef.current || uploading) {
      return;
    }
    cutoutFileInputRef.current?.click();
  };

  const filteredProducts = useMemo(
    () =>
      products.filter((product) => {
        const matchesText =
          !filter ||
          product.name?.toLowerCase().includes(filter.toLowerCase()) ||
          product.slug?.toLowerCase().includes(filter.toLowerCase());
        const matchesStatus = statusFilter === "all" || product.status === statusFilter;

        return matchesText && matchesStatus;
      }),
    [filter, products, statusFilter]
  );

  const handleVariantChange = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, [field]: value } : variant
      ),
    }));
  };

  const hasVariants = form.variants.length > 0;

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
        <div className="admin-page__actions">
          <Link to="/catalogue/import" className="admin-btn admin-btn--ghost">
            <span>Import / Export</span>
          </Link>
          <button type="button" className="admin-btn" onClick={handleAdd}>
            <IoAddOutline />
            <span>Add Product</span>
          </button>
        </div>
      </header>

      <div className="admin-page__filters">
        <div className="admin-page__search">
          <IoSearchOutline />
          <input
            type="text"
            placeholder="Search products..."
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
        </div>
        <select
          className="admin-page__select"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="all">All statuses</option>
          {productStatuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
      </div>

      <div className="admin-table">
        <table>
          <thead>
            <tr>
              <th>Image</th>
              <th>Name</th>
              <th>Status</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Variants</th>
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
                <td>
                  <span className={getStatusBadgeClass(product.status)}>
                    {product.status}
                  </span>
                </td>
                <td>{product.price?.toLocaleString()} DA</td>
                <td>
                  <span className={getStockBadgeClass(product.stock || 0)}>
                    {getStockLabel(product.stock || 0)}
                  </span>
                </td>
                <td>{product.variantCount || product.variants?.length || 0}</td>
                <td>
                  {product.isFeatured || product.featured ? (
                    <span className="admin-badge admin-badge--green">Featured</span>
                  ) : (
                    <span className="admin-badge">Standard</span>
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
                <div className="admin-form__row admin-form__row--half">
                  <label>
                    <span>Name (English)</span>
                    <input
                      type="text"
                      value={form.name.en}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          name: { ...prev.name, en: event.target.value },
                        }))
                      }
                    />
                  </label>
                  <label>
                    <span>Status</span>
                    <select
                      value={form.status}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, status: event.target.value }))
                      }
                    >
                      {productStatuses.map((status) => (
                        <option key={status.value} value={status.value}>
                          {status.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="admin-form__row">
                  <label>
                    <span>Description (English)</span>
                    <textarea
                      value={form.description.en}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          description: { ...prev.description, en: event.target.value },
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
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, price: event.target.value }))
                      }
                    />
                  </label>
                  <label>
                    <span>Compare Price (DA)</span>
                    <input
                      type="number"
                      value={form.compareAtPrice}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          compareAtPrice: event.target.value,
                        }))
                      }
                    />
                  </label>
                </div>

                <div className="admin-form__row admin-form__row--half">
                  <label>
                    <span>{hasVariants ? "Stock (derived from variants)" : "Stock"}</span>
                    <input
                      type="number"
                      min="0"
                      value={form.stock}
                      disabled={hasVariants}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, stock: event.target.value }))
                      }
                    />
                  </label>
                  <label>
                    <span>Category</span>
                    <select
                      value={form.categoryId}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, categoryId: event.target.value }))
                      }
                    >
                      <option value="">Select category</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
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

                <div className="admin-form__row admin-form__row--half">
                  <label>
                    <span>SEO Meta Title</span>
                    <input
                      type="text"
                      value={form.metaTitle}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, metaTitle: event.target.value }))
                      }
                      placeholder="Optional SEO title"
                    />
                  </label>
                  <label>
                    <span>SEO Meta Description</span>
                    <textarea
                      value={form.metaDescription}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          metaDescription: event.target.value,
                        }))
                      }
                      rows={2}
                      placeholder="Optional SEO description"
                    />
                  </label>
                </div>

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
                      {form.images.map((url, index) => (
                        <div key={`${url}-${index}`} className="admin-form__image-item">
                          <img src={url} alt="" />
                          <button type="button" onClick={() => removeImage(url, { type: "product" })}>
                            <IoCloseOutline />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div
                      className={`admin-form__upload ${dragActive ? "is-dragging" : ""}`}
                      onClick={() => openImagePicker({ type: "product" })}
                      onDragEnter={handleDrag}
                      onDragLeave={handleDrag}
                      onDragOver={handleDrag}
                      onDrop={handleDrop}
                    >
                      <div className="admin-form__upload-icon">
                        <IoCloudUploadOutline />
                      </div>
                      <div className="admin-form__upload-text">
                        {uploading && uploadTarget?.type === "product"
                          ? "Uploading..."
                          : "Click or drag to upload"}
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
                      onClick={openCutoutPicker}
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
                  <label>
                    <span>{hasVariants ? "Sizes (derived from variants)" : "Sizes (comma separated)"}</span>
                    <input
                      type="text"
                      disabled={hasVariants}
                      value={sizesInput}
                      onChange={(event) => {
                        const nextValue = event.target.value;
                        setSizesInput(nextValue);
                        setForm((prev) => ({
                          ...prev,
                          sizes: parseCommaSeparatedList(nextValue),
                        }));
                      }}
                      placeholder="S, M, L, XL"
                    />
                  </label>
                </div>

                <div className="admin-form__row">
                  <label>
                    <span>{hasVariants ? "Colors (derived from variants)" : "Colors (comma separated)"}</span>
                    <input
                      type="text"
                      disabled={hasVariants}
                      value={colorsInput}
                      onChange={(event) => {
                        const nextValue = event.target.value;
                        setColorsInput(nextValue);
                        setForm((prev) => ({
                          ...prev,
                          colors: parseCommaSeparatedList(nextValue),
                        }));
                      }}
                      placeholder="Red, Blue, Black"
                    />
                  </label>
                </div>

                <div className="admin-form__row">
                  <div className="admin-form__section">
                    <div className="admin-form__section-head">
                      <div>
                        <strong>Variants</strong>
                        <p className="admin-page__count">
                          Add full per-variant price, stock, SKU, and images when needed.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="admin-btn admin-btn--small"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            variants: [...prev.variants, createEmptyVariant()],
                          }))
                        }
                      >
                        <IoAddOutline />
                        <span>Add Variant</span>
                      </button>
                    </div>

                    {form.variants.length === 0 ? (
                      <div className="admin-form__notice">
                        <strong>Simple product mode</strong>
                        <span>
                          Leave variants empty to manage one shared price and stock for the product.
                        </span>
                      </div>
                    ) : (
                      <div className="admin-form__stack">
                        {form.variants.map((variant, index) => (
                          <div key={`${variant.id || "new"}-${index}`} className="admin-form__variant-card">
                            <div className="admin-form__section-head">
                              <strong>Variant {index + 1}</strong>
                              <button
                                type="button"
                                className="admin-btn admin-btn--danger admin-btn--small"
                                onClick={() =>
                                  setForm((prev) => ({
                                    ...prev,
                                    variants: prev.variants.filter((_, variantIndex) => variantIndex !== index),
                                  }))
                                }
                              >
                                <IoTrashOutline />
                              </button>
                            </div>

                            <div className="admin-form__row admin-form__row--half">
                              <label>
                                <span>SKU</span>
                                <input
                                  type="text"
                                  value={variant.sku}
                                  onChange={(event) =>
                                    handleVariantChange(index, "sku", event.target.value)
                                  }
                                  placeholder="SKU-001"
                                />
                              </label>
                              <label>
                                <span>Size</span>
                                <input
                                  type="text"
                                  value={variant.size}
                                  onChange={(event) =>
                                    handleVariantChange(index, "size", event.target.value)
                                  }
                                  placeholder="M"
                                />
                              </label>
                            </div>

                            <div className="admin-form__row admin-form__row--half">
                              <label>
                                <span>Color</span>
                                <input
                                  type="text"
                                  value={variant.color}
                                  onChange={(event) =>
                                    handleVariantChange(index, "color", event.target.value)
                                  }
                                  placeholder="Burgundy"
                                />
                              </label>
                              <label>
                                <span>Price (DA)</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={variant.price}
                                  onChange={(event) =>
                                    handleVariantChange(index, "price", event.target.value)
                                  }
                                  placeholder="Leave blank to use base price"
                                />
                              </label>
                            </div>

                            <div className="admin-form__row admin-form__row--half">
                              <label>
                                <span>Stock</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={variant.stock}
                                  onChange={(event) =>
                                    handleVariantChange(index, "stock", event.target.value)
                                  }
                                />
                              </label>
                              <label>
                                <span>Attributes (JSON)</span>
                                <textarea
                                  rows={3}
                                  value={variant.attributesText}
                                  onChange={(event) =>
                                    handleVariantChange(index, "attributesText", event.target.value)
                                  }
                                />
                              </label>
                            </div>

                            <div className="admin-form__row">
                              <label>
                                <span>Variant Images</span>
                                <div className="admin-form__images">
                                  {variant.images.map((url, imageIndex) => (
                                  <div
                                      key={`${url}-${imageIndex}`}
                                      className="admin-form__image-item"
                                    >
                                      <img src={url} alt="" />
                                      <button
                                        type="button"
                                        onClick={() => removeImage(url, { type: "variant", index })}
                                      >
                                        <IoCloseOutline />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                                <button
                                  type="button"
                                  className="admin-btn admin-btn--ghost admin-btn--small"
                                  onClick={() => openImagePicker({ type: "variant", index })}
                                >
                                  <IoCloudUploadOutline />
                                  <span>
                                    {uploading &&
                                    uploadTarget?.type === "variant" &&
                                    uploadTarget.index === index
                                      ? "Uploading..."
                                      : "Upload Variant Image"}
                                  </span>
                                </button>
                              </label>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="admin-form__row">
                  <label className="admin-form__checkbox">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, isFeatured: event.target.checked }))
                      }
                    />
                    <span>Featured Product</span>
                  </label>
                </div>

                <div className="admin-form__notice">
                  <strong>AR assets are managed separately.</strong>
                  <span>
                    Catalogue managers can update product information, pricing, stock, images, SEO,
                    and variant data here. 3D models, AI try-on, and realtime AR links stay in the
                    AR / 3D developer workspace.
                  </span>
                </div>

                {formError ? <div className="import-message import-message--error">{formError}</div> : null}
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

export default CatalogueProducts;
