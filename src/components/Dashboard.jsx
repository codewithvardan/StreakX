import { useEffect, useMemo, useState } from "react";
import { signOut } from "../lib/auth";
import {
  buildWeeklyHistory,
  computeHabitStats,
  formatReadableDate,
  getLocalDateKey,
  loadStoredHabits,
  saveStoredHabits,
  toggleHabitCompletion,
} from "../lib/habits";
import HabitModal from "./HabitModal";
import {
  CheckCircleIcon,
  CheckIcon,
  FlameIcon,
  HabitCategoryIcon,
  PlusIcon,
  TrashIcon,
  TrophyIcon,
} from "./Icons";
import Navbar from "./Navbar";
import ProgressCharts from "./ProgressCharts";
import "./Dashboard.css";

const CATEGORIES = ["All", "Mindfulness", "Fitness", "Deep Work", "Health"];

function Dashboard({ user }) {
  const [todayKey, setTodayKey] = useState(() => getLocalDateKey());
  const [activeTab, setActiveTab] = useState("overview");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [rawHabits, setRawHabits] = useState(() =>
    loadStoredHabits(user.id, getLocalDateKey())
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [actionError, setActionError] = useState("");

  // Automatically roll over to a fresh day when the date changes or tab regains focus
  useEffect(() => {
    function syncDate() {
      const latestKey = getLocalDateKey();
      setTodayKey((prev) => (prev === latestKey ? prev : latestKey));
    }

    window.addEventListener("focus", syncDate);
    document.addEventListener("visibilitychange", syncDate);
    const intervalId = window.setInterval(syncDate, 60_000);

    return () => {
      window.removeEventListener("focus", syncDate);
      document.removeEventListener("visibilitychange", syncDate);
      window.clearInterval(intervalId);
    };
  }, []);

  function updateHabits(updater) {
    setRawHabits((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      saveStoredHabits(user.id, next);
      return next;
    });
  }

  function handleToggleHabit(habitId) {
    updateHabits((prev) =>
      prev.map((habit) =>
        habit.id === habitId ? toggleHabitCompletion(habit, todayKey) : habit
      )
    );
  }

  function handleAddHabit({ name, category, schedule }) {
    const newHabit = {
      id: `habit-${Date.now()}`,
      name,
      category,
      schedule,
      completedDates: [],
      bestStreak: 0,
      legacyStreakOffset: 0,
      legacyAnchorDate: null,
    };
    updateHabits((prev) => [newHabit, ...prev]);
  }

  function handleDeleteHabit(habitId) {
    updateHabits((prev) => prev.filter((h) => h.id !== habitId));
  }

  function handleCompleteRemaining() {
    updateHabits((prev) =>
      prev.map((habit) => {
        const stats = computeHabitStats(habit, todayKey);
        return stats.completedToday
          ? habit
          : toggleHabitCompletion(habit, todayKey);
      })
    );
  }

  async function handleSignOut() {
    setActionError("");
    setSigningOut(true);
    try {
      await signOut();
    } catch (err) {
      setActionError(err.message || "Unable to sign out right now.");
      setSigningOut(false);
    }
  }

  const habits = useMemo(
    () => rawHabits.map((habit) => computeHabitStats(habit, todayKey)),
    [rawHabits, todayKey]
  );

  const metrics = useMemo(() => {
    const total = habits.length;
    const completed = habits.filter((h) => h.completedToday).length;
    const currentStreak = habits.reduce(
      (max, h) => Math.max(max, h.streak),
      0
    );
    const longestStreak = habits.reduce(
      (max, h) => Math.max(max, h.bestStreak),
      0
    );
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, currentStreak, longestStreak, completionRate };
  }, [habits]);

  const weeklyHistory = useMemo(
    () => buildWeeklyHistory(rawHabits, todayKey),
    [rawHabits, todayKey]
  );

  const filteredHabits = useMemo(() => {
    if (categoryFilter === "All") return habits;
    return habits.filter((h) => h.category === categoryFilter);
  }, [habits, categoryFilter]);

  const firstName = useMemo(() => {
    if (!user?.email) return "Creator";
    const handle = user.email.split("@")[0];
    return handle.charAt(0).toUpperCase() + handle.slice(1);
  }, [user]);

  const formattedDate = useMemo(
    () => formatReadableDate(todayKey),
    [todayKey]
  );

  const hasRemaining = metrics.completed < metrics.total;

  return (
    <div id="dashboard-top" className="sx-shell">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        userEmail={user?.email}
        onSignOut={handleSignOut}
        signingOut={signingOut}
      />

      <main className="sx-main">
        {/* Welcome Header */}
        <section className="sx-hero-header" aria-labelledby="dashboard-heading">
          <div className="sx-hero-copy">
            <p className="sx-date-eyebrow">{formattedDate}</p>
            <h1 id="dashboard-heading" className="sx-welcome-title">
              Welcome back, <span>{firstName}</span>
            </h1>
            <p className="sx-welcome-subtitle">
              Protect your momentum today. Small daily wins compound into lasting
              streaks.
            </p>
          </div>

          <div className="sx-hero-actions">
            {hasRemaining && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleCompleteRemaining}
              >
                <CheckIcon size={15} />
                <span>Complete Remaining</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setIsModalOpen(true)}
            >
              <PlusIcon size={16} />
              <span>New Habit</span>
            </button>
          </div>
        </section>

        {actionError && (
          <div className="status-banner status-banner--error" role="alert">
            <span>
              <strong>Error:</strong> {actionError}
            </span>
          </div>
        )}

        {/* Statistic Cards */}
        {activeTab !== "habits" && (
          <section className="sx-stats-grid" aria-label="Streak statistics">
            <article
              className={`glass-panel sx-stat-card ${
                metrics.currentStreak > 0 ? "sx-stat-card--streak-active" : ""
              }`}
            >
              <div className="sx-stat-top">
                <span className="sx-stat-icon sx-stat-icon--marigold">
                  <FlameIcon size={20} />
                </span>
                <span className="sx-stat-badge sx-stat-badge--marigold">
                  {metrics.currentStreak > 0 ? "Active Streak" : "Start Today"}
                </span>
              </div>
              <div className="sx-stat-value">
                {metrics.currentStreak} <span>days</span>
              </div>
              <p className="sx-stat-label">Current Streak</p>
            </article>

            <article className="glass-panel sx-stat-card">
              <div className="sx-stat-top">
                <span className="sx-stat-icon sx-stat-icon--lavender">
                  <TrophyIcon size={20} />
                </span>
                <span className="sx-stat-badge sx-stat-badge--lavender">
                  Personal Best
                </span>
              </div>
              <div className="sx-stat-value">
                {metrics.longestStreak} <span>days</span>
              </div>
              <p className="sx-stat-label">Longest Streak</p>
            </article>

            <article className="glass-panel sx-stat-card">
              <div className="sx-stat-top">
                <span className="sx-stat-icon sx-stat-icon--silver">
                  <CheckCircleIcon size={20} />
                </span>
                <span className="sx-stat-badge sx-stat-badge--silver">
                  {metrics.completionRate}% Done
                </span>
              </div>
              <div className="sx-stat-value">
                {metrics.completed} <span>/ {metrics.total}</span>
              </div>
              <p className="sx-stat-label">Completed Habits Today</p>
              <div className="sx-stat-progress-track" aria-hidden="true">
                <div
                  className="sx-stat-progress-fill"
                  style={{ width: `${metrics.completionRate}%` }}
                />
              </div>
            </article>
          </section>
        )}

        {/* Habits Grid */}
        {activeTab !== "analytics" && (
          <section className="sx-section" aria-labelledby="habits-section-title">
            <div className="sx-section-header">
              <div>
                <h2 id="habits-section-title" className="sx-section-title">
                  Today&apos;s Habits
                </h2>
                <p className="sx-section-subtitle">
                  {metrics.completed} of {metrics.total} completed today
                </p>
              </div>

              <div
                className="sx-filter-pills"
                role="group"
                aria-label="Filter habits by category"
              >
                {CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={categoryFilter === category}
                    className={`sx-filter-pill ${
                      categoryFilter === category ? "is-active" : ""
                    }`}
                    onClick={() => setCategoryFilter(category)}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            {filteredHabits.length === 0 ? (
              <div className="glass-panel sx-empty-state">
                <p>No habits in this category yet.</p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsModalOpen(true)}
                >
                  <PlusIcon size={15} />
                  <span>Create a Habit</span>
                </button>
              </div>
            ) : (
              <div className="sx-habits-grid">
                {filteredHabits.map((habit) => {
                  const isDone = habit.completedToday;
                  const yesterdayNote = isDone
                    ? "Completed today"
                    : habit.completedYesterday
                      ? "Done yesterday • Fresh for today"
                      : "Fresh for today";

                  return (
                    <article
                      key={habit.id}
                      className={`glass-panel sx-habit-card ${
                        isDone ? "is-completed" : ""
                      }`}
                    >
                      <div className="sx-habit-card-top">
                        <div className="sx-habit-identity">
                          <span className="sx-habit-icon">
                            <HabitCategoryIcon category={habit.category} size={18} />
                          </span>
                          <span className="sx-habit-category">{habit.category}</span>
                        </div>

                        <button
                          type="button"
                          className="sx-habit-delete"
                          onClick={() => handleDeleteHabit(habit.id)}
                          aria-label={`Delete ${habit.name}`}
                          title="Remove habit"
                        >
                          <TrashIcon size={15} />
                        </button>
                      </div>

                      <div className="sx-habit-body">
                        <h3 className="sx-habit-name">{habit.name}</h3>
                        <p className="sx-habit-schedule">
                          {habit.schedule} &middot;{" "}
                          <span className="sx-habit-day-status">{yesterdayNote}</span>
                        </p>
                      </div>

                      <div className="sx-habit-footer">
                        <div
                          className={`sx-streak-chip ${
                            habit.streak > 0 ? "is-lit" : ""
                          }`}
                        >
                          <FlameIcon size={14} />
                          <span>{habit.streak}d streak</span>
                        </div>

                        <button
                          type="button"
                          aria-pressed={isDone}
                          className={`sx-complete-btn ${isDone ? "is-done" : ""}`}
                          onClick={() => handleToggleHabit(habit.id)}
                        >
                          <span className="sx-complete-check" aria-hidden="true">
                            <CheckIcon size={13} />
                          </span>
                          <span>{isDone ? "Completed Today" : "Mark Today"}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Analytics & Progress */}
        {activeTab !== "habits" && (
          <section className="sx-section" aria-labelledby="analytics-section-title">
            <div className="sx-section-header">
              <div>
                <h2 id="analytics-section-title" className="sx-section-title">
                  Progress &amp; Analytics
                </h2>
                <p className="sx-section-subtitle">
                  Consistency trends across your active habits
                </p>
              </div>
            </div>
            <ProgressCharts habits={habits} weeklyHistory={weeklyHistory} />
          </section>
        )}
      </main>

      <HabitModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAddHabit={handleAddHabit}
      />
    </div>
  );
}

export default Dashboard;
