import { useEffect, useState } from "react";
import {
  IoSearchOutline,
  IoCheckmarkCircle,
  IoCloseCircle,
  IoEyeOutline,
} from "react-icons/io5";
import { getAllReturns, processReturn } from "../../api/productsService";

const statusColors = {
  pending: "orange",
  approved: "blue",
  rejected: "gray",
  completed: "green",
  cancelled: "red",
};

function AdminReturns() {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [processing, setProcessing] = useState(null);

  useEffect(() => {
    loadReturns();
  }, [page, statusFilter]);

  const loadReturns = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (statusFilter) params.status = statusFilter;
      
      const data = await getAllReturns(params);
      setReturns(data.data || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch (error) {
      console.error("Failed to load returns:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleProcess = async (id, status, refundAmount = 0, adminResponse = "") => {
    setProcessing(id);
    try {
      await processReturn(id, { status, refundAmount, adminResponse });
      setReturns((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status, refundAmount, adminResponse } : r))
      );
      if (selectedReturn?.id === id) {
        setSelectedReturn((prev) => ({ ...prev, status, refundAmount, adminResponse }));
      }
    } catch (error) {
      console.error("Failed to process return:", error);
      alert("Failed to process return");
    } finally {
      setProcessing(null);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const filteredReturns = returns.filter((r) => {
    if (!filter) return true;
    const searchLower = filter.toLowerCase();
    return (
      r.order?.orderNumber?.toLowerCase().includes(searchLower) ||
      r.user?.email?.toLowerCase().includes(searchLower) ||
      r.user?.firstName?.toLowerCase().includes(searchLower)
    );
  });

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Returns</h1>
          <p className="admin-page__count">Process customer return requests</p>
        </div>
      </header>

      <div className="admin-page__filters">
        <form className="admin-page__search" onSubmit={(e) => e.preventDefault()}>
          <IoSearchOutline />
          <input
            type="text"
            placeholder="Search returns..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </form>

        <select
          className="admin-page__select"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {loading ? (
        <div className="admin-page__loading">Loading returns...</div>
      ) : filteredReturns.length === 0 ? (
        <div className="admin-table">
          <div className="admin-table__empty">No returns found</div>
        </div>
      ) : (
        <>
          <div className="admin-table">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredReturns.map((ret) => (
                  <tr key={ret.id}>
                    <td>
                      <strong>{ret.order?.orderNumber || "N/A"}</strong>
                      <br />
                      <small style={{ color: "#666" }}>
                        {ret.order?.total ? `${ret.order.total} DA` : ""}
                      </small>
                    </td>
                    <td>
                      <div>
                        <strong>
                          {ret.user?.firstName} {ret.user?.lastName}
                        </strong>
                        <br />
                        <small className="admin-table__muted">{ret.user?.email}</small>
                      </div>
                    </td>
                    <td style={{ maxWidth: "200px" }}>
                      <p style={{ fontSize: "13px", margin: 0 }}>
                        {ret.reason?.substring(0, 80)}
                        {ret.reason?.length > 80 ? "..." : ""}
                      </p>
                    </td>
                    <td>
                      <span className={`admin-badge admin-badge--${statusColors[ret.status]}`}>
                        {ret.status}
                      </span>
                    </td>
                    <td>{formatDate(ret.createdAt)}</td>
                    <td>
                      <button
                        className="admin-btn admin-btn--small"
                        onClick={() => setSelectedReturn(ret)}
                      >
                        <IoEyeOutline />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div style={{ display: "flex", justifyContent: "center", gap: "8px", marginTop: "20px" }}>
              <button
                className="admin-btn admin-btn--ghost"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </button>
              <span style={{ padding: "12px 16px", color: "#666", fontSize: "14px" }}>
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

      {selectedReturn && (
        <div className="admin-modal">
          <div className="admin-modal__backdrop" onClick={() => setSelectedReturn(null)} />
          <div className="admin-modal__content" style={{ maxWidth: "600px" }}>
            <div className="admin-modal__header">
              <h2>Return Request Details</h2>
              <button
                type="button"
                className="admin-modal__close"
                onClick={() => setSelectedReturn(null)}
              >
                ×
              </button>
            </div>

            <div className="admin-modal__body">
              <div style={{ marginBottom: "20px" }}>
                <h4>Order Information</h4>
                <p><strong>Order #:</strong> {selectedReturn.order?.orderNumber}</p>
                <p><strong>Amount:</strong> {selectedReturn.order?.total} DA</p>
              </div>

              <div style={{ marginBottom: "20px" }}>
                <h4>Customer Information</h4>
                <p><strong>Name:</strong> {selectedReturn.user?.firstName} {selectedReturn.user?.lastName}</p>
                <p><strong>Email:</strong> {selectedReturn.user?.email}</p>
              </div>

              <div style={{ marginBottom: "20px" }}>
                <h4>Return Reason</h4>
                <p style={{ 
                  padding: "12px", 
                  background: "#f9f9f9", 
                  borderRadius: "8px",
                  fontSize: "14px"
                }}>
                  {selectedReturn.reason}
                </p>
              </div>

              {selectedReturn.adminResponse && (
                <div style={{ marginBottom: "20px" }}>
                  <h4>Admin Response</h4>
                  <p style={{ 
                    padding: "12px", 
                    background: "#f0fdf4", 
                    borderRadius: "8px",
                    fontSize: "14px"
                  }}>
                    {selectedReturn.adminResponse}
                  </p>
                </div>
              )}

              <div style={{ marginBottom: "20px" }}>
                <h4>Status</h4>
                <span className={`admin-badge admin-badge--${statusColors[selectedReturn.status]}`}>
                  {selectedReturn.status}
                </span>
              </div>

              {selectedReturn.status === "pending" && (
                <div style={{ marginTop: "24px", paddingTop: "20px", borderTop: "1px solid #eee" }}>
                  <h4>Process Return</h4>
                  <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                    <button
                      className="admin-btn"
                      style={{ background: "#10b981" }}
                      onClick={() => handleProcess(selectedReturn.id, "approved")}
                      disabled={processing === selectedReturn.id}
                    >
                      <IoCheckmarkCircle />
                      Approve
                    </button>
                    <button
                      className="admin-btn"
                      style={{ background: "#6b7280" }}
                      onClick={() => handleProcess(selectedReturn.id, "rejected")}
                      disabled={processing === selectedReturn.id}
                    >
                      <IoCloseCircle />
                      Reject
                    </button>
                    <button
                      className="admin-btn admin-btn--ghost"
                      onClick={() => handleProcess(selectedReturn.id, "completed")}
                      disabled={processing === selectedReturn.id}
                    >
                      Mark Completed
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminReturns;
