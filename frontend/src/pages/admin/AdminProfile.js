import { useEffect, useState } from "react";
import { IoCameraOutline, IoCheckmarkCircleOutline, IoSaveOutline } from "react-icons/io5";
import useAuth from "../../hooks/useAuth";

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

function AdminProfile() {
  const { currentUser, updatePersonalInfo, updateAvatar } = useAuth();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const roleLabel = currentUser?.role === "catalogue_manager" ? "Catalogue presence" : "Admin presence";
  const pageSubtitle =
    currentUser?.role === "catalogue_manager"
      ? "Keep your catalogue identity and contact details up to date."
      : "Keep your admin identity and contact details up to date.";
  const roleDescription =
    currentUser?.role === "catalogue_manager"
      ? "These details appear across the catalogue workspace greeting and profile surfaces."
      : "These details are used across the admin workspace greeting and profile surfaces.";

  useEffect(() => {
    setForm({
      firstName: currentUser?.firstName || "",
      lastName: currentUser?.lastName || "",
      email: currentUser?.email || "",
      phone: currentUser?.phone || "",
    });
  }, [currentUser]);

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage({ type: "", text: "" });

    try {
      await updatePersonalInfo(form);
      setMessage({ type: "success", text: "Profile updated successfully." });
    } catch (error) {
      setMessage({
        type: "error",
        text: error?.response?.data?.error || error.message || "Failed to update profile.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setMessage({ type: "", text: "" });

    try {
      const dataUrl = await readFileAsDataUrl(file);
      await updateAvatar(dataUrl);
      setMessage({ type: "success", text: "Profile picture updated." });
    } catch (error) {
      setMessage({
        type: "error",
        text: error?.response?.data?.error || error.message || "Failed to update profile picture.",
      });
    } finally {
      event.target.value = "";
    }
  };

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Profile</h1>
          <p className="admin-page__count">{pageSubtitle}</p>
        </div>
      </header>

      <div className="admin-profile">
        <section className="dashboard-card admin-profile__card admin-profile__identity">
          <div className="admin-profile__avatar-wrap">
            <img
              src={currentUser?.avatar || "/images/user.jpg"}
              alt={currentUser?.name || "Admin profile"}
              className="admin-profile__avatar"
              onError={(event) => {
                event.currentTarget.src = "/images/user.jpg";
              }}
            />
            <label className="admin-profile__avatar-button">
              <IoCameraOutline />
              <span>Upload photo</span>
              <input type="file" accept="image/*" onChange={handleAvatarChange} />
            </label>
          </div>
          <div className="admin-profile__identity-copy">
            <p className="dashboard-hero__eyebrow">{roleLabel}</p>
            <h2>{currentUser?.name || "Admin"}</h2>
            <p>{currentUser?.email}</p>
          </div>
        </section>

        <section className="dashboard-card admin-profile__card">
          <div className="dashboard-card__header">
            <div>
              <h3>Personal Details</h3>
              <p className="dashboard-card__value">{roleDescription}</p>
            </div>
          </div>

          <form className="admin-form" onSubmit={handleSave}>
            <div className="admin-form__row admin-form__row--half">
              <label>
                <span>First Name</span>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={(event) =>
                    setForm((previous) => ({ ...previous, firstName: event.target.value }))
                  }
                />
              </label>
              <label>
                <span>Last Name</span>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={(event) =>
                    setForm((previous) => ({ ...previous, lastName: event.target.value }))
                  }
                />
              </label>
            </div>

            <div className="admin-form__row admin-form__row--half">
              <label>
                <span>Email</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) =>
                    setForm((previous) => ({ ...previous, email: event.target.value }))
                  }
                />
              </label>
              <label>
                <span>Phone</span>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(event) =>
                    setForm((previous) => ({ ...previous, phone: event.target.value }))
                  }
                />
              </label>
            </div>

            {message.text ? (
              <div className={`admin-feedback admin-feedback--${message.type === "error" ? "error" : "success"}`}>
                {message.type === "success" ? <IoCheckmarkCircleOutline /> : null}
                <span>{message.text}</span>
              </div>
            ) : null}

            <div className="admin-profile__actions">
              <button type="submit" className="admin-btn" disabled={saving}>
                <IoSaveOutline />
                <span>{saving ? "Saving..." : "Save Profile"}</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

export default AdminProfile;
