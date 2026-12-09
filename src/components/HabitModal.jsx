import { useEffect, useState } from "react";
import { CloseIcon } from "./Icons";
import "./HabitModal.css";

const CATEGORIES = ["Mindfulness", "Fitness", "Deep Work", "Health"];

function HabitModal({ isOpen, onClose, onAddHabit }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Mindfulness");
  const [schedule, setSchedule] = useState("Daily • 15 min");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e) {
      if (e.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Please enter a habit name (at least 2 characters).");
      return;
    }

    onAddHabit({
      name: trimmed,
      category,
      schedule: schedule.trim() || "Daily",
    });

    setName("");
    setCategory("Mindfulness");
    setSchedule("Daily • 15 min");
    setError("");
    onClose();
  }

  return (
    <div
      className="sx-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="sx-modal glass-panel-elevated"
        role="dialog"
        aria-modal="true"
        aria-labelledby="habit-modal-title"
      >
        <div className="sx-modal-header">
          <div>
            <h2 id="habit-modal-title" className="sx-modal-title">
              Create New Habit
            </h2>
            <p className="sx-modal-subtitle">
              Add a consistent daily practice to build your streak.
            </p>
          </div>
          <button
            type="button"
            className="sx-modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <form className="sx-modal-form" onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label" htmlFor="habit-name">
              Habit Name
            </label>
            <input
              id="habit-name"
              className="glass-input"
              type="text"
              placeholder="e.g., Morning Meditation"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError("");
              }}
              autoFocus
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="habit-category">
              Category
            </label>
            <select
              id="habit-category"
              className="glass-input sx-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="habit-schedule">
              Cadence / Target
            </label>
            <input
              id="habit-schedule"
              className="glass-input"
              type="text"
              placeholder="e.g., Daily • 20 min"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
            />
          </div>

          {error && (
            <div className="status-banner status-banner--error" role="alert">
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
                <strong>Validation:</strong> {error}
              </span>
            </div>
          )}

          <div className="sx-modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Add Habit
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default HabitModal;
