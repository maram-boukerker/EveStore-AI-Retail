import { useEffect, useState } from "react";
import {
  IoSearchOutline,
  IoCheckmarkCircleOutline,
  IoCloseCircleOutline,
  IoTrashOutline,
} from "react-icons/io5";
import { getReviews, moderateReview, deleteReview } from "../../api/productsService";

const statusColors = {
  pending: "orange",
  approved: "green",
  rejected: "gray",
};

const getReviewerName = (user) => {
  if (!user) {
    return "Customer";
  }

  const fullName = `${user.firstName || ""} ${user.lastName || ""}`.trim();
  return fullName || user.name || user.email || "Customer";
};

function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    loadReviews();
  }, [page, statusFilter]);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (statusFilter) params.status = statusFilter;
      if (filter) params.search = filter;

      const data = await getReviews(params);
      setReviews(data.data || []);
      setTotalPages(data.pagination?.pages || 1);
    } catch (error) {
      console.error("Failed to load reviews:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadReviews();
  };

  const handleModerate = async (id, status) => {
    try {
      await moderateReview(id, status);
      setReviews((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r))
      );
    } catch (error) {
      console.error("Failed to moderate review:", error);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this review?")) return;
    try {
      await deleteReview(id);
      setReviews((prev) => prev.filter((r) => r.id !== id));
    } catch (error) {
      console.error("Failed to delete review:", error);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <h1>Reviews</h1>
          <p className="admin-page__count">Moderate customer reviews</p>
        </div>
      </header>

      <div className="admin-page__filters">
        <form className="admin-page__search" onSubmit={handleSearch}>
          <IoSearchOutline />
          <input
            type="text"
            placeholder="Search reviews..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <button type="submit" style={{ background: "none", border: "none", cursor: "pointer", padding: "8px" }}>
            Search
          </button>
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
        </select>
      </div>

      {loading ? (
        <div className="admin-page__loading">Loading reviews...</div>
      ) : reviews.length === 0 ? (
        <div className="admin-table">
          <div className="admin-table__empty">No reviews found</div>
        </div>
      ) : (
        <>
          <div className="admin-table">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>User</th>
                  <th>Rating</th>
                  <th>Comment</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reviews.map((review) => (
                  <tr key={review.id}>
                    <td>
                      <div className="review-product">
                        {review.product?.images?.[0] && (
                          <img
                            src={review.product.images[0]}
                            alt=""
                            className="admin-table__image admin-table__image--small"
                          />
                        )}
                        <span>{review.product?.name?.en || "Product"}</span>
                      </div>
                    </td>
                    <td>
                      <div className="review-user">
                        <strong>{getReviewerName(review.user)}</strong>
                        <br />
                        <small className="admin-table__muted">{review.user?.email}</small>
                      </div>
                    </td>
                    <td>
                      <div className="review-rating">
                        {"★".repeat(review.rating)}
                        {"☆".repeat(5 - review.rating)}
                        <span style={{ marginLeft: "8px" }}>{review.rating}/5</span>
                      </div>
                    </td>
                    <td>
                      <div className="review-comment" style={{ maxWidth: "300px" }}>
                        {review.title && <strong>{review.title}</strong>}
                        <p style={{ margin: "4px 0", fontSize: "13px" }}>
                          {review.comment?.substring(0, 100)}
                          {review.comment?.length > 100 ? "..." : ""}
                        </p>
                        {review.isVerified && (
                          <span className="admin-badge admin-badge--green" style={{ fontSize: "10px" }}>
                            Verified Purchase
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className={`admin-badge admin-badge--${statusColors[review.status]}`}>
                        {review.status}
                      </span>
                    </td>
                    <td>{formatDate(review.createdAt)}</td>
                    <td>
                      <div className="admin-table__actions">
                        {review.status !== "approved" && (
                          <>
                            <button
                              className="admin-btn admin-btn--small"
                              style={{ background: "#10b981" }}
                              onClick={() => handleModerate(review.id, "approved")}
                              title="Approve"
                            >
                              <IoCheckmarkCircleOutline />
                            </button>
                          </>
                        )}
                        {review.status !== "rejected" && (
                          <>
                            <button
                              className="admin-btn admin-btn--small"
                              style={{ background: "#6b7280" }}
                              onClick={() => handleModerate(review.id, "rejected")}
                              title="Reject"
                            >
                              <IoCloseCircleOutline />
                            </button>
                          </>
                        )}
                        <button
                          className="admin-btn admin-btn--danger admin-btn--small"
                          onClick={() => handleDelete(review.id)}
                          title="Delete"
                        >
                          <IoTrashOutline />
                        </button>
                      </div>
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
    </div>
  );
}

export default AdminReviews;
