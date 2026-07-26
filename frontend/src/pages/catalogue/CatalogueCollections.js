import { useEffect, useState, useRef } from "react";
import { IoAddOutline, IoCloseOutline, IoPencilOutline, IoSearchOutline, IoTrashOutline, IoCloudUploadOutline } from "react-icons/io5";
import { createCollection, deleteCollection, getCollections, updateCollection, uploadCollectionImage } from "../../api/productsService";

const defaultForm = {
  name: { en: "", ar: "", fr: "" },
  description: { en: "", ar: "", fr: "" },
  image: "",
  isActive: true,
  startDate: "",
  endDate: "",
};

function CatalogueCollections() {
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  const uploadPromiseRef = useRef(null);
  const uploadInProgressRef = useRef(false);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    loadCollections();
  }, []);

  const loadCollections = async () => {
    try {
      const data = await getCollections({ active: "all" });
      setCollections(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to load collections:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingId(null);
    setForm(defaultForm);
    setShowModal(true);
  };

  const handleEdit = (collection) => {
    setEditingId(collection.id);
    setForm({
      name: collection.nameTranslations || { en: "", ar: "", fr: "" },
      description: collection.descriptionTranslations || { en: "", ar: "", fr: "" },
      image: collection.image || "",
      isActive: collection.isActive ?? true,
      startDate: collection.startDate ? collection.startDate.split("T")[0] : "",
      endDate: collection.endDate ? collection.endDate.split("T")[0] : "",
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this collection?")) return;
    try {
      await deleteCollection(id);
      await loadCollections();
    } catch (error) {
      console.error("Failed to delete collection:", error);
      alert(error?.response?.data?.error || error?.message || "Failed to delete collection");
    }
  };

  const handleSave = async () => {
    if (!form.name.en) {
      alert("English name is required");
      return;
    }

    setSaving(true);
    try {
      if (uploadPromiseRef.current) {
        await uploadPromiseRef.current;
      }

      const collectionData = {
        name: form.name,
        description: form.description,
        image: form.image || null,
        isActive: form.isActive,
        startDate: form.startDate ? new Date(form.startDate).toISOString() : null,
        endDate: form.endDate ? new Date(form.endDate).toISOString() : null,
        slug: editingId
          ? collections.find((c) => c.id === editingId)?.slug
          : form.name.en.toLowerCase().replace(/\s+/g, "-"),
      };

      if (editingId) {
        await updateCollection(editingId, collectionData);
      } else {
        await createCollection(collectionData);
      }
      await loadCollections();
      setShowModal(false);
    } catch (error) {
      console.error("Failed to save collection:", error);
      alert(error?.response?.data?.error || error?.message || "Failed to save collection");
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
        const url = await uploadCollectionImage(file);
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

  const triggerFilePicker = () => {
    if (uploadInProgressRef.current || uploading) {
      return;
    }

    fileInputRef.current?.click();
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

  const filteredCollections = collections.filter(
    (c) =>
      !filter ||
      c.name?.toLowerCase().includes(filter.toLowerCase()) ||
      c.slug?.toLowerCase().includes(filter.toLowerCase())
  );

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading collections...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Collections</h1>
          <p className="admin-page__count">{filteredCollections.length} collections</p>
        </div>
        <button type="button" className="admin-btn" onClick={handleAdd}>
          <IoAddOutline />
          <span>Add Collection</span>
        </button>
      </header>

      <div className="admin-page__filters">
        <div className="admin-page__search">
          <IoSearchOutline />
          <input
            type="text"
            placeholder="Search collections..."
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
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredCollections.map((collection) => (
              <tr key={collection.id}>
                <td>
                  {collection.image ? (
                    <img
                      src={collection.image}
                      alt={collection.name}
                      className="admin-table__image admin-table__image--small"
                    />
                  ) : (
                    <span className="admin-table__no-image">No image</span>
                  )}
                </td>
                <td>
                  <strong>{collection.name}</strong>
                </td>
                <td>
                  <small>{collection.slug}</small>
                </td>
                <td>
                  <span
                    className={`admin-badge ${
                      collection.isActive ? "admin-badge--green" : "admin-badge--gray"
                    }`}
                  >
                    {collection.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td>
                  <div className="admin-table__actions">
                    <button
                      type="button"
                      className="admin-btn admin-btn--small"
                      onClick={() => handleEdit(collection)}
                    >
                      <IoPencilOutline />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--danger admin-btn--small"
                      onClick={() => handleDelete(collection.id)}
                    >
                      <IoTrashOutline />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredCollections.length === 0 && (
          <div className="admin-table__empty">No collections found</div>
        )}
      </div>

      {showModal && (
        <div className="admin-modal">
          <div className="admin-modal__backdrop" onClick={() => setShowModal(false)} />
          <div className="admin-modal__content">
            <div className="admin-modal__header">
              <h2>{editingId ? "Edit Collection" : "Add Collection"}</h2>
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

                <div className="admin-form__row admin-form__row--half">
                  <label>
                    <span>Start Date</span>
                    <input
                      type="date"
                      value={form.startDate}
                      onChange={(e) => setForm((prev) => ({ ...prev, startDate: e.target.value }))}
                    />
                  </label>
                  <label>
                    <span>End Date</span>
                    <input
                      type="date"
                      value={form.endDate}
                      onChange={(e) => setForm((prev) => ({ ...prev, endDate: e.target.value }))}
                    />
                  </label>
                </div>

                <div className="admin-form__row">
                  <label>
                    <span>Image</span>
                    {form.image && (
                      <div className="admin-form__images">
                        <div className="admin-form__image-item">
                          <img src={form.image} alt="" />
                          <button type="button" onClick={() => setForm((prev) => ({ ...prev, image: "" }))}>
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
                        <small>JPG, PNG - 1200x600 recommended</small>
                      </div>
                    </div>
                  </label>
                </div>

                <div className="admin-form__row">
                  <label className="admin-form__checkbox">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                    />
                    <span>Active (visible on website)</span>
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
                {saving ? "Saving..." : uploading ? "Uploading..." : "Save Collection"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CatalogueCollections;
