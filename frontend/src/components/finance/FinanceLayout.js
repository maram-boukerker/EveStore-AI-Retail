import { useEffect } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  IoBarChartOutline,
  IoCardOutline,
  IoDocumentTextOutline,
  IoLogOutOutline,
  IoPeopleOutline,
  IoSpeedometerOutline,
} from "react-icons/io5";
import useAuth from "../../hooks/useAuth";
import NotificationsBell from "../admin/NotificationsBell";
import useManagerNotifications from "../../hooks/useManagerNotifications";

const navItems = [
  { to: "/finance", icon: IoSpeedometerOutline, label: "Dashboard", exact: true },
  { to: "/finance/payments", icon: IoCardOutline, label: "Payments" },
  { to: "/finance/reports", icon: IoDocumentTextOutline, label: "Reports" },
  { to: "/finance/reconciliation", icon: IoBarChartOutline, label: "Reconciliation" },
];

function FinanceLayout() {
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
    if (!currentUser || !["finance_manager", "admin"].includes(currentUser.role)) {
      navigate("/");
    }
  }, [currentUser, navigate]);

  const handleSignOut = () => {
    signOut();
    navigate("/");
  };

  return (
    <div className="admin-layout">
      <aside className="admin-layout__sidebar">
        <div className="admin-layout__logo">
          <Link to="/">
            <span>Eve</span>Store
          </Link>
          <span className="admin-layout__badge">Finance</span>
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
          <div className="admin-layout__user">
            <IoPeopleOutline />
            <span>Hello, {currentUser?.firstName || currentUser?.email?.split("@")[0] || "Finance Manager"}</span>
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
            <p className="admin-layout__eyebrow">Finance operations</p>
            <h1 className="admin-layout__title">
              Monitor payments, reconcile flows, and keep the numbers healthy.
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
                alt={currentUser?.firstName || "Finance manager"}
                className="admin-layout__profile-avatar"
                onError={(event) => {
                  event.currentTarget.src = "/images/user.jpg";
                }}
              />
              <span className="admin-layout__profile-copy">
                <strong>Hello, {currentUser?.firstName || currentUser?.email?.split("@")[0] || "Finance Manager"}</strong>
                <small>{currentUser?.email || "finance@evestore.com"}</small>
              </span>
            </div>
            <span className="admin-layout__meta-pill">Finance</span>
            <span className="admin-layout__meta-pill admin-layout__meta-pill--soft">
              {currentUser?.email || "finance@evestore.com"}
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

export default FinanceLayout;
