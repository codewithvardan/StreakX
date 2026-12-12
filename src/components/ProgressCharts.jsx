import "./ProgressCharts.css";

function ProgressCharts({ habits, weeklyHistory }) {
  const totalHabits = habits.length;
  const completedCount = habits.filter((h) => h.completedToday).length;
  const completionPct =
    totalHabits > 0 ? Math.round((completedCount / totalHabits) * 100) : 0;

  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (completionPct / 100) * ringCircumference;

  // Group habits by category for supporting bar breakdown
  const categoryStats = habits.reduce((acc, habit) => {
    const existing = acc[habit.category] || { total: 0, completed: 0 };
    existing.total += 1;
    if (habit.completedToday) existing.completed += 1;
    acc[habit.category] = existing;
    return acc;
  }, {});

  const categoryEntries = Object.entries(categoryStats);

  return (
    <section className="sx-charts-grid" aria-label="Progress and consistency analytics">
      <article className="glass-panel sx-chart-card">
        <header className="sx-chart-header">
          <div>
            <h3 className="sx-chart-title">Weekly Consistency</h3>
            <p className="sx-chart-subtitle">
              Completed habits vs. daily target over the last 7 days
            </p>
          </div>

          <div className="sx-chart-legend" aria-label="Chart legend">
            <span className="sx-legend-item">
              <span className="sx-legend-swatch sx-legend-swatch--marigold" />
              Completed
            </span>
            <span className="sx-legend-item">
              <span className="sx-legend-swatch sx-legend-swatch--lavender" />
              Target
            </span>
          </div>
        </header>

        <div className="sx-bar-chart" role="img" aria-label="7-day habit completion bar chart">
          {weeklyHistory.map((day) => {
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
                  <div
                    className="sx-bar-fill"
                    style={{ height: `${completedHeight}%` }}
                  />
                </div>
                <span className="sx-bar-day">
                  {day.label}
                  {isToday ? " (Today)" : ""}
                </span>
              </div>
            );
          })}
        </div>
      </article>

      <article className="glass-panel sx-chart-card sx-chart-card--ring">
        <header className="sx-chart-header">
          <div>
            <h3 className="sx-chart-title">Daily Momentum</h3>
            <p className="sx-chart-subtitle">
              Today&apos;s completion &amp; focus areas
            </p>
          </div>
        </header>

        <div className="sx-ring-layout">
          <div className="sx-ring-wrap">
            <svg
              className="sx-ring-svg"
              width="136"
              height="136"
              viewBox="0 0 136 136"
              role="img"
              aria-label={`Daily completion ${completionPct} percent`}
            >
              <circle
                className="sx-ring-track"
                cx="68"
                cy="68"
                r={ringRadius}
                strokeWidth="10"
              />
              <circle
                className="sx-ring-progress"
                cx="68"
                cy="68"
                r={ringRadius}
                strokeWidth="10"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <div className="sx-ring-center">
              <span className="sx-ring-pct">{completionPct}%</span>
              <span className="sx-ring-label">
                {completedCount} of {totalHabits}
              </span>
            </div>
          </div>

          <div className="sx-category-breakdown">
            {categoryEntries.length === 0 ? (
              <p className="sx-chart-empty">Add a habit to track category momentum.</p>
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
                      <div
                        className="sx-cat-bar-fill"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </article>
    </section>
  );
}

export default ProgressCharts;
