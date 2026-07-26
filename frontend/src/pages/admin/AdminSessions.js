import { useCallback, useEffect, useState } from "react";
import { IoDesktopOutline, IoPowerOutline, IoRefreshOutline } from "react-icons/io5";
import { getAdminSessions, revokeAdminSession } from "../../api/productsService";

const formatDateTime = (value) => {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function AdminSessions() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [revokingId, setRevokingId] = useState("");

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminSessions();
      setSessions(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to load active sessions:", error);
      setSessions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleRevoke = async (sessionId) => {
    if (!window.confirm("Revoke this session? The user will need to sign in again after their current access token expires.")) {
      return;
    }

    setRevokingId(sessionId);
    try {
      await revokeAdminSession(sessionId);
      setSessions((previous) => previous.filter((session) => session.id !== sessionId));
    } catch (error) {
      console.error("Failed to revoke session:", error);
      window.alert(error?.response?.data?.error || "Unable to revoke that session right now.");
    } finally {
      setRevokingId("");
    }
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading active sessions...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Active Sessions</h1>
          <p className="admin-page__count">{sessions.length} active refresh sessions</p>
        </div>
        <button type="button" className="admin-btn admin-btn--ghost" onClick={loadSessions}>
          <IoRefreshOutline />
          <span>Refresh</span>
        </button>
      </header>

      <div className="admin-table">
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Device</th>
              <th>IP</th>
              <th>Last Activity</th>
              <th>Expires</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((session) => (
              <tr key={session.id}>
                <td>
                  <div className="user-cell">
                    <div className="user-cell__avatar">
                      <IoDesktopOutline />
                    </div>
                    <div>
                      <strong>
                        {session.user?.firstName || "User"} {session.user?.lastName || ""}
                      </strong>
                      <div className="admin-table__muted">{session.user?.email || "Unknown email"}</div>
                    </div>
                  </div>
                </td>
                <td>{session.user?.role || "-"}</td>
                <td>
                  <strong>{session.device || "Unknown device"}</strong>
                  <div className="admin-table__muted">{session.userAgent || "No user agent captured"}</div>
                </td>
                <td>{session.ipAddress || "-"}</td>
                <td>{formatDateTime(session.lastActivity)}</td>
                <td>{formatDateTime(session.expiresAt)}</td>
                <td>
                  <button
                    type="button"
                    className="admin-btn admin-btn--danger admin-btn--small"
                    onClick={() => handleRevoke(session.id)}
                    disabled={revokingId === session.id}
                  >
                    <IoPowerOutline />
                    <span>{revokingId === session.id ? "Revoking..." : "Revoke"}</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {sessions.length === 0 ? (
          <div className="admin-table__empty">No active sessions were found.</div>
        ) : null}
      </div>
    </div>
  );
}

export default AdminSessions;
