import { useEffect } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  IoBanOutline,
  IoImagesOutline,
  IoLogOutOutline,
  IoMailOutline,
  IoPeopleOutline,
  IoSpeedometerOutline,
} from "react-icons/io5";
import useAuth from "../../hooks/useAuth";
import NotificationsBell from "../admin/NotificationsBell";
import useManagerNotifications from "../../hooks/useManagerNotifications";

const navItems = [
  { to: "/marketing", icon: IoSpeedometerOutline, label: "Dashboard", exact: true },
  { to: "/marketing/curator", icon: IoImagesOutline, label: "Homepage Curator" },
  { to: "/marketing/segments", icon: IoPeopleOutline, label: "Segments" },
  { to: "/marketing/promo-codes", icon: IoBanOutline, label: "Promo Codes" },
  { to: "/marketing/subscribers", icon: IoMailOutline, label: "Subscribers" },
];

function MarketingLayout() {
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
    if (!currentUser || !["marketing_manager", "admin"].includes(currentUser.role)) {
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
          <span className="admin-layout__badge">Marketing</span>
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
            <span>Hello, {currentUser?.firstName || currentUser?.email?.split("@")[0] || "Marketing Manager"}</span>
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
            <p className="admin-layout__eyebrow">Marketing studio</p>
            <h1 className="admin-layout__title">
              Shape campaigns, monitor demand, and keep every launch polished.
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
                alt={currentUser?.firstName || "Marketing manager"}
                className="admin-layout__profile-avatar"
                onError={(event) => {
                  event.currentTarget.src = "/images/user.jpg";
                }}
              />
              <span className="admin-layout__profile-copy">
                <strong>Hello, {currentUser?.firstName || currentUser?.email?.split("@")[0] || "Marketing Manager"}</strong>
                <small>{currentUser?.email || "marketing@evestore.com"}</small>
              </span>
            </div>
            <span className="admin-layout__meta-pill">Marketing</span>
            <span className="admin-layout__meta-pill admin-layout__meta-pill--soft">
              {currentUser?.email || "marketing@evestore.com"}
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

export default MarketingLayout;
