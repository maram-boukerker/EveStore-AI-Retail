import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { IoArrowBack, IoCheckmarkCircle } from "react-icons/io5";
import { resetPassword } from "../api/productsService";

function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleBackToSignIn = () => {
    navigate("/");
    window.dispatchEvent(new CustomEvent("eve:open-signin"));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    if (!token) {
      setError("Invalid reset token");
      return;
    }

    setLoading(true);

    try {
      await resetPassword(token, password);
      setSuccess(true);
      setTimeout(() => {
        navigate("/");
        window.dispatchEvent(new CustomEvent("eve:open-signin"));
      }, 3000);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="page page--centered">
        <div style={{ 
          maxWidth: "400px", 
          textAlign: "center",
          padding: "40px",
          background: "#fff",
          borderRadius: "12px",
          boxShadow: "0 4px 20px rgba(0,0,0,0.1)"
        }}>
          <div style={{ 
            fontSize: "48px", 
            color: "#10b981",
            marginBottom: "16px"
          }}>
            <IoCheckmarkCircle />
          </div>
          <h1 style={{ marginBottom: "8px" }}>Password Reset</h1>
          <p style={{ color: "#666", marginBottom: "24px" }}>
            Your password has been reset successfully. Redirecting to sign in...
          </p>
          <button type="button" className="admin-btn" onClick={handleBackToSignIn}>
            Sign In Now
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page page--centered">
      <div style={{ 
        maxWidth: "400px", 
        width: "100%",
        padding: "40px",
        background: "#fff",
        borderRadius: "12px",
        boxShadow: "0 4px 20px rgba(0,0,0,0.1)"
      }}>
        <button type="button" onClick={handleBackToSignIn} style={{ 
          display: "inline-flex", 
          alignItems: "center", 
          gap: "8px",
          color: "#666",
          marginBottom: "24px",
          textDecoration: "none",
          background: "transparent",
          border: "none",
          padding: 0,
          cursor: "pointer"
        }}>
          <IoArrowBack /> Back to Sign In
        </button>

        <h1 style={{ marginBottom: "8px" }}>Reset Password</h1>
        <p style={{ color: "#666", marginBottom: "24px" }}>
          Enter your new password below.
        </p>

        {error && (
          <div style={{ 
            padding: "12px", 
            background: "#fef2f2", 
            color: "#dc2626",
            borderRadius: "8px",
            marginBottom: "16px"
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: "16px" }}>
            <label style={{ 
              display: "block", 
              marginBottom: "8px", 
              fontWeight: "500" 
            }}>
              New Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
              style={{
                width: "100%",
                padding: "12px 16px",
                border: "1px solid #ddd",
                borderRadius: "8px",
                fontSize: "16px"
              }}
            />
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label style={{ 
              display: "block", 
              marginBottom: "8px", 
              fontWeight: "500" 
            }}>
              Confirm Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              required
              style={{
                width: "100%",
                padding: "12px 16px",
                border: "1px solid #ddd",
                borderRadius: "8px",
                fontSize: "16px"
              }}
            />
          </div>

          <button
            type="submit"
            className="admin-btn"
            disabled={loading}
            style={{ width: "100%" }}
          >
            {loading ? "Resetting..." : "Reset Password"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default ResetPassword;
