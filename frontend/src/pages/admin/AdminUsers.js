import { useCallback, useEffect, useState } from "react";
import { IoCloseOutline, IoPencilOutline, IoSearchOutline, IoTrashOutline, IoPersonOutline } from "react-icons/io5";
import { deleteUser, getUsers, updateUser, updateUserRole } from "../../api/productsService";

const roleOptions = [
  { value: "customer", label: "Customer" },
  { value: "admin", label: "Admin" },
  { value: "ar_3d_developer", label: "AR / 3D Developer" },
  { value: "catalogue_manager", label: "Catalogue Manager" },
  { value: "finance_manager", label: "Finance Manager" },
  { value: "marketing_manager", label: "Marketing Manager" },
  { value: "delivery_manager", label: "Delivery Manager" },
];

function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    role: "customer",
    isActive: true,
  });
  const [saving, setSaving] = useState(false);

  const loadUsers = useCallback(async (selectedRole = "") => {
    try {
      const data = await getUsers({ role: selectedRole || undefined });
      setUsers(data);
    } catch (error) {
      console.error("Failed to load users:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers(roleFilter);
  }, [loadUsers, roleFilter]);

  const handleEdit = (user) => {
    setEditingUser(user);
    setForm({
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      email: user.email || "",
      phone: user.phone || "",
      role: user.role || "customer",
      isActive: user.isActive ?? true,
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      await deleteUser(id);
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch (error) {
      console.error("Failed to delete user:", error);
      alert("Failed to delete user");
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const profilePayload = {
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone,
        isActive: form.isActive,
      };

      const updatedProfile = await updateUser(editingUser.id, profilePayload);
      const updatedRole =
        form.role !== editingUser.role
          ? await updateUserRole(editingUser.id, form.role)
          : null;

      const updated = {
        ...updatedProfile,
        role: updatedRole?.role || updatedProfile.role || editingUser.role,
      };

      setEditingUser(updated);
      await loadUsers(roleFilter);
      setShowModal(false);
    } catch (error) {
      console.error("Failed to update user:", error);
      alert("Failed to update user");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (user) => {
    try {
      const updated = await updateUser(user.id, { isActive: !user.isActive });
      setUsers((prev) => prev.map((u) => (u.id === user.id ? updated : u)));
    } catch (error) {
      console.error("Failed to update user status:", error);
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      !filter ||
      u.email?.toLowerCase().includes(filter.toLowerCase()) ||
      u.firstName?.toLowerCase().includes(filter.toLowerCase()) ||
      u.lastName?.toLowerCase().includes(filter.toLowerCase());
    return matchesSearch;
  });

  const getRoleBadge = (role) => {
    const roleMap = {
      admin: "admin-badge--danger",
      ar_3d_developer: "admin-badge--blue",
      catalogue_manager: "admin-badge--green",
      finance_manager: "admin-badge--green",
      marketing_manager: "admin-badge--green",
      delivery_manager: "admin-badge--green",
      customer: "admin-badge--gray",
    };
    const labelMap = {
      admin: "Admin",
      ar_3d_developer: "AR / 3D",
      catalogue_manager: "Catalogue",
      finance_manager: "Finance",
      marketing_manager: "Marketing",
      delivery_manager: "Delivery",
      customer: "Customer",
    };
    return (
      <span className={`admin-badge ${roleMap[role] || "admin-badge--gray"}`}>
        {labelMap[role] || role}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading users...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>User Management</h1>
          <p className="admin-page__count">{filteredUsers.length} users</p>
        </div>
      </header>

      <div className="admin-page__filters">
        <div className="admin-page__search">
          <IoSearchOutline />
          <input
            type="text"
            placeholder="Search users..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
        <select
          className="admin-page__select"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="">All Roles</option>
          {roleOptions.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      </div>

      <div className="admin-table">
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Status</th>
              <th>Joined</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((user) => (
              <tr key={user.id}>
                <td>
                  <div className="user-cell">
                    <div className="user-cell__avatar">
                      <IoPersonOutline />
                    </div>
                    <div>
                      <strong>
                        {user.firstName} {user.lastName}
                      </strong>
                    </div>
                  </div>
                </td>
                <td>{user.email}</td>
                <td>{user.phone || "-"}</td>
                <td>{getRoleBadge(user.role)}</td>
                <td>
                  <button
                    className={`admin-btn admin-btn--small ${user.isActive ? "" : "admin-btn--ghost"}`}
                    onClick={() => handleToggleActive(user)}
                  >
                    {user.isActive ? "Active" : "Inactive"}
                  </button>
                </td>
                <td>
                  <small>{new Date(user.createdAt).toLocaleDateString()}</small>
                </td>
                <td>
                  <div className="admin-table__actions">
                    <button
                      type="button"
                      className="admin-btn admin-btn--small"
                      onClick={() => handleEdit(user)}
                    >
                      <IoPencilOutline />
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn--danger admin-btn--small"
                      onClick={() => handleDelete(user.id)}
                    >
                      <IoTrashOutline />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredUsers.length === 0 && (
          <div className="admin-table__empty">No users found</div>
        )}
      </div>

      {showModal && (
        <div className="admin-modal">
          <div className="admin-modal__backdrop" onClick={() => setShowModal(false)} />
          <div className="admin-modal__content">
            <div className="admin-modal__header">
              <h2>Edit User</h2>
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
                    <span>First Name</span>
                    <input
                      type="text"
                      value={form.firstName}
                      onChange={(e) => setForm((prev) => ({ ...prev, firstName: e.target.value }))}
                    />
                  </label>
                  <label>
                    <span>Last Name</span>
                    <input
                      type="text"
                      value={form.lastName}
                      onChange={(e) => setForm((prev) => ({ ...prev, lastName: e.target.value }))}
                    />
                  </label>
                </div>

                <div className="admin-form__row">
                  <label>
                    <span>Email</span>
                    <input type="email" value={form.email} disabled />
                  </label>
                </div>

                <div className="admin-form__row">
                  <label>
                    <span>Phone</span>
                    <input
                      type="text"
                      value={form.phone}
                      onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                    />
                  </label>
                </div>

                <div className="admin-form__row">
                  <label>
                    <span>Role</span>
                    <select
                      value={form.role}
                      onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value }))}
                    >
                      {roleOptions.map((r) => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="admin-form__row">
                  <label className="admin-form__checkbox">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                    />
                    <span>Account Active</span>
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
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminUsers;
