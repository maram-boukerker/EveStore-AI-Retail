import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getNotifications, getUnreadNotificationsCount, markNotificationRead, markAllNotificationsRead } from "../api/productsService";

const SSE_RECONNECT_DELAYS = [1000, 2000, 5000, 10000, 30000];

function useNotifications(enabled = true) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);
  const eventSourceRef = useRef(null);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimeoutRef = useRef(null);

  const fetchInitialData = useCallback(async () => {
    if (!enabled) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    try {
      const [notificationsData, countData] = await Promise.all([
        getNotifications({ page: 1, limit: 20 }),
        getUnreadNotificationsCount(),
      ]);
      setNotifications(notificationsData);
      setUnreadCount(countData);
    } catch (err) {
      console.error("Failed to fetch initial notifications:", err);
    }
  }, [enabled]);

  const connect = useCallback(() => {
    if (!enabled || eventSourceRef.current) {
      return;
    }

    const token = localStorage.getItem("eve_access_token");
    if (!token) {
      setError("No authentication token");
      return;
    }

    const backendUrl = process.env.REACT_APP_API_BASE_URL || process.env.REACT_APP_BACKEND_URL;
    const baseUrl = backendUrl ? backendUrl.replace(/\/api\/?$/, "") : "http://localhost:5000";
    console.log("[SSE] Connecting to:", `${baseUrl}/api/notifications/stream?token=${encodeURIComponent(token)}`);
    const eventSource = new EventSource(`${baseUrl}/api/notifications/stream?token=${encodeURIComponent(token)}`, {
      withCredentials: true,
    });

    eventSource.onopen = () => {
      setIsConnected(true);
      setError(null);
      reconnectAttemptRef.current = 0;
    };

    eventSource.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);

        if (message.type === "initial") {
          setNotifications(message.data || []);
        } else {
          setNotifications((prev) => [message, ...prev]);
          setUnreadCount((prev) => prev + 1);
        }
      } catch (err) {
        console.error("Failed to parse SSE message:", err);
      }
    };

    eventSource.onerror = (err) => {
      console.error("SSE connection error:", err);
      setIsConnected(false);
      eventSource.close();
      eventSourceRef.current = null;

      const delay = SSE_RECONNECT_DELAYS[Math.min(reconnectAttemptRef.current, SSE_RECONNECT_DELAYS.length - 1)];
      reconnectAttemptRef.current += 1;

      setError(`Connection lost. Reconnecting in ${delay / 1000}s...`);

      reconnectTimeoutRef.current = setTimeout(() => {
        connect();
      }, delay);
    };

    eventSourceRef.current = eventSource;
  }, [enabled]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    setIsConnected(false);
  }, []);

  const markAsRead = useCallback(async (notificationId) => {
    try {
      await markNotificationRead(notificationId);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error("Failed to mark all notifications as read:", err);
    }
  }, []);

  useEffect(() => {
    if (enabled) {
      fetchInitialData();
      connect();
    } else {
      disconnect();
      setNotifications([]);
      setUnreadCount(0);
    }

    return () => disconnect();
  }, [enabled, fetchInitialData, connect, disconnect]);

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  return {
    notifications,
    unreadCount,
    unreadNotifications,
    isConnected,
    error,
    markAsRead,
    markAllAsRead,
    refresh: fetchInitialData,
  };
}

export default useNotifications;
