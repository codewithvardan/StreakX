import { motion } from "framer-motion";
import AnimatedCounter from "./AnimatedCounter";
import "./ProgressCharts.css";

function ProgressCharts({
  habits,
  weeklyHistory,
  monthlyHeatmap,
  currentStreak,
  longestStreak,
  totalCompletedDays,
}) {
  const totalHabits = habits.length;
  const completedCount = habits.filter((h) => h.completedToday).length;
  const completionPct =
    totalHabits > 0 ? Math.round((completedCount / totalHabits) * 100) : 0;

  const ringRadius = 54;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (completionPct / 100) * ringCircumference;

  // Compute 7-day consistency average and trend
  const weeklyTotals = weeklyHistory.reduce(
    (acc, day) => {
      acc.completed += day.completed;
      acc.target += day.target;
      return acc;
    },
    { completed: 0, target: 0 }
  );
  const weeklyAvgPct =
    weeklyTotals.target > 0
      ? Math.round((weeklyTotals.completed / weeklyTotals.target) * 100)
      : 0;

  const firstHalf = weeklyHistory.slice(0, 4);
  const secondHalf = weeklyHistory.slice(4);
  const firstAvg =
    firstHalf.reduce((sum, d) => sum + d.completed / Math.max(d.target, 1), 0) /
    Math.max(firstHalf.length, 1);
  const secondAvg =
    secondHalf.reduce((sum, d) => sum + d.completed / Math.max(d.target, 1), 0) /
    Math.max(secondHalf.length, 1);
  const trendDelta = Math.round((secondAvg - firstAvg) * 100);

  // Current vs Longest Streak ratio
  const peakBase = Math.max(longestStreak, currentStreak, 1);
  const currentRatioPct = Math.round((currentStreak / peakBase) * 100);
  const longestRatioPct = longestStreak > 0 ? 100 : 0;

  // Category momentum breakdown
  const categoryStats = habits.reduce((acc, habit) => {
    const existing = acc[habit.category] || { total: 0, completed: 0 };
    existing.total += 1;
    if (habit.completedToday) existing.completed += 1;
    acc[habit.category] = existing;
    return acc;
  }, {});
  const categoryEntries = Object.entries(categoryStats);

  return (
    <section className="sx-analytics-stack" aria-label="Progress and consistency analytics">
      {/* Row 1: Weekly Consistency + Daily Momentum */}
      <div className="sx-charts-grid">
        <article className="surface-card sx-chart-card">
          <header className="sx-chart-header">
            <div>
              <p className="sx-chart-eyebrow">7-DAY OUTPUT</p>
              <h3 className="sx-chart-title">Weekly Consistency</h3>
              <p className="sx-chart-subtitle">
                Completed challenges vs. daily commitment ({weeklyAvgPct}% avg)
              </p>
            </div>

            <div className="sx-trend-pill" aria-label="Weekly trend">
              <span>
                {trendDelta >= 0 ? `+${trendDelta}%` : `${trendDelta}%`} vs early week
              </span>
            </div>
          </header>

          <div className="sx-bar-chart" role="img" aria-label="7-day habit completion bar chart">
            {weeklyHistory.map((day, idx) => {
              const target = Math.max(day.target, 1);
              const completedHeight = Math.min(
                100,
                Math.round((day.completed / target) * 100)
              );
              const isToday = day.isToday;

              return (
                <div
                  key={day.dateKey || day.label}
                  className={`sx-bar-col ${isToday ? "is-today" : ""}`}
                >
                  <span className="sx-bar-value">
                    {day.completed}/{day.target}
                  </span>
                  <div className="sx-bar-track">
                    <div
                      className="sx-bar-target"
                      style={{ height: "100%" }}
                      aria-hidden="true"
                    />
                    <motion.div
                      className="sx-bar-fill"
                      initial={{ height: 0 }}
                      animate={{ height: `${completedHeight}%` }}
                      transition={{
                        duration: 0.55,
                        delay: idx * 0.05,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    />
                  </div>
                  <span className="sx-bar-day">
                    {day.label}
                    {isToday ? " •" : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </article>

        <article className="surface-card sx-chart-card">
          <header className="sx-chart-header">
            <div>
              <p className="sx-chart-eyebrow">TODAY&apos;S EXECUTION</p>
              <h3 className="sx-chart-title">Daily Momentum</h3>
              <p className="sx-chart-subtitle">
                Completion rate across active categories
              </p>
            </div>
          </header>

          <div className="sx-ring-layout">
            <div className="sx-ring-wrap">
              <svg
                className="sx-ring-svg"
                width="142"
                height="142"
                viewBox="0 0 142 142"
                role="img"
                aria-label={`Daily completion ${completionPct} percent`}
              >
                <circle
                  className="sx-ring-track"
                  cx="71"
                  cy="71"
                  r={ringRadius}
                  strokeWidth="11"
                />
                <motion.circle
                  className="sx-ring-progress"
                  cx="71"
                  cy="71"
                  r={ringRadius}
                  strokeWidth="11"
                  strokeDasharray={ringCircumference}
                  initial={{ strokeDashoffset: ringCircumference }}
                  animate={{ strokeDashoffset: ringOffset }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
              <div className="sx-ring-center">
                <span className="sx-ring-pct">
                  <AnimatedCounter value={completionPct} suffix="%" />
                </span>
                <span className="sx-ring-label">
                  {completedCount} of {totalHabits}
                </span>
              </div>
            </div>

            <div className="sx-category-breakdown">
              {categoryEntries.length === 0 ? (
                <p className="sx-chart-empty">
                  Create a habit challenge to track category execution.
                </p>
              ) : (
                categoryEntries.map(([category, stats]) => {
                  const pct = Math.round((stats.completed / stats.total) * 100);
                  return (
                    <div key={category} className="sx-cat-row">
                      <div className="sx-cat-meta">
                        <span className="sx-cat-name">{category}</span>
                        <span className="sx-cat-ratio">
                          {stats.completed}/{stats.total} ({pct}%)
                        </span>
                      </div>
                      <div className="sx-cat-bar-track">
                        <motion.div
                          className="sx-cat-bar-fill"
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </article>
      </div>

      {/* Row 2: Monthly Activity Heatmap + Current vs Longest Streak */}
      <div className="sx-charts-grid sx-charts-grid--bottom">
        <article className="surface-card sx-chart-card">
          <header className="sx-chart-header">
            <div>
              <p className="sx-chart-eyebrow">28-DAY DISCIPLINE GRID</p>
              <h3 className="sx-chart-title">Monthly Activity Heatmap</h3>
              <p className="sx-chart-subtitle">
                Every logged day across your habit history ({totalCompletedDays} active days)
              </p>
            </div>

            <div className="sx-heatmap-legend" aria-label="Heatmap intensity legend">
              <span>Less</span>
              <span className="sx-heat-cell sx-heat-level-0" />
              <span className="sx-heat-cell sx-heat-level-1" />
              <span className="sx-heat-cell sx-heat-level-2" />
              <span className="sx-heat-cell sx-heat-level-3" />
              <span className="sx-heat-cell sx-heat-level-4" />
              <span>All Done</span>
            </div>
          </header>

          <div className="sx-heatmap-grid" role="grid" aria-label="28-day activity heatmap">
            {monthlyHeatmap.map((cell, idx) => (
              <motion.div
                key={cell.dateKey}
                className={`sx-heatmap-tile sx-heat-level-${cell.level} ${
                  cell.isToday ? "is-today" : ""
                }`}
                title={`${cell.formatted}: ${cell.completed}/${cell.target} completed`}
                aria-label={`${cell.formatted}: ${cell.completed} of ${cell.target} habits completed`}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  duration: 0.25,
                  delay: Math.min(idx * 0.012, 0.3),
                }}
              >
                <span className="sx-heatmap-day">{cell.dayNumber}</span>
              </motion.div>
            ))}
          </div>
        </article>

        <article className="surface-card sx-chart-card">
          <header className="sx-chart-header">
            <div>
              <p className="sx-chart-eyebrow">STREAK BENCHMARK</p>
              <h3 className="sx-chart-title">Current vs. Longest Streak</h3>
              <p className="sx-chart-subtitle">
                Chase your record. Outlast your previous best.
              </p>
            </div>
          </header>

          <div className="sx-streak-compare">
            <div className="sx-compare-row">
              <div className="sx-compare-head">
                <span className="sx-compare-label">Current Active Streak</span>
                <span className="sx-compare-num sx-compare-num--amber">
                  <AnimatedCounter value={currentStreak} suffix="d" />
                </span>
              </div>
              <div className="sx-compare-track">
                <motion.div
                  className="sx-compare-fill sx-compare-fill--amber"
                  initial={{ width: 0 }}
                  animate={{ width: `${currentRatioPct}%` }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </div>

            <div className="sx-compare-row">
              <div className="sx-compare-head">
                <span className="sx-compare-label">Longest All-Time Streak</span>
                <span className="sx-compare-num">
                  <AnimatedCounter value={longestStreak} suffix="d" />
                </span>
              </div>
              <div className="sx-compare-track">
                <motion.div
                  className="sx-compare-fill sx-compare-fill--lavender"
                  initial={{ width: 0 }}
                  animate={{ width: `${longestRatioPct}%` }}
                  transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </div>

            <div className="sx-compare-callout">
              {currentStreak >= longestStreak && longestStreak > 0 ? (
                <p>
                  <strong>At peak record.</strong> Keep today locked in to set a new
                  all-time standard.
                </p>
              ) : longestStreak > 0 ? (
                <p>
                  <strong>{longestStreak - currentStreak} days</strong> away from
                  matching your personal record of {longestStreak} days.
                </p>
              ) : (
                <p>Complete your first habit today to put day 1 on the board.</p>
              )}
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

export default ProgressCharts;
