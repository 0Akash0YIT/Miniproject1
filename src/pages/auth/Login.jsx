import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { apiRequest } from "../../lib/api";

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    remember: false,
  });

  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value, checked, type } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!formData.email.trim() || !formData.password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");

      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: {
          email: formData.email.trim(),
          password: formData.password,
        },
      });

      if (!data.token || !data.user) {
        throw new Error("Invalid login response from server.");
      }

      login(data.user, data.token, formData.remember);

      if (data.user.role === "provider") {
  navigate("/provider/dashboard");
} else {
  navigate("/traveller/dashboard");
}

    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      {/* LEFT VISUAL PANEL */}

      <section className="login-visual">
        <Link to="/" className="login-logo">
          ✈ Travel<span>Mate</span>
        </Link>

        <div className="login-visual-content">
          <span className="login-tag">WELCOME BACK</span>

          <h1>
            Your next adventure
            <br />
            starts here.
          </h1>

          <p>
            Sign in to continue discovering destinations,
            managing your trips and connecting with
            travel communities.
          </p>

          <div className="login-benefits">
            <div>
              <span>✓</span>
              Access your travel plans
            </div>

            <div>
              <span>✓</span>
              Track your travel expenses
            </div>

            <div>
              <span>✓</span>
              Discover local experiences
            </div>
          </div>
        </div>

        <div className="login-visual-footer">
          Explore the world with TravelMate.
        </div>
      </section>

      {/* RIGHT LOGIN FORM */}

      <section className="login-content">
        <div className="login-card">
          <div className="login-heading">
            <span className="login-small-label">
              ACCOUNT ACCESS
            </span>

            <h2>Welcome Back!</h2>

            <p>
              Enter your details to access your account.
            </p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-field">
              <label htmlFor="login-email">
                Email Address
              </label>

              <input
                id="login-email"
                type="email"
                name="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                autoComplete="email"
                required
              />
            </div>

            <div className="login-field">
              <label htmlFor="login-password">
                Password
              </label>

              <div className="login-password-wrapper">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="login-password-toggle"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div className="login-options">
              <label className="login-remember">
                <input
                  type="checkbox"
                  name="remember"
                  checked={formData.remember}
                  onChange={handleChange}
                />

                <span>Remember me</span>
              </label>

              <Link to="/forgot-password">
                Forgot password?
              </Link>
            </div>

            {error && (
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Signing In..." : "Sign In →"}
            </button>
          </form>

          <div className="login-divider">
            <span>NEW TO TRAVELMATE?</span>
          </div>

          <p className="login-register">
            Don't have an account?

            <Link to="/register">
              Create Account
            </Link>
          </p>

          <Link to="/" className="login-back-home">
            ← Back to Home
          </Link>
        </div>
      </section>
    </div>
  );
}

export default Login;