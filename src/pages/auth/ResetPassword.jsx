import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../../lib/api";

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  const resetPassword = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiRequest("/auth/reset-password", {
        method: "POST",
        body: { token, password, confirmPassword },
      });
      setComplete(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="forgot-page forgot-reset-page">
      <section className="forgot-content">
        <div className="forgot-card">
          <div className="forgot-icon" aria-hidden="true">🔒</div>
          {complete ? (
            <div className="forgot-success">
              <div className="forgot-success-icon">✓</div>
              <h2>Password updated</h2>
              <p>Your password has been changed. You can now sign in.</p>
              <Link to="/login" className="forgot-submit">Go to sign in</Link>
            </div>
          ) : (
            <>
              <div className="forgot-heading">
                <span className="forgot-small-label">ACCOUNT RECOVERY</span>
                <h2>Choose a new password</h2>
                <p>Use at least 8 characters. Reset links expire after one hour.</p>
              </div>
              <form className="forgot-form" onSubmit={resetPassword}>
                <div className="forgot-field">
                  <label htmlFor="new-password">New password</label>
                  <input
                    id="new-password"
                    type="password"
                    minLength="8"
                    maxLength="128"
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                </div>
                <div className="forgot-field">
                  <label htmlFor="confirm-new-password">Confirm new password</label>
                  <input
                    id="confirm-new-password"
                    type="password"
                    minLength="8"
                    maxLength="128"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    required
                  />
                </div>
                {error && <div className="forgot-error" role="alert">{error}</div>}
                <button type="submit" className="forgot-submit" disabled={busy || !token}>
                  {busy ? "Updating…" : "Update password"}
                </button>
                {!token && <p className="forgot-error" role="alert">This reset link is missing its token. Request another email.</p>}
              </form>
            </>
          )}
          <Link to="/login" className="forgot-login-link">← Back to Login</Link>
        </div>
      </section>
    </main>
  );
}

export default ResetPassword;
