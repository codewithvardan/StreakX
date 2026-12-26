import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { CloseIcon } from "./Icons";
import "./HabitModal.css";

const CATEGORIES = ["Mindfulness", "Fitness", "Deep Work", "Health"];

function HabitModalForm({ editingHabit, onClose, onSaveHabit }) {
  const isEditing = Boolean(editingHabit);
  const [name, setName] = useState(editingHabit ? editingHabit.name : "");
  const [category, setCategory] = useState(
    editingHabit ? editingHabit.category : "Mindfulness"
  );
  const [schedule, setSchedule] = useState(
    editingHabit ? editingHabit.schedule : "Daily • 15 min"
  );
  const [error, setError] = useState("");

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Enter a challenge name (at least 2 characters).");
      return;
    }

    onSaveHabit({
      id: editingHabit?.id,
      name: trimmed,
      category,
      schedule: schedule.trim() || "Daily",
    });

    onClose();
  }

  return (
    <motion.div
      className="sx-modal-backdrop"
      role="presentation"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        className="sx-modal surface-card-elevated"
        role="dialog"
        aria-modal="true"
        aria-labelledby="habit-modal-title"
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="sx-modal-header">
          <div>
            <p className="sx-modal-eyebrow">
              {isEditing ? "REFINE COMMITMENT" : "NEW DAILY CHALLENGE"}
            </p>
            <h2 id="habit-modal-title" className="sx-modal-title">
              {isEditing ? "Edit Habit" : "Lock In a New Habit"}
            </h2>
            <p className="sx-modal-subtitle">
              {isEditing
                ? "Update your target without losing your streak history."
                : "Set a non-negotiable daily standard. Show up every day."}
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
              className="sx-input"
              type="text"
              placeholder="e.g., 5 AM Deep Work Block"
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
              className="sx-input sx-select"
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
              Daily Standard / Target
            </label>
            <input
              id="habit-schedule"
              className="sx-input"
              type="text"
              placeholder="e.g., Daily • 45 min"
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
            <motion.button
              type="submit"
              className="btn btn-primary"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
            >
              {isEditing ? "Save Changes" : "Commit Habit"}
            </motion.button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

function HabitModal({ isOpen, editingHabit, onClose, onSaveHabit }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <HabitModalForm
          key={editingHabit ? editingHabit.id : "new-habit"}
          editingHabit={editingHabit}
          onClose={onClose}
          onSaveHabit={onSaveHabit}
        />
      )}
    </AnimatePresence>
  );
}

export default HabitModal;
