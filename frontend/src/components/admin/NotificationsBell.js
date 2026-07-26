import {
  IoAlertCircleOutline,
  IoBagHandleOutline,
  IoCheckmarkDoneOutline,
  IoClipboardOutline,
  IoNotificationsOutline,
} from "react-icons/io5";

const formatNotificationTime = (value) => {
  const date = new Date(value);
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getNotificationIcon = (type) => {
  if (type === "new_order" || type === "new_order_ready" || type === "new_order_created") {
    return IoBagHandleOutline;
  }
  if (
    type === "low_stock" ||
    type === "out_of_stock" ||
    type === "payment_failed" ||
    type === "payment_failed_staff"
  ) {
    return IoAlertCircleOutline;
  }
  return IoClipboardOutline;
};

function NotificationsBell({
  notifications,
  notificationsOpen,
  unreadNotifications,
  onToggle,
  onMarkAllAsRead,
  onNotificationClick,
}) {
  return (
    <div className={`admin-layout__notifications ${notificationsOpen ? "is-open" : ""}`}>
      <button
        type="button"
        className="admin-layout__notifications-toggle"
        aria-label="Open notifications"
        onClick={onToggle}
      >
        <IoNotificationsOutline />
        {unreadNotifications > 0 ? (
          <span className="admin-layout__notifications-count">{unreadNotifications}</span>
        ) : null}
      </button>
      {notificationsOpen ? (
        <div className="admin-layout__notifications-panel">
          <div className="admin-layout__notifications-header">
            <div>
              <strong>Notifications</strong>
              <span>{unreadNotifications} unread</span>
            </div>
            <button
              type="button"
              className="admin-layout__notifications-mark"
              onClick={onMarkAllAsRead}
            >
              <IoCheckmarkDoneOutline />
              <span>Mark all read</span>
            </button>
          </div>
          <div className="admin-layout__notifications-list">
            {notifications.length ? (
              notifications.map((notification) => {
                const Icon = getNotificationIcon(notification.type);
                const body = notification.message || notification.description || "";
                return (
                  <button
                    key={notification.id || notification.key}
                    type="button"
                    className={`admin-layout__notification-item ${notification.read ? "" : "is-unread"}`.trim()}
                    onClick={() => onNotificationClick(notification)}
                  >
                    <span className="admin-layout__notification-icon">
                      <Icon />
                    </span>
                    <span className="admin-layout__notification-copy">
                      <strong>{notification.title}</strong>
                      <span>{body}</span>
                      <small>{formatNotificationTime(notification.createdAt)}</small>
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="admin-layout__notifications-empty">
                You are all caught up.
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default NotificationsBell;
