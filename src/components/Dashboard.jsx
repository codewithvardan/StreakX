import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { signOut } from "../lib/auth";
import {
  buildMonthlyHeatmap,
  buildWeeklyHistory,
  computeHabitStats,
  formatReadableDate,
  getLocalDateKey,
  getTotalCompletedDays,
  loadStoredHabits,
  saveStoredHabits,
  toggleHabitCompletion,
  updateHabitDetails,
} from "../lib/habits";
import AnimatedCounter from "./AnimatedCounter";
import ContributionGraph from "./ContributionGraph";
import HabitModal from "./HabitModal";
import {
  AwardIcon,
  CheckCircleIcon,
  CheckIcon,
  EditIcon,
  FlameIcon,
  HabitCategoryIcon,
  PlusIcon,
  StreakBoltIcon,
  TargetIcon,
  TrashIcon,
  TrophyIcon,
} from "./Icons";
import Navbar from "./Navbar";
import ProgressCharts from "./ProgressCharts";
import "./Dashboard.css";

const CATEGORIES = ["All", "Mindfulness", "Fitness", "Deep Work", "Health"];
const MILESTONES = [3, 7, 14, 21, 30, 60, 100];

function getNextMilestone(streak) {
  return MILESTONES.find((m) => m > streak) || streak + 30;
}

function getMotivationalLine({ total, completed, completionRate }) {
  if (total === 0) {
    return "One day at a time. One streak at a time. Add your first daily challenge.";
  }
  if (completed === 0) {
    return "Nobody is coming. Show up for yourself.";
  }
  if (completionRate < 50) {
    return "You said you'd do it. Now prove it.";
  }
  if (completionRate < 100) {
    return "Discipline is doing it even when you don't feel like it.";
  }
  return "Your consistency is your advantage. Today is locked in.";
}

const sectionVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.38,
      delay,
      ease: [0.22, 1, 0.36, 1],
    },
  }),
};

