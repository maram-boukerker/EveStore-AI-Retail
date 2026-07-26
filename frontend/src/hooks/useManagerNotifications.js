import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import useNotifications from "./useNotifications";

function useManagerNotifications(enabled = true) {
  const navigate = useNavigate();
  const location = useLocation();
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
  } = useNotifications(enabled);

  useEffect(() => {
    setNotificationsOpen(false);
  }, [location.pathname]);

  const unreadNotifications = useMemo(() => {
    return unreadCount;
  }, [unreadCount]);

  const handleNotificationClick = useCallback(
    async (notification) => {
      try {
        if (!notification.read && notification.id) {
          await markAsRead(notification.id);
        }
      } catch (error) {
        console.error("Failed to mark notification as read:", error);
      } finally {
        setNotificationsOpen(false);
        if (notification.href) {
          navigate(notification.href);
        } else if (notification.data?.href) {
          navigate(notification.data.href);
        }
      }
    },
    [navigate, markAsRead]
  );

  return {
    notifications,
    notificationsOpen,
    setNotificationsOpen,
    unreadNotifications,
    handleNotificationClick,
    markAllAsRead,
  };
}

export default useManagerNotifications;
