import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  IoBagHandleOutline,
  IoAlertCircleOutline,
  IoCheckmarkDoneOutline,
  IoClipboardOutline,
  IoNotificationsOutline,
  IoCloseOutline,
  IoFilterOutline,
} from "react-icons/io5";
import useAuth from "../hooks/useAuth";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getUnreadNotificationsCount,
} from "../api/productsService";

const formatNotificationTime = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
};

const getNotificationIcon = (type) => {
  const icons = {
    order_confirmed: IoBagHandleOutline,
    order_created: IoBagHandleOutline,
    payment_success: IoBagHandleOutline,
    payment_received: IoBagHandleOutline,
    payment_failed: IoAlertCircleOutline,
    shipping_update: IoClipboardOutline,
    delivery_completed: IoCheckmarkDoneOutline,
    low_stock: IoAlertCircleOutline,
    out_of_stock: IoAlertCircleOutline,
    promotion: IoNotificationsOutline,
  };
  return icons[type] || IoClipboardOutline;
};

function Notifications() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const fetchNotifications = useCallback(async () => {
    if (!currentUser) {
      navigate("/");
      return;
    }

    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
      };

      if (filter === "unread") {
        params.read = false;
      } else if (filter === "read") {
        params.read = true;
      }

      const [notificationsData, countData] = await Promise.all([
        getNotifications(params),
        getUnreadNotificationsCount(),
      ]);

      setNotifications(notificationsData || []);
      setUnreadCount(countData);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    } finally {
      setLoading(false);
    }
  }, [currentUser, navigate, pagination.page, pagination.limit, filter]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkAsRead = async (notificationId) => {
    try {
      await markNotificationRead(notificationId);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
    }
  };

  const handleNotificationClick = (notification) => {
    if (!notification.read && notification.id) {
      handleMarkAsRead(notification.id);
    }

    if (notification.data?.href) {
      navigate(notification.data.href);
    } else if (notification.data?.orderId) {
      navigate(`/track/${notification.data.orderId}`);
    }
  };

  if (!currentUser) {
    return null;
  }

  const filteredNotifications =
    filter === "all"
      ? notifications
      : filter === "unread"
        ? notifications.filter((n) => !n.read)
        : notifications.filter((n) => n.read);

  return (
    <div className="notifications-page">
      <div className="notifications-page__container">
        <div className="notifications-page__header">
          <div>
            <h1 className="notifications-page__title">Notifications</h1>
            <p className="notifications-page__subtitle">
              {unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              className="notifications-page__mark-all"
              onClick={handleMarkAllAsRead}
            >
              <IoCheckmarkDoneOutline />
              Mark all as read
            </button>
          )}
        </div>

        <div className="notifications-page__filters">
          <button
            type="button"
            className={`notifications-page__filter ${filter === "all" ? "is-active" : ""}`}
            onClick={() => setFilter("all")}
          >
            All
          </button>
          <button
            type="button"
            className={`notifications-page__filter ${filter === "unread" ? "is-active" : ""}`}
            onClick={() => setFilter("unread")}
          >
            Unread
          </button>
          <button
            type="button"
            className={`notifications-page__filter ${filter === "read" ? "is-active" : ""}`}
            onClick={() => setFilter("read")}
          >
            Read
          </button>
        </div>

        {loading ? (
          <div className="notifications-page__loading">Loading...</div>
        ) : filteredNotifications.length === 0 ? (
          <div className="notifications-page__empty">
            <IoNotificationsOutline />
            <p>No notifications yet</p>
          </div>
        ) : (
          <div className="notifications-page__list">
            {filteredNotifications.map((notification) => {
              const Icon = getNotificationIcon(notification.type);
              return (
                <button
                  key={notification.id}
                  type="button"
                  className={`notifications-page__item ${notification.read ? "" : "is-unread"}`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <span className="notifications-page__item-icon">
                    <Icon />
                  </span>
                  <div className="notifications-page__item-content">
                    <strong>{notification.title}</strong>
                    <p>{notification.message}</p>
                    <small>{formatNotificationTime(notification.createdAt)}</small>
                  </div>
                  {!notification.read && (
                    <span className="notifications-page__item-badge" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Notifications;