function Dashboard({ user }) {
  const [todayKey, setTodayKey] = useState(() => getLocalDateKey());
  const [activeTab, setActiveTab] = useState("overview");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [rawHabits, setRawHabits] = useState(() =>
    loadStoredHabits(user.id, getLocalDateKey())
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const [actionError, setActionError] = useState("");
  const [achievement, setAchievement] = useState(null);

  // Roll over automatically to a fresh day when the calendar date changes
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

  // Auto-dismiss achievement banner cleanly
  useEffect(() => {
    if (!achievement) return;
    const timer = window.setTimeout(() => setAchievement(null), 5000);
    return () => window.clearTimeout(timer);
  }, [achievement]);

  function updateHabits(updater) {
    setRawHabits((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      saveStoredHabits(user.id, next);
      return next;
    });
  }

  function evaluateAchievement(nextRawHabits, toggledId, wasCompletedBefore) {
    if (wasCompletedBefore) return;

    const statsList = nextRawHabits.map((h) => computeHabitStats(h, todayKey));
    const toggledStats = statsList.find((h) => h.id === toggledId);
    const allCompleted =
      statsList.length > 0 && statsList.every((h) => h.completedToday);

    if (allCompleted) {
      setAchievement({
        title: "DAILY LOCK-IN COMPLETE",
        detail: `All ${statsList.length} challenges completed today. No excuses.`,
      });
      return;
    }

    if (toggledStats && MILESTONES.includes(toggledStats.streak)) {
      setAchievement({
        title: `${toggledStats.streak}-DAY STREAK MILESTONE`,
        detail: `${toggledStats.name} just hit ${toggledStats.streak} consecutive days.`,
      });
    }
  }

  function handleToggleHabit(habitId) {
    const targetBefore = rawHabits.find((h) => h.id === habitId);
    const wasCompleted = targetBefore
      ? computeHabitStats(targetBefore, todayKey).completedToday
      : false;

    const next = rawHabits.map((habit) =>
      habit.id === habitId ? toggleHabitCompletion(habit, todayKey) : habit
    );
    setRawHabits(next);
    saveStoredHabits(user.id, next);
    evaluateAchievement(next, habitId, wasCompleted);
  }

  function handleSaveHabit({ id, name, category, schedule }) {
    if (id) {
      updateHabits((prev) =>
        prev.map((habit) =>
          habit.id === id
            ? updateHabitDetails(habit, { name, category, schedule })
            : habit
        )
      );
      return;
    }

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

  function handleOpenCreate() {
    setEditingHabit(null);
    setIsModalOpen(true);
  }

  function handleOpenEdit(habit) {
    setEditingHabit(habit);
    setIsModalOpen(true);
  }

  function handleDeleteHabit(habitId) {
    updateHabits((prev) => prev.filter((h) => h.id !== habitId));
  }

  function handleCompleteRemaining() {
    const next = rawHabits.map((habit) => {
      const stats = computeHabitStats(habit, todayKey);
      return stats.completedToday
        ? habit
        : toggleHabitCompletion(habit, todayKey);
    });
    setRawHabits(next);
    saveStoredHabits(user.id, next);

    if (next.length > 0) {
      setAchievement({
        title: "DAILY LOCK-IN COMPLETE",
        detail: `All ${next.length} challenges completed today. Keep showing up.`,
      });
    }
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
    const activeStreaksCount = habits.filter((h) => h.streak > 0).length;
    const currentStreak = habits.reduce(
      (max, h) => Math.max(max, h.streak),
      0
    );
    const longestStreak = habits.reduce(
      (max, h) => Math.max(max, h.bestStreak),
      0
    );
    const totalCompletedDays = getTotalCompletedDays(rawHabits);
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      total,
      completed,
      activeStreaksCount,
      currentStreak,
      longestStreak,
      totalCompletedDays,
      completionRate,
    };
  }, [habits, rawHabits]);

  const weeklyHistory = useMemo(
    () => buildWeeklyHistory(rawHabits, todayKey),
    [rawHabits, todayKey]
  );

  const monthlyHeatmap = useMemo(
    () => buildMonthlyHeatmap(rawHabits, todayKey, 28),
    [rawHabits, todayKey]
  );

  const filteredHabits = useMemo(() => {
    if (categoryFilter === "All") return habits;
    return habits.filter((h) => h.category === categoryFilter);
  }, [habits, categoryFilter]);

  const firstName = useMemo(() => {
    if (!user?.email) return "Athlete";
    const handle = user.email.split("@")[0];
    return handle.charAt(0).toUpperCase() + handle.slice(1);
  }, [user]);

  const formattedDate = useMemo(() => formatReadableDate(todayKey), [todayKey]);
  const motivationalLine = useMemo(
    () => getMotivationalLine(metrics),
    [metrics]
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
        {/* Motivational Command Header */}
        <motion.section
          className="sx-hero-header"
          aria-labelledby="dashboard-heading"
          variants={sectionVariants}
          initial="hidden"
          animate="visible"
          custom={0}
        >
          <div className="sx-hero-copy">
            <div className="sx-hero-meta-row">
              <span className="sx-date-eyebrow">{formattedDate}</span>
              <span className="sx-operator-tag">
                OPERATOR: <strong>{firstName.toUpperCase()}</strong>
              </span>
            </div>

            <h1 id="dashboard-heading" className="sx-welcome-title">
              STOP WAITING. <span>START SHOWING UP.</span>
            </h1>

            <p className="sx-welcome-subtitle">
              Your future is built by what you do today.
            </p>

            <div className="sx-motivation-bar" role="note">
              <StreakBoltIcon size={15} />
              <span>{motivationalLine}</span>
            </div>
          </div>

          <div className="sx-hero-actions">
            {hasRemaining && (
              <motion.button
                type="button"
                className="btn btn-secondary"
                onClick={handleCompleteRemaining}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
              >
                <CheckIcon size={15} />
                <span>Lock All Remaining</span>
              </motion.button>
            )}
            <motion.button
              type="button"
              className="btn btn-primary"
              onClick={handleOpenCreate}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
            >
              <PlusIcon size={16} />
              <span>New Challenge</span>
            </motion.button>
          </div>
        </motion.section>

        {/* Achievement Unlock Notification */}
        <AnimatePresence>
          {achievement && (
            <motion.div
              className="sx-achievement-banner"
              role="status"
              initial={{ opacity: 0, y: -12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="sx-achievement-icon" aria-hidden="true">
                <AwardIcon size={20} />
              </span>
              <div className="sx-achievement-copy">
                <strong>{achievement.title}</strong>
                <span>{achievement.detail}</span>
              </div>
              <button
                type="button"
                className="sx-achievement-dismiss"
                onClick={() => setAchievement(null)}
                aria-label="Dismiss achievement notification"
              >
                Dismiss
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {actionError && (
          <div className="status-banner status-banner--error" role="alert">
            <span>
              <strong>Error:</strong> {actionError}
            </span>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            className="sx-tab-content"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Performance Metrics Deck (6 KPIs) */}
            {activeTab !== "habits" && (
              <motion.section
                className="sx-metrics-section"
                aria-label="Performance metrics"
                variants={sectionVariants}
                initial="hidden"
                animate="visible"
                custom={0.06}
              >
                <div className="sx-stats-primary">
                  <article
                    className={`surface-card sx-stat-card sx-stat-card--hero ${
                      metrics.currentStreak > 0 ? "sx-stat-card--streak-active" : ""
                    }`}
                  >
                    <div className="sx-stat-top">
                      <span className="sx-stat-icon sx-stat-icon--amber">
                        <FlameIcon size={20} />
                      </span>
                      <span className="sx-stat-badge sx-stat-badge--amber">
                        {metrics.currentStreak > 0 ? "STREAK LIVE" : "DAY ZERO"}
                      </span>
                    </div>
                    <div className="sx-stat-oversized">
                      <AnimatedCounter value={metrics.currentStreak} />
                      <span>DAYS</span>
                    </div>
                    <p className="sx-stat-label">Current Streak</p>
                  </article>

                  <article className="surface-card sx-stat-card sx-stat-card--hero">
                    <div className="sx-stat-top">
                      <span className="sx-stat-icon sx-stat-icon--lavender">
                        <TrophyIcon size={20} />
                      </span>
                      <span className="sx-stat-badge sx-stat-badge--lavender">
                        ALL-TIME RECORD
                      </span>
                    </div>
                    <div className="sx-stat-oversized">
                      <AnimatedCounter value={metrics.longestStreak} />
                      <span>DAYS</span>
                    </div>
                    <p className="sx-stat-label">Longest Streak</p>
                  </article>

                  <article className="surface-card sx-stat-card sx-stat-card--hero">
                    <div className="sx-stat-top">
                      <span className="sx-stat-icon sx-stat-icon--amber">
                        <TargetIcon size={20} />
                      </span>
                      <span className="sx-stat-badge sx-stat-badge--neutral">
                        TODAY&apos;S SCORE
                      </span>
                    </div>
                    <div className="sx-stat-oversized">
                      <AnimatedCounter value={metrics.completionRate} suffix="%" />
                    </div>
                    <p className="sx-stat-label">Today&apos;s Completion Rate</p>
                    <div className="sx-stat-progress-track" aria-hidden="true">
                      <motion.div
                        className="sx-stat-progress-fill"
                        initial={{ width: 0 }}
                        animate={{ width: `${metrics.completionRate}%` }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </div>
                  </article>
                </div>

                <div className="sx-stats-secondary">
                  <article className="surface-card sx-mini-stat">
                    <span className="sx-mini-label">Total Completed Days</span>
                    <div className="sx-mini-value">
                      <AnimatedCounter value={metrics.totalCompletedDays} />
                      <span>logged</span>
                    </div>
                  </article>

                  <article className="surface-card sx-mini-stat">
                    <span className="sx-mini-label">Active Habits</span>
                    <div className="sx-mini-value">
                      <AnimatedCounter value={metrics.total} />
                      <span>{metrics.activeStreaksCount} with active streaks</span>
                    </div>
                  </article>

                  <article className="surface-card sx-mini-stat">
                    <span className="sx-mini-label">Daily Progress</span>
                    <div className="sx-mini-value">
                      <AnimatedCounter value={metrics.completed} />
                      <span>/ {metrics.total} executed today</span>
                    </div>
                    <div className="sx-stat-progress-track" aria-hidden="true">
                      <motion.div
                        className="sx-stat-progress-fill"
                        initial={{ width: 0 }}
                        animate={{ width: `${metrics.completionRate}%` }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </div>
                  </article>
                </div>
              </motion.section>
            )}

            {/* GitHub-Style Contribution Slide */}
            {activeTab !== "habits" && (
              <motion.div
                variants={sectionVariants}
                initial="hidden"
                animate="visible"
                custom={0.1}
              >
                <ContributionGraph habits={rawHabits} todayKey={todayKey} />
              </motion.div>
            )}

            {/* Daily Challenges (Habit Cards) */}
            {activeTab !== "analytics" && (
              <motion.section
                className="sx-section"
                aria-labelledby="habits-section-title"
                variants={sectionVariants}
                initial="hidden"
                animate="visible"
                custom={0.12}
              >
                <div className="sx-section-header">
                  <div>
                    <p className="sx-section-eyebrow">DAILY CHALLENGES</p>
                    <h2 id="habits-section-title" className="sx-section-title">
                      Today&apos;s Non-Negotiables
                    </h2>
                    <p className="sx-section-subtitle">
                      {metrics.completed} of {metrics.total} locked in today
                    </p>
                  </div>

                  <div
                    className="sx-filter-pills"
                    role="group"
                    aria-label="Filter habits by category"
                  >
                    {CATEGORIES.map((category) => {
                      const isSelected = categoryFilter === category;
                      return (
                        <button
                          key={category}
                          type="button"
                          aria-pressed={isSelected}
                          className={`sx-filter-pill ${isSelected ? "is-active" : ""}`}
                          onClick={() => setCategoryFilter(category)}
                        >
                          {isSelected && (
                            <motion.span
                              layoutId="sx-filter-pill-bg"
                              className="sx-filter-pill-bg"
                              transition={{ type: "spring", stiffness: 450, damping: 34 }}
                            />
                          )}
                          <span className="sx-filter-pill-text">{category}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {filteredHabits.length === 0 ? (
                  <div className="surface-card sx-empty-state">
                    <CheckCircleIcon size={26} />
                    <p>
                      {habits.length === 0
                        ? "No habits yet. Create your first daily challenge to start Day 1."
                        : "No challenges in this category yet. Set a standard now."}
                    </p>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleOpenCreate}
                    >
                      <PlusIcon size={15} />
                      <span>Create Challenge</span>
                    </button>
                  </div>
                ) : (
                  <div className="sx-habits-grid">
                    {filteredHabits.map((habit, index) => {
                      const isDone = habit.completedToday;
                      const nextMilestone = getNextMilestone(habit.streak);
                      const milestonePct = Math.min(
                        100,
                        Math.round((habit.streak / nextMilestone) * 100)
                      );
                      const statusLabel = isDone
                        ? "LOCKED IN"
                        : habit.completedYesterday
                          ? "YESTERDAY DONE • MARK TODAY"
                          : "PENDING TODAY";

                      return (
                        <motion.article
                          key={habit.id}
                          layout
                          className={`surface-card sx-habit-card ${
                            isDone ? "is-completed" : ""
                          }`}
                          initial={{ opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.3,
                            delay: Math.min(index * 0.05, 0.25),
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          whileHover={{ y: -3 }}
                        >
                          <div className="sx-habit-card-top">
                            <div className="sx-habit-identity">
                              <span className="sx-habit-icon">
                                <HabitCategoryIcon category={habit.category} size={18} />
                              </span>
                              <span className="sx-habit-category">
                                {habit.category}
                              </span>
                              <span
                                className={`sx-habit-status-tag ${
                                  isDone ? "is-done" : ""
                                }`}
                              >
                                {statusLabel}
                              </span>
                            </div>

                            <div className="sx-habit-actions">
                              <button
                                type="button"
                                className="sx-habit-icon-btn"
                                onClick={() => handleOpenEdit(habit)}
                                aria-label={`Edit ${habit.name}`}
                                title="Edit challenge"
                              >
                                <EditIcon size={15} />
                              </button>
                              <button
                                type="button"
                                className="sx-habit-icon-btn sx-habit-icon-btn--danger"
                                onClick={() => handleDeleteHabit(habit.id)}
                                aria-label={`Delete ${habit.name}`}
                                title="Remove challenge"
                              >
                                <TrashIcon size={15} />
                              </button>
                            </div>
                          </div>

                          <div className="sx-habit-body">
                            <h3 className="sx-habit-name">{habit.name}</h3>
                            <p className="sx-habit-schedule">{habit.schedule}</p>
                          </div>

                          <div className="sx-habit-progress">
                            <div className="sx-habit-progress-meta">
                              <span>Milestone Target</span>
                              <span>
                                {habit.streak} / {nextMilestone} days
                              </span>
                            </div>
                            <div className="sx-habit-progress-track">
                              <motion.div
                                className="sx-habit-progress-fill"
                                initial={false}
                                animate={{ width: `${milestonePct}%` }}
                                transition={{
                                  duration: 0.45,
                                  ease: [0.22, 1, 0.36, 1],
                                }}
                              />
                            </div>
                          </div>

                          <div className="sx-habit-footer">
                            <div
                              className={`sx-streak-chip ${
                                habit.streak > 0 ? "is-lit" : ""
                              }`}
                            >
                              <FlameIcon size={15} />
                              <span className="sx-streak-num">{habit.streak}d</span>
                              <span className="sx-streak-text">streak</span>
                            </div>

                            <motion.button
                              type="button"
                              aria-pressed={isDone}
                              className={`sx-complete-btn ${isDone ? "is-done" : ""}`}
                              onClick={() => handleToggleHabit(habit.id)}
                              whileTap={{ scale: 0.96 }}
                            >
                              <span className="sx-complete-check" aria-hidden="true">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                                  <motion.path
                                    d="M20 6L9 17l-5-5"
                                    stroke="currentColor"
                                    strokeWidth="2.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    initial={false}
                                    animate={{ pathLength: isDone ? 1 : 0 }}
                                    transition={{ duration: 0.24 }}
                                  />
                                </svg>
                              </span>
                              <span>{isDone ? "Completed Today" : "Mark Today"}</span>
                            </motion.button>
                          </div>
                        </motion.article>
                      );
                    })}
                  </div>
                )}
              </motion.section>
            )}

            {/* Progress & Analytics */}
            {activeTab !== "habits" && (
              <motion.section
                className="sx-section"
                aria-labelledby="analytics-section-title"
                variants={sectionVariants}
                initial="hidden"
                animate="visible"
                custom={0.18}
              >
                <div className="sx-section-header">
                  <div>
                    <p className="sx-section-eyebrow">PERFORMANCE TELEMETRY</p>
                    <h2 id="analytics-section-title" className="sx-section-title">
                      Consistency &amp; Momentum
                    </h2>
                    <p className="sx-section-subtitle">
                      Real execution metrics across your active habits
                    </p>
                  </div>
                </div>
                <ProgressCharts
                  habits={habits}
                  weeklyHistory={weeklyHistory}
                  monthlyHeatmap={monthlyHeatmap}
                  currentStreak={metrics.currentStreak}
                  longestStreak={metrics.longestStreak}
                  totalCompletedDays={metrics.totalCompletedDays}
                />
              </motion.section>
            )}
          </motion.div>
        </AnimatePresence>

        <footer className="sx-footer">
          <span>LOCK IN. STAY DISCIPLINED. KEEP SHOWING UP.</span>
        </footer>
      </main>

      <HabitModal
        isOpen={isModalOpen}
        editingHabit={editingHabit}
        onClose={() => {
          setIsModalOpen(false);
          setEditingHabit(null);
        }}
        onSaveHabit={handleSaveHabit}
      />
    </div>
  );
}

export default Dashboard;
