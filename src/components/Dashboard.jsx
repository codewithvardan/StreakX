import { useMemo, useState } from "react";
import { signOut } from "../lib/auth";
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

const DEFAULT_HABITS = [
  {
    id: "habit-meditate",
    name: "Morning Stillness",
    category: "Mindfulness",
    schedule: "Daily • 15 min",
    streak: 12,
    bestStreak: 18,
    completedToday: true,
  },
  {
    id: "habit-deep-work",
    name: "Deep Focus Sprint",
    category: "Deep Work",
    schedule: "Daily • 90 min",
    streak: 7,
    bestStreak: 14,
    completedToday: true,
  },
  {
    id: "habit-movement",
    name: "Strength & Mobility",
    category: "Fitness",
    schedule: "Daily • 40 min",
    streak: 5,
    bestStreak: 11,
    completedToday: false,
  },
  {
    id: "habit-hydration",
    name: "Evening Wind-Down",
    category: "Health",
    schedule: "Daily • 10:00 PM",
    streak: 9,
    bestStreak: 15,
    completedToday: false,
  },
];

const CATEGORIES = ["All", "Mindfulness", "Fitness", "Deep Work", "Health"];

function loadStoredHabits(userId) {
  try {
    const raw = localStorage.getItem(`streakx_habits_${userId}`);
    if (!raw) return DEFAULT_HABITS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_HABITS;
  } catch {
    return DEFAULT_HABITS;
  }
}

function saveStoredHabits(userId, habits) {
  try {
    localStorage.setItem(`streakx_habits_${userId}`, JSON.stringify(habits));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function Dashboard({ user }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [habits, setHabits] = useState(() => loadStoredHabits(user.id));
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [actionError, setActionError] = useState("");

  function updateHabits(updater) {
    setHabits((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      saveStoredHabits(user.id, next);
      return next;
    });
  }

  function handleToggleHabit(habitId) {
    updateHabits((prev) =>
      prev.map((habit) => {
        if (habit.id !== habitId) return habit;
        const nextCompleted = !habit.completedToday;
        const nextStreak = nextCompleted
          ? habit.streak + 1
          : Math.max(0, habit.streak - 1);
        const nextBest = Math.max(habit.bestStreak, nextStreak);
        return {
          ...habit,
          completedToday: nextCompleted,
          streak: nextStreak,
          bestStreak: nextBest,
        };
      })
    );
  }

  function handleAddHabit({ name, category, schedule }) {
    const newHabit = {
      id: `habit-${Date.now()}`,
      name,
      category,
      schedule,
      streak: 0,
      bestStreak: 0,
      completedToday: false,
    };
    updateHabits((prev) => [newHabit, ...prev]);
  }

  function handleDeleteHabit(habitId) {
    updateHabits((prev) => prev.filter((h) => h.id !== habitId));
  }

  function handleCompleteRemaining() {
    updateHabits((prev) =>
      prev.map((habit) => {
        if (habit.completedToday) return habit;
        const nextStreak = habit.streak + 1;
        return {
          ...habit,
          completedToday: true,
          streak: nextStreak,
          bestStreak: Math.max(habit.bestStreak, nextStreak),
        };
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

  const weeklyHistory = useMemo(() => {
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const todayIndex = new Date().getDay();
    const target = Math.max(habits.length, 1);
    const historicalRatios = [0.75, 0.5, 1, 0.75, 0.75, 1];

    return Array.from({ length: 7 }, (_, offset) => {
      const idx = (todayIndex - (6 - offset) + 7) % 7;
      const isToday = offset === 6;
      const completed = isToday
        ? metrics.completed
        : Math.max(1, Math.round(target * historicalRatios[offset]));

      return {
        label: dayNames[idx],
        completed: Math.min(completed, target),
        target,
        isToday,
      };
    });
  }, [habits.length, metrics.completed]);

  const filteredHabits = useMemo(() => {
    if (categoryFilter === "All") return habits;
    return habits.filter((h) => h.category === categoryFilter);
  }, [habits, categoryFilter]);

  const firstName = useMemo(() => {
    if (!user?.email) return "Creator";
    const handle = user.email.split("@")[0];
    return handle.charAt(0).toUpperCase() + handle.slice(1);
  }, [user]);

  const formattedDate = useMemo(() => {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    }).format(new Date());
  }, []);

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
                        <p className="sx-habit-schedule">{habit.schedule}</p>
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
                          <span>{isDone ? "Completed" : "Mark Done"}</span>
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
