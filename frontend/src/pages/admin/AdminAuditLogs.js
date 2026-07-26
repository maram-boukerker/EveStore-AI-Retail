import { useCallback, useEffect, useMemo, useState } from "react";
import {
  IoLogInOutline,
  IoLogOutOutline,
  IoPersonAddOutline,
  IoCreateOutline,
  IoTrashOutline,
  IoSettingsOutline,
  IoSearchOutline,
} from "react-icons/io5";
import { getAuditLogs, getUsers } from "../../api/productsService";

const actionIcons = {
  login: IoLogInOutline,
  logout: IoLogOutOutline,
  create: IoPersonAddOutline,
  update: IoCreateOutline,
  delete: IoTrashOutline,
  settings: IoSettingsOutline,
};

const actionLabels = {
  login: "Login",
  logout: "Logout",
  create: "Created",
  update: "Updated",
  delete: "Deleted",
  settings: "Settings",
};

const actionColors = {
  login: "login",
  logout: "delete",
  create: "create",
  update: "update",
  delete: "delete",
  settings: "settings",
};

function AdminAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [userFilter, setUserFilter] = useState("");
  const [dateRange, setDateRange] = useState("all");

  const getDateRangeParams = useCallback((range) => {
    if (range === "all") {
      return {};
    }

    const now = new Date();
    const start = new Date(now);
    const rangeMap = {
      today: 0,
      week: 7,
      month: 30,
      quarter: 90,
    };

    const days = rangeMap[range];
    if (days == null) {
      return {};
    }

    if (days === 0) {
      start.setHours(0, 0, 0, 0);
    } else {
      start.setDate(now.getDate() - days);
    }

    return {
      from: start.toISOString(),
      to: now.toISOString(),
    };
  }, []);

  const normalizeActionType = useCallback((action) => {
    const normalized = String(action || "").toLowerCase();

    if (normalized.includes("login")) return "login";
    if (normalized.includes("logout")) return "logout";
    if (normalized.includes("create")) return "create";
    if (normalized.includes("delete")) return "delete";
    if (normalized.includes("setting")) return "settings";
    if (normalized.includes("update")) return "update";

    return "settings";
  }, []);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20, ...getDateRangeParams(dateRange) };
      if (actionFilter) params.action = actionFilter;
      if (searchQuery) params.search = searchQuery;
      if (userFilter) params.userEmail = userFilter;

      const data = await getAuditLogs(params);
      setLogs(data.data || []);
      setTotalPages(data.pagination?.pages || data.pagination?.totalPages || 1);
    } catch (error) {
      console.error("Failed to load audit logs:", error);
    } finally {
      setLoading(false);
    }
  }, [actionFilter, dateRange, getDateRangeParams, page, searchQuery, userFilter]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const data = await getUsers({ limit: 100 });
        setUsers(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Failed to load users for audit log filters:", error);
      }
    };

    loadUsers();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const nextQuery = searchInput.trim();
    setPage(1);
    setSearchQuery(nextQuery);

    if (page === 1 && nextQuery === searchQuery) {
      loadLogs();
    }
  };

  const handleReset = () => {
    const isAlreadyReset =
      !searchInput &&
      !searchQuery &&
      !actionFilter &&
      !userFilter &&
      dateRange === "all" &&
      page === 1;

    setSearchInput("");
    setSearchQuery("");
    setActionFilter("");
    setUserFilter("");
    setDateRange("all");
    setPage(1);

    if (isAlreadyReset) {
      loadLogs();
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const getActionIcon = (action) => {
    return actionIcons[normalizeActionType(action)] || IoSettingsOutline;
  };

  const userOptions = useMemo(() => {
    const seen = new Set();
    return users.reduce((options, user) => {
      if (!user?.email || seen.has(user.email)) {
        return options;
      }

      seen.add(user.email);
      options.push({
        value: user.email,
        label: user.name || `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email,
        email: user.email,
      });
      return options;
    }, []);
  }, [users]);

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Audit Logs</h1>
          <p className="admin-page__count">Track all platform activity</p>
        </div>
      </header>

      <div className="admin-page__filters">
        <form className="admin-page__search" onSubmit={handleSearch}>
          <IoSearchOutline />
          <input
            type="text"
            placeholder="Search by user or entity..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" style={{ 
            background: "none", 
            border: "none", 
            cursor: "pointer",
            padding: "8px"
          }}>
            Search
          </button>
        </form>
        
        <select
          className="admin-page__select"
          value={actionFilter}
          onChange={(e) => {
            setActionFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Actions</option>
          <option value="login">Login</option>
          <option value="logout">Logout</option>
          <option value="create">Create</option>
          <option value="update">Update</option>
          <option value="delete">Delete</option>
          <option value="settings">Settings</option>
        </select>

        <select
          className="admin-page__select"
          value={userFilter}
          onChange={(e) => {
            setUserFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Users</option>
          {userOptions.map((user) => (
            <option key={user.value} value={user.value}>
              {user.label} ({user.email})
            </option>
          ))}
        </select>

        <select
          className="admin-page__select"
          value={dateRange}
          onChange={(e) => {
            setDateRange(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">All Time</option>
          <option value="today">Today</option>
          <option value="week">Last 7 Days</option>
          <option value="month">Last 30 Days</option>
          <option value="quarter">Last 90 Days</option>
        </select>

        <button type="button" className="admin-btn admin-btn--ghost" onClick={handleReset}>
          Reset
        </button>
      </div>

      {loading ? (
        <div className="admin-page__loading">Loading audit logs...</div>
      ) : logs.length === 0 ? (
        <div className="admin-table">
          <div className="admin-table__empty">No audit logs found</div>
        </div>
      ) : (
        <>
          <div className="admin-table" style={{ background: "#fff", borderRadius: "12px" }}>
            {logs.map((log) => {
              const Icon = getActionIcon(log.action);
              const actionType = normalizeActionType(log.action);
              const badgeClass = actionColors[actionType] || "update";
              
              return (
                <div key={log.id} className="audit-log">
                  <div className="audit-log__icon">
                    <Icon />
                  </div>
                  <div className="audit-log__content">
                    <div className="audit-log__action">
                      <span className={`audit-badge audit-badge--${badgeClass}`}>
                        {actionLabels[actionType] || String(log.action || "").replace(/_/g, " ")}
                      </span>
                      {" "}
                      {log.entityType && (
                        <strong>{log.entityType}</strong>
                      )}
                      {log.entityId && (
                        <span style={{ color: "#999", fontSize: "12px" }}>
                          {" "}(ID: {log.entityId.slice(0, 8)}...)
                        </span>
                      )}
                    </div>
                    {log.details && (
                      <div className="audit-log__details">
                        {typeof log.details === "string" 
                          ? log.details 
                          : JSON.stringify(log.details)}
                      </div>
                    )}
                    <div className="audit-log__meta">
                      {log.userEmail || log.userName || "System"} 
                      {" • "}
                      {formatDate(log.createdAt)}
                      {log.ipAddress && (
                        <> • IP: {log.ipAddress}</>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div style={{ 
              display: "flex", 
              justifyContent: "center", 
              gap: "8px", 
              marginTop: "20px" 
            }}>
              <button
                className="admin-btn admin-btn--ghost"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </button>
              <span style={{ 
                padding: "12px 16px", 
                color: "#666",
                fontSize: "14px"
              }}>
                Page {page} of {totalPages}
              </span>
              <button
                className="admin-btn admin-btn--ghost"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default AdminAuditLogs;
