import { useEffect, useMemo } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  IoBagHandleOutline,
  IoBarChartOutline,
  IoClipboardOutline,
  IoCubeOutline,
  IoDesktopOutline,
  IoFileTrayOutline,
  IoLogOutOutline,
  IoMailOutline,
  IoPeopleOutline,
  IoSettingsOutline,
  IoPersonOutline,
  IoGridOutline,
  IoStarOutline,
  IoSwapHorizontal,
  IoSparklesOutline,
  IoStorefrontOutline,
  IoShieldCheckmarkOutline,
} from "react-icons/io5";
import useAuth from "../../hooks/useAuth";
import useFeatureFlags from "../../hooks/useFeatureFlags";
import NotificationsBell from "./NotificationsBell";
import useManagerNotifications from "../../hooks/useManagerNotifications";

const adminNavItems = [
  { to: "/admin/dashboard", icon: IoGridOutline, label: "Dashboard" },
  { to: "/admin/profile", icon: IoPersonOutline, label: "Profile" },
  { to: "/admin/ar-content", icon: IoSparklesOutline, label: "AR Content", featureKey: "ar" },
  { to: "/admin/ar-analytics", icon: IoBarChartOutline, label: "AR Analytics" },
  { to: "/admin/orders", icon: IoBagHandleOutline, label: "Orders" },
  { to: "/admin/products", icon: IoCubeOutline, label: "Products" },
  { to: "/admin/categories", icon: IoFileTrayOutline, label: "Categories" },
  { to: "/admin/collections", icon: IoSettingsOutline, label: "Collections" },
  { to: "/admin/contacts", icon: IoMailOutline, label: "Messages" },
  { to: "/admin/users", icon: IoPersonOutline, label: "Users" },
  { to: "/admin/sessions", icon: IoDesktopOutline, label: "Sessions", adminOnly: true },
  { to: "/admin/security", icon: IoShieldCheckmarkOutline, label: "Security", adminOnly: true },
  { to: "/admin/reviews", icon: IoStarOutline, label: "Reviews" },
  { to: "/admin/returns", icon: IoSwapHorizontal, label: "Returns" },
  { to: "/admin/settings", icon: IoSettingsOutline, label: "Settings" },
  { to: "/admin/audit-logs", icon: IoClipboardOutline, label: "Audit Logs" },
];

const arDeveloperNavItems = [
  { to: "/admin/ar-content", icon: IoSparklesOutline, label: "AR Content" },
  { to: "/admin/ar-analytics", icon: IoBarChartOutline, label: "AR Analytics" },
];

const roleLabels = {
  admin: "Admin",
  ar_3d_developer: "AR / 3D Developer",
};

function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, signOut } = useAuth();
  const { isFeatureEnabled } = useFeatureFlags();
  const isArDeveloper = currentUser?.role === "ar_3d_developer";
  const isAdminUser = currentUser?.role === "admin";
  const canAccessAdmin = currentUser?.role === "admin" || isArDeveloper;
  const {
    notifications,
    notificationsOpen,
    setNotificationsOpen,
    unreadNotifications,
    handleNotificationClick,
    markAllAsRead,
  } = useManagerNotifications(canAccessAdmin);

  const navItems = useMemo(
    () =>
      (isArDeveloper ? arDeveloperNavItems : adminNavItems).filter((item) => {
        if (item.adminOnly && !isAdminUser) {
          return false;
        }

        if (item.featureKey && !isFeatureEnabled(item.featureKey) && !isArDeveloper) {
          return false;
        }

        return true;
      }),
    [isAdminUser, isArDeveloper, isFeatureEnabled]
  );

  useEffect(() => {
    if (!canAccessAdmin) {
      navigate("/");
      return;
    }

    const arDeveloperAllowedPaths = ["/admin/ar-content", "/admin/ar-analytics"];

    if (isArDeveloper && !arDeveloperAllowedPaths.some((path) => location.pathname.startsWith(path))) {
      navigate("/admin/ar-content", { replace: true });
    }
  }, [canAccessAdmin, currentUser, isArDeveloper, location.pathname, navigate]);

  const handleSignOut = () => {
    signOut();
    navigate("/");
  };

  const greetingName =
    currentUser?.firstName ||
    currentUser?.name ||
    currentUser?.email?.split("@")[0] ||
    "Admin";

  return (
    <div className="admin-layout">
      <aside className="admin-layout__sidebar">
        <div className="admin-layout__logo">
          <Link to="/">
            <span>Eve</span>Store
          </Link>
          <span className="admin-layout__badge">{roleLabels[currentUser?.role] || "Admin"}</span>
        </div>

        <nav className="admin-layout__nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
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
              <strong>{currentUser?.firstName || "Admin"}</strong>
              <span>{roleLabels[currentUser?.role] || "Admin"}</span>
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
            <p className="admin-layout__eyebrow">
              {isArDeveloper ? "AR / 3D workspace" : "Eve administration"}
            </p>
            <h1 className="admin-layout__title">
              {isArDeveloper ? "Manage immersive assets with confidence." : "Operations overview and team controls."}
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
            <div
              className={`admin-layout__profile-summary ${isAdminUser ? "" : "admin-layout__profile-summary--static"}`.trim()}
              role={isAdminUser ? "button" : undefined}
              tabIndex={isAdminUser ? 0 : undefined}
              onClick={isAdminUser ? () => navigate("/admin/profile") : undefined}
              onKeyDown={isAdminUser ? (event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  navigate("/admin/profile");
                }
              } : undefined}
            >
              <img
                src={currentUser?.avatar || "/images/user.jpg"}
                alt={currentUser?.name || "Admin profile"}
                className="admin-layout__profile-avatar"
                onError={(event) => {
                  event.currentTarget.src = "/images/user.jpg";
                }}
              />
              <span className="admin-layout__profile-copy">
                <strong>Hello, {greetingName}</strong>
                <small>{currentUser?.email || "admin@evestore.com"}</small>
              </span>
            </div>
            <span className="admin-layout__meta-pill">{roleLabels[currentUser?.role] || "Admin"}</span>
            <span className="admin-layout__meta-pill admin-layout__meta-pill--soft">
              {currentUser?.email || "admin@evestore.com"}
            </span>
          </div>
        </header>
        <div className="admin-layout__content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default AdminLayout;
