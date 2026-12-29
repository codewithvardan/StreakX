import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { StreakBoltIcon } from "./components/Icons";
import { signUp, signIn } from "./lib/auth";
import "./Auth.css";

const PILLARS = [
  "Discipline over motivation.",
  "Consistency over perfection.",
  "Nobody is coming. Show up for yourself.",
];

function Auth({ onAuthSuccess }) {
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
        const data = await signIn(email, password);
        if (data?.session) {
          onAuthSuccess?.(data.session);
        } else {
          setMessage("Login successful!");
        }
      } else {
        const data = await signUp(email, password);

        if (data?.session) {
          onAuthSuccess?.(data.session);
          return;
        }

        if (
          data?.user &&
          Array.isArray(data.user.identities) &&
          data.user.identities.length === 0
        ) {
          setError("An account with this email already exists. Please log in instead.");
          return;
        }

        // Attempt direct sign-in if the project allows immediate password login
        try {
          const signInData = await signIn(email, password);
          if (signInData?.session) {
            onAuthSuccess?.(signInData.session);
            return;
          }
        } catch {
          // Email confirmation is enforced by Supabase; show clear guidance below
        }

        setMessage(
          "Account created! Supabase requires email confirmation before entering — please confirm the link sent to your email."
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleModeSelect(loginMode) {
    if (isLogin === loginMode) return;
    setIsLogin(loginMode);
    setMessage("");
    setError("");
  }

  return (
    <main className="auth-stage">
      <motion.div
        className="auth-layout"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <section className="auth-manifesto" aria-label="StreakX Identity">
          <div className="auth-brand">
            <span className="auth-brand-mark" aria-hidden="true">
              <StreakBoltIcon size={20} />
            </span>
            <span className="auth-logo">
              STREAK<span>X</span>
            </span>
          </div>

          <p className="auth-eyebrow">NO EXCUSES. JUST CONSISTENCY.</p>

          <h1 className="auth-hero-title">
            LOCK IN.
            <br />
            STAY DISCIPLINED.
            <br />
            <span>KEEP SHOWING UP.</span>
          </h1>

          <p className="auth-hero-copy">
            Stop waiting for the right mood. Build daily accountability, forge
            unbroken streaks, and turn effort into an unfair advantage.
          </p>

          <ul className="auth-pillars">
            {PILLARS.map((line, index) => (
              <motion.li
                key={line}
                className="auth-pillar"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  delay: 0.14 + index * 0.08,
                  duration: 0.35,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <span className="auth-pillar-dot" aria-hidden="true" />
                <span>{line}</span>
              </motion.li>
            ))}
          </ul>
        </section>

        <section
          className="auth-card surface-card-elevated"
          aria-labelledby="auth-heading"
        >
          <div className="auth-mode-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={isLogin}
              className={`auth-mode-tab ${isLogin ? "is-active" : ""}`}
              onClick={() => handleModeSelect(true)}
            >
              {isLogin && (
                <motion.span
                  layoutId="auth-mode-pill"
                  className="auth-mode-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
              <span className="auth-mode-label">Login</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={!isLogin}
              className={`auth-mode-tab ${!isLogin ? "is-active" : ""}`}
              onClick={() => handleModeSelect(false)}
            >
              {!isLogin && (
                <motion.span
                  layoutId="auth-mode-pill"
                  className="auth-mode-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
              <span className="auth-mode-label">Sign Up</span>
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={isLogin ? "login-head" : "signup-head"}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <h2 id="auth-heading" className="auth-heading">
                {isLogin ? "Welcome Back." : "Commit Today."}
              </h2>
              <p className="auth-card-sub">
                {isLogin
                  ? "Step back into your routine and protect your streak."
                  : "Create your account and start counting days that matter."}
              </p>
            </motion.div>
          </AnimatePresence>

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="field-group">
              <label className="field-label" htmlFor="auth-email">
                Email
              </label>
              <input
                id="auth-email"
                className="sx-input"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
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
                className="sx-input"
                type="password"
                autoComplete={isLogin ? "current-password" : "new-password"}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>

            <motion.button
              type="submit"
              className="btn btn-primary auth-submit"
              disabled={loading}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
            >
              {loading
                ? "Locking In..."
                : isLogin
                  ? "Enter Dashboard"
                  : "Start My Streak"}
            </motion.button>
          </form>

          <AnimatePresence>
            {message && (
              <motion.div
                className="status-banner status-banner--success auth-status"
                role="status"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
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
              </motion.div>
            )}

            {error && (
              <motion.div
                className="status-banner status-banner--error auth-status"
                role="alert"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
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
              </motion.div>
            )}
          </AnimatePresence>

          <p className="auth-toggle-text">
            {isLogin ? "New to StreakX?" : "Already tracking streaks?"}
            <button
              type="button"
              className="auth-toggle-button"
              onClick={() => handleModeSelect(!isLogin)}
            >
              {isLogin ? "Create Account" : "Sign In"}
            </button>
          </p>
        </section>
      </motion.div>
    </main>
  );
}

export default Auth;
