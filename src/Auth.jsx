import { useState } from "react";
import { signUp, signIn } from "./lib/auth";
import "./Auth.css";

function Auth() {
  const [isLogin, setIsLogin] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    setMessage("");
    setError("");
    setLoading(true);

    try {
      if (isLogin) {
        await signIn(email, password);
        setMessage("Login successful!");
      } else {
        const data = await signUp(email, password);

        if (data.session) {
          setMessage("Account created successfully!");
        } else {
          setMessage(
            "Account created! Please check your email to confirm your account."
          );
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleToggleMode() {
    setIsLogin(!isLogin);
    setMessage("");
    setError("");
  }

  return (
    <main className="auth-container">
      <div className="auth-ambient" aria-hidden="true">
        <span className="auth-orb auth-orb--lavender" />
        <span className="auth-orb auth-orb--marigold" />
      </div>

      <section className="auth-card glass-panel-elevated" aria-labelledby="auth-heading">
        <header className="auth-header">
          <div className="auth-brand" aria-label="StreakX">
            <span className="auth-brand-mark" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M13.5 2L5 13.5h6.5L10.5 22 19 10.5h-6.5L13.5 2z"
                  fill="currentColor"
                />
              </svg>
            </span>
            <h1 className="auth-logo">
              STREAK<span>X</span>
            </h1>
          </div>

          <p className="auth-subtitle">
            Build habits. Stay consistent. Keep your streak alive.
          </p>
        </header>

        <div className="auth-mode-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={isLogin}
            className={`auth-mode-tab ${isLogin ? "is-active" : ""}`}
            onClick={() => {
              if (!isLogin) handleToggleMode();
            }}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isLogin}
            className={`auth-mode-tab ${!isLogin ? "is-active" : ""}`}
            onClick={() => {
              if (isLogin) handleToggleMode();
            }}
          >
            Sign Up
          </button>
        </div>

        <h2 id="auth-heading" className="auth-heading">
          {isLogin ? "Welcome Back!" : "Create Account"}
        </h2>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label" htmlFor="auth-email">
              Email
            </label>
            <input
              id="auth-email"
              className="glass-input"
              type="email"
              autoComplete="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="auth-password">
              Password
            </label>
            <input
              id="auth-password"
              className="glass-input"
              type="password"
              autoComplete={isLogin ? "current-password" : "new-password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary auth-submit"
            disabled={loading}
          >
            {loading ? "Please wait..." : isLogin ? "Login" : "Sign Up"}
          </button>
        </form>

        {message && (
          <div className="status-banner status-banner--success auth-status" role="status">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M20 6L9 17l-5-5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="status-banner status-banner--error auth-status" role="alert">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
              <path
                d="M12 8v5m0 3h.01"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <span>
              <strong>Error:</strong> {error}
            </span>
          </div>
        )}

        <p className="auth-toggle-text">
          {isLogin ? "Don't have an account?" : "Already have an account?"}
          <button
            type="button"
            className="auth-toggle-button"
            onClick={handleToggleMode}
          >
            {isLogin ? "Sign Up" : "Login"}
          </button>
        </p>
      </section>
    </main>
  );
}

export default Auth;
