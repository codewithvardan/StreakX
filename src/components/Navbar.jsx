import { motion } from "framer-motion";
import { LogOutIcon, StreakBoltIcon } from "./Icons";
import "./Navbar.css";

const NAV_ITEMS = [
  { id: "overview", label: "Dashboard" },
  { id: "habits", label: "Challenges" },
  { id: "analytics", label: "Analytics" },
];

function Navbar({ activeTab, onTabChange, userEmail, onSignOut, signingOut }) {
  return (
    <header className="sx-navbar">
      <div className="sx-navbar-inner">
        <a
          href="#dashboard-top"
          className="sx-nav-brand"
          onClick={(e) => {
            e.preventDefault();
            onTabChange("overview");
          }}
        >
          <span className="sx-nav-mark" aria-hidden="true">
            <StreakBoltIcon size={17} />
          </span>
          <span className="sx-nav-wordmark">
            STREAK<span>X</span>
          </span>
          <span className="sx-nav-motto">NO EXCUSES</span>
        </a>

        <nav className="sx-nav-links" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                className={`sx-nav-link ${isActive ? "is-active" : ""}`}
                onClick={() => onTabChange(item.id)}
              >
                <span className="sx-nav-link-label">{item.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="sx-nav-indicator"
                    className="sx-nav-indicator"
                    transition={{ type: "spring", stiffness: 460, damping: 34 }}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="sx-nav-actions">
          {userEmail && (
            <span className="sx-user-pill" title={userEmail}>
              <span className="sx-user-dot" aria-hidden="true" />
              <span className="sx-user-email">{userEmail}</span>
            </span>
          )}
          <motion.button
            type="button"
            className="btn btn-secondary sx-signout-btn"
            onClick={onSignOut}
            disabled={signingOut}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
          >
            <LogOutIcon size={15} />
            <span>{signingOut ? "Exiting..." : "Sign Out"}</span>
          </motion.button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
