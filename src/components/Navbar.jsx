import { LogOutIcon, StreakBoltIcon } from "./Icons";
import "./Navbar.css";

const NAV_ITEMS = [
  { id: "overview", label: "Dashboard" },
  { id: "habits", label: "Habits" },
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
                <span>{item.label}</span>
                {isActive && <span className="sx-nav-indicator" aria-hidden="true" />}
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
          <button
            type="button"
            className="btn btn-secondary sx-signout-btn"
            onClick={onSignOut}
            disabled={signingOut}
          >
            <LogOutIcon size={15} />
            <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
