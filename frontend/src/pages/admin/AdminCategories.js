import { useEffect, useState, useRef } from "react";
import { IoAddOutline, IoCloseOutline, IoPencilOutline, IoSearchOutline, IoTrashOutline, IoCloudUploadOutline } from "react-icons/io5";
import {
  createCategory,
  deleteCategory,
  getCategories,
  hardDeleteCategory,
  updateCategory,
  uploadCategoryImage,
} from "../../api/productsService";

const defaultForm = {
  name: { en: "", ar: "", fr: "" },
  description: { en: "", ar: "", fr: "" },
  image: "",
  parentId: "",
};

function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  const uploadPromiseRef = useRef(null);
  const uploadedImageUrlRef = useRef("");
  const uploadInProgressRef = useRef(false);
  const [dragActive, setDragActive] = useState(false);

  const resetUploadState = () => {
    uploadPromiseRef.current = null;
    uploadedImageUrlRef.current = "";
    uploadInProgressRef.current = false;
    setUploading(false);
  };

  const closeModal = () => {
    resetUploadState();
    setShowModal(false);
  };

  const triggerFilePicker = () => {
    if (uploadInProgressRef.current || uploading) {
      return;
    }

    fileInputRef.current?.click();
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const data = await getCategories({ active: "all" });
      setCategories(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to load categories:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingId(null);
    setForm(defaultForm);
    resetUploadState();
    setShowModal(true);
  };

  const handleEdit = (category) => {
    setEditingId(category.id);
    setForm({
      name: category.nameTranslations || { en: "", ar: "", fr: "" },
      description: category.descriptionTranslations || { en: "", ar: "", fr: "" },
      image: category.image || "",
      parentId: category.parentId || "",
    });
    uploadedImageUrlRef.current = category.image || "";
    uploadPromiseRef.current = null;
    setShowModal(true);
  };

  const handleDelete = async (id, options = {}) => {
    const actionLabel = options.hard ? "permanently delete" : "archive";

    if (!window.confirm(`Are you sure you want to ${actionLabel} this category?`)) return;

    try {
      if (options.hard) {
        await hardDeleteCategory(id);
      } else {
        await deleteCategory(id);
      }

      await loadCategories();
    } catch (error) {
      console.error("Failed to delete category:", error);
      alert(error?.response?.data?.error || error?.message || "Failed to delete category.");
    }
  };

  const handleSave = async () => {
    if (!form.name.en) {
      alert("English name is required");
      return;
    }

    setSaving(true);
    try {
      const uploadedImageUrl = uploadPromiseRef.current
        ? await uploadPromiseRef.current
        : uploadedImageUrlRef.current || form.image;

      const categoryData = {
        name: form.name,
        description: form.description,
        image: uploadedImageUrl || uploadedImageUrlRef.current || form.image || null,
        parentId: form.parentId || null,
      };

      if (editingId) {
        await updateCategory(editingId, categoryData);
      } else {
        await createCategory(categoryData);
      }
      await loadCategories();
      resetUploadState();
      setShowModal(false);
    } catch (error) {
      console.error("Failed to save category:", error);
      alert(error?.response?.data?.error || error?.message || "Failed to save category");
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = (file) => {
    if (!file || !file.type.startsWith("image/")) {
      return Promise.resolve(null);
    }

    const uploadTask = (async () => {
      uploadInProgressRef.current = true;
      setUploading(true);
      try {
        const url = await uploadCategoryImage(file);
        uploadedImageUrlRef.current = url;
        setForm((prev) => ({ ...prev, image: url }));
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

  const filteredCategories = categories.filter(
    (c) =>
      !filter ||
      c.name?.toLowerCase().includes(filter.toLowerCase()) ||
      c.slug?.toLowerCase().includes(filter.toLowerCase())
  );

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading categories...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Categories</h1>
          <p className="admin-page__count">{filteredCategories.length} categories</p>
        </div>
        <button type="button" className="admin-btn" onClick={handleAdd}>
          <IoAddOutline />
          <span>Add Category</span>
        </button>
      </header>

      <div className="admin-page__filters">
        <div className="admin-page__search">
          <IoSearchOutline />
          <input
            type="text"
            placeholder="Search categories..."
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
              <th>Slug</th>
              <th>Status</th>
              <th>Parent</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredCategories.map((category) => (
              <tr key={category.id}>
                <td>
                  {category.image ? (
                    <img
                      src={category.image}
                      alt={category.name}
                      className="admin-table__image admin-table__image--small"
                    />
                  ) : (
                    <span className="admin-table__no-image">No image</span>
                  )}
                </td>
                <td>
                  <strong>{category.name}</strong>
                </td>
                <td>
                  <small>{category.slug}</small>
                </td>
                <td>
                  <span
                    className={`admin-badge ${
                      category.isActive ? "admin-badge--green" : "admin-badge--gray"
                    }`}
                  >
                    {category.isActive ? "Active" : "Archived"}
                  </span>
                </td>
                <td>
                  {category.parentId ? (
                    <small className="admin-badge">Has parent</small>
                  ) : (
                    <small className="admin-table__muted">Root</small>
                  )}
                </td>
                <td>
                  <div className="admin-table__actions">
                    <button
                      type="button"
                      className="admin-btn admin-btn--small"
                      onClick={() => handleEdit(category)}
                    >
                      <IoPencilOutline />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--danger admin-btn--small"
                      onClick={() => handleDelete(category.id)}
                    >
                      <IoTrashOutline />
                    </button>
                    {!category.isActive && (
                      <button
                        type="button"
                        className="admin-btn admin-btn--danger admin-btn--small"
                        onClick={() => handleDelete(category.id, { hard: true })}
                        title="Permanently delete category"
                      >
                        <span>Hard</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredCategories.length === 0 && (
          <div className="admin-table__empty">No categories found</div>
        )}
      </div>

      {showModal && (
        <div className="admin-modal">
          <div className="admin-modal__backdrop" onClick={closeModal} />
          <div className="admin-modal__content">
            <div className="admin-modal__header">
              <h2>{editingId ? "Edit Category" : "Add Category"}</h2>
              <button
                type="button"
                className="admin-modal__close"
                onClick={closeModal}
              >
                <IoCloseOutline />
              </button>
            </div>

            <div className="admin-modal__body">
              <div className="admin-form">
                <div className="admin-form__row">
                  <label>
                    <span>Name (English) *</span>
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
                    <span>Name (Arabic)</span>
                    <input
                      type="text"
                      value={form.name.ar}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          name: { ...prev.name, ar: e.target.value },
                        }))
                      }
                    />
                  </label>
                </div>

                <div className="admin-form__row">
                  <label>
                    <span>Name (French)</span>
                    <input
                      type="text"
                      value={form.name.fr}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          name: { ...prev.name, fr: e.target.value },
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

                <div className="admin-form__row">
                  <label>
                    <span>Parent Category</span>
                    <select
                      value={form.parentId}
                      onChange={(e) => setForm((prev) => ({ ...prev, parentId: e.target.value }))}
                    >
                      <option value="">None (Root Category)</option>
                      {categories
                        .filter((c) => c.id !== editingId)
                        .map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                    </select>
                  </label>
                </div>

                <div className="admin-form__row">
                  <label>
                    <span>Image</span>
                    {form.image && (
                      <div className="admin-form__images">
                        <div className="admin-form__image-item">
                          <img src={form.image} alt="" />
                          <button
                            type="button"
                            onClick={() => {
                              uploadedImageUrlRef.current = "";
                              setForm((prev) => ({ ...prev, image: "" }));
                            }}
                          >
                            <IoCloseOutline />
                          </button>
                        </div>
                      </div>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      disabled={uploading}
                      style={{ display: "none" }}
                    />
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
                        <small>JPG, PNG - 600x600 recommended</small>
                      </div>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            <div className="admin-modal__footer">
              <button
                type="button"
                className="admin-btn admin-btn--ghost"
                onClick={closeModal}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-btn"
                onClick={handleSave}
                disabled={saving || uploading}
              >
                {saving ? "Saving..." : uploading ? "Uploading..." : "Save Category"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminCategories;
