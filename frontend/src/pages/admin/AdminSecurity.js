import { useCallback, useEffect, useState } from "react";
import {
  IoRefreshOutline,
  IoSearchOutline,
  IoShieldCheckmarkOutline,
  IoTrashOutline,
} from "react-icons/io5";
import {
  clearFailedLoginAttempt,
  clearFailedLogins,
  getFailedLogins,
} from "../../api/productsService";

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

function AdminSecurity() {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clearingId, setClearingId] = useState("");
  const [bulkClearing, setBulkClearing] = useState(false);
  const [filters, setFilters] = useState({
    email: "",
    from: "",
    to: "",
  });
  const [appliedFilters, setAppliedFilters] = useState({
    email: "",
    from: "",
    to: "",
  });

  const loadAttempts = useCallback(async (nextFilters = appliedFilters) => {
    setLoading(true);
    try {
      const response = await getFailedLogins(nextFilters);
      setAttempts(Array.isArray(response?.data) ? response.data : []);
    } catch (error) {
      console.error("Failed to load failed login attempts:", error);
      setAttempts([]);
    } finally {
      setLoading(false);
    }
  }, [appliedFilters]);

  useEffect(() => {
    loadAttempts(appliedFilters);
  }, [appliedFilters, loadAttempts]);

  const handleSearch = (event) => {
    event.preventDefault();
    setAppliedFilters({
      email: filters.email.trim(),
      from: filters.from,
      to: filters.to,
    });
  };

  const handleClearAttempt = async (attemptId) => {
    setClearingId(attemptId);
    try {
      await clearFailedLoginAttempt(attemptId);
      setAttempts((previous) => previous.filter((attempt) => attempt.id !== attemptId));
    } catch (error) {
      console.error("Failed to clear failed login attempt:", error);
      window.alert(error?.response?.data?.error || "Unable to clear that attempt right now.");
    } finally {
      setClearingId("");
    }
  };

  const handleClearFiltered = async () => {
    if (!attempts.length) {
      return;
    }

    if (!window.confirm("Clear the currently listed failed login attempts?")) {
      return;
    }

    setBulkClearing(true);
    try {
      await clearFailedLogins(appliedFilters);
      setAttempts([]);
    } catch (error) {
      console.error("Failed to clear failed login attempts:", error);
      window.alert(error?.response?.data?.error || "Unable to clear failed login attempts.");
    } finally {
      setBulkClearing(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-page__loading">Loading security activity...</div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Security Monitoring</h1>
          <p className="admin-page__count">{attempts.length} recent failed login attempts</p>
        </div>
        <div className="admin-page__header-actions">
          <button type="button" className="admin-btn admin-btn--ghost" onClick={() => loadAttempts(appliedFilters)}>
            <IoRefreshOutline />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            className="admin-btn admin-btn--danger"
            onClick={handleClearFiltered}
            disabled={bulkClearing || !attempts.length}
          >
            <IoTrashOutline />
            <span>{bulkClearing ? "Clearing..." : "Clear Listed"}</span>
          </button>
        </div>
      </header>

      <form className="admin-page__filters" onSubmit={handleSearch}>
        <div className="admin-page__search">
          <IoSearchOutline />
          <input
            type="text"
            placeholder="Filter by email..."
            value={filters.email}
            onChange={(event) => setFilters((previous) => ({ ...previous, email: event.target.value }))}
          />
        </div>
        <input
          type="date"
          className="admin-page__select"
          value={filters.from}
          onChange={(event) => setFilters((previous) => ({ ...previous, from: event.target.value }))}
        />
        <input
          type="date"
          className="admin-page__select"
          value={filters.to}
          onChange={(event) => setFilters((previous) => ({ ...previous, to: event.target.value }))}
        />
        <button type="submit" className="admin-btn">
          <IoShieldCheckmarkOutline />
          <span>Apply</span>
        </button>
      </form>

      <div className="admin-table">
        <table>
          <thead>
            <tr>
              <th>Email</th>
              <th>IP Address</th>
              <th>Timestamp</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {attempts.map((attempt) => (
              <tr key={attempt.id}>
                <td>
                  <strong>{attempt.email}</strong>
                </td>
                <td>{attempt.ip || "-"}</td>
                <td>{formatDateTime(attempt.timestamp)}</td>
                <td>
                  <button
                    type="button"
                    className="admin-btn admin-btn--danger admin-btn--small"
                    onClick={() => handleClearAttempt(attempt.id)}
                    disabled={clearingId === attempt.id}
                  >
                    <IoTrashOutline />
                    <span>{clearingId === attempt.id ? "Clearing..." : "Clear"}</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {attempts.length === 0 ? (
          <div className="admin-table__empty">No suspicious login activity matched the current filters.</div>
        ) : null}
      </div>
    </div>
  );
}

export default AdminSecurity;
