import { useEffect, useMemo } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  IoBagHandleOutline,
  IoCubeOutline,
  IoFileTrayOutline,
  IoListOutline,
  IoLogOutOutline,
  IoPeopleOutline,
  IoSpeedometerOutline,
  IoStorefrontOutline,
  IoSwapHorizontal,
} from "react-icons/io5";
import useAuth from "../../hooks/useAuth";
import NotificationsBell from "../admin/NotificationsBell";
import useManagerNotifications from "../../hooks/useManagerNotifications";

const navItems = [
  { to: "/catalogue", icon: IoSpeedometerOutline, label: "Dashboard", exact: true },
  { to: "/catalogue/products", icon: IoCubeOutline, label: "Products" },
  { to: "/catalogue/categories", icon: IoFileTrayOutline, label: "Categories" },
  { to: "/catalogue/collections", icon: IoBagHandleOutline, label: "Collections" },
  { to: "/catalogue/inventory", icon: IoListOutline, label: "Inventory" },
  { to: "/catalogue/import", icon: IoSwapHorizontal, label: "Import/Export" },
];

function CatalogueLayout() {
  const navigate = useNavigate();
  const { currentUser, signOut } = useAuth();
  const {
    notifications,
    notificationsOpen,
    setNotificationsOpen,
    unreadNotifications,
    handleNotificationClick,
    markAllAsRead,
  } = useManagerNotifications(Boolean(currentUser));

  useEffect(() => {
    if (!currentUser || !["catalogue_manager", "admin"].includes(currentUser.role)) {
      navigate("/");
    }
  }, [currentUser, navigate]);

  const handleSignOut = () => {
    signOut();
    navigate("/");
  };

  const greetingName =
    currentUser?.firstName ||
    currentUser?.name ||
    currentUser?.email?.split("@")[0] ||
    "Catalogue Manager";

  const roleLabel = useMemo(
    () => (currentUser?.role === "admin" ? "Admin" : "Catalogue Manager"),
    [currentUser?.role]
  );

  return (
    <div className="admin-layout">
      <aside className="admin-layout__sidebar">
        <div className="admin-layout__logo">
          <Link to="/">
            <span>Eve</span>Store
          </Link>
          <span className="admin-layout__badge">{roleLabel}</span>
        </div>

        <nav className="admin-layout__nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              className={({ isActive }) =>
                `admin-layout__nav-item ${isActive ? "is-active" : ""}`
              }
            >
              <item.icon />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-layout__footer">
          <Link to="/" className="admin-layout__store-link">
            <IoStorefrontOutline />
            <span>Back to Store</span>
          </Link>
          <div className="admin-layout__user">
            <IoPeopleOutline />
            <div>
              <strong>{currentUser?.firstName || currentUser?.name || "Catalogue Manager"}</strong>
              <span>{roleLabel}</span>
            </div>
          </div>
          <button
            type="button"
            className="admin-layout__logout"
            onClick={handleSignOut}
          >
            <IoLogOutOutline />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="admin-layout__main">
        <header className="admin-layout__topbar">
          <div>
            <p className="admin-layout__eyebrow">Catalogue operations</p>
            <h1 className="admin-layout__title">
              Keep your assortment polished, stocked, and ready for every order.
            </h1>
          </div>
          <div className="admin-layout__topbar-meta">
            <NotificationsBell
              notifications={notifications}
              notificationsOpen={notificationsOpen}
              unreadNotifications={unreadNotifications}
              onToggle={() => setNotificationsOpen((previous) => !previous)}
              onMarkAllAsRead={markAllAsRead}
              onNotificationClick={handleNotificationClick}
            />

            <div className="admin-layout__profile-summary admin-layout__profile-summary--static">
              <img
                src={currentUser?.avatar || "/images/user.jpg"}
                alt={currentUser?.name || "Profile"}
                className="admin-layout__profile-avatar"
                onError={(event) => {
                  event.currentTarget.src = "/images/user.jpg";
                }}
              />
              <span className="admin-layout__profile-copy">
                <strong>Hello, {greetingName}</strong>
                <small>{currentUser?.email || "catalogue@evestore.com"}</small>
              </span>
            </div>
            <span className="admin-layout__meta-pill">{roleLabel}</span>
            <span className="admin-layout__meta-pill admin-layout__meta-pill--soft">
              {currentUser?.email || "catalogue@evestore.com"}
            </span>
          </div>
        </header>
        <Outlet />
      </main>
    </div>
  );
}

export default CatalogueLayout;
