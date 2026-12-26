import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { buildContributionGrid } from "../lib/habits";
import AnimatedCounter from "./AnimatedCounter";
import "./ContributionGraph.css";

const RANGE_OPTIONS = [
  { id: "12w", label: "3M", weeks: 12 },
  { id: "26w", label: "6M", weeks: 26 },
  { id: "52w", label: "1Y", weeks: 52 },
];

const WEEKDAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];

function ContributionGraph({ habits, todayKey }) {
  const [rangeId, setRangeId] = useState("52w");
  const [selectedCell, setSelectedCell] = useState(null);
  const [scrollPct, setScrollPct] = useState(100);
  const [canScroll, setCanScroll] = useState(false);
  const scrollerRef = useRef(null);

  const activeRange =
    RANGE_OPTIONS.find((opt) => opt.id === rangeId) || RANGE_OPTIONS[2];

  const gridData = useMemo(
    () => buildContributionGrid(habits, todayKey, activeRange.weeks),
    [habits, todayKey, activeRange.weeks]
  );

  // Sync scroll-to-latest (today) whenever timeframe changes or mounted
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    function updateMetrics() {
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      setCanScroll(maxScroll > 4);
      setScrollPct(maxScroll > 0 ? Math.round((el.scrollLeft / maxScroll) * 100) : 100);
    }

    el.scrollLeft = el.scrollWidth;
    updateMetrics();

    el.addEventListener("scroll", updateMetrics, { passive: true });
    window.addEventListener("resize", updateMetrics);
    return () => {
      el.removeEventListener("scroll", updateMetrics);
      window.removeEventListener("resize", updateMetrics);
    };
  }, [activeRange.weeks]);

  function handleSlide(direction) {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(180, Math.round(el.clientWidth * 0.65));
    el.scrollBy({
      left: direction * distance,
      behavior: "smooth",
    });
  }

  function handleSliderChange(e) {
    const pct = Number(e.target.value);
    setScrollPct(pct);
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    el.scrollLeft = (pct / 100) * maxScroll;
  }

  const columnWidth = activeRange.weeks <= 12 ? 22 : activeRange.weeks <= 26 ? 18 : 16;

  return (
    <section
      className="surface-card sx-contrib-card"
      aria-labelledby="contrib-heading"
    >
      <header className="sx-contrib-header">
        <div>
          <p className="sx-contrib-eyebrow">CONTRIBUTION SLIDE</p>
          <h2 id="contrib-heading" className="sx-contrib-title">
            <span className="sx-contrib-count">
              <AnimatedCounter value={gridData.totalCheckIns} />
            </span>{" "}
            check-ins in the last {activeRange.label}
          </h2>
          <p className="sx-contrib-subtitle">
            {gridData.activeDays} active days &middot; Best day:{" "}
            {gridData.bestDayCount} habit{gridData.bestDayCount === 1 ? "" : "s"}
          </p>
        </div>

        <div className="sx-contrib-controls">
          <div
            className="sx-contrib-ranges"
            role="group"
            aria-label="Contribution timeframe"
          >
            {RANGE_OPTIONS.map((opt) => {
              const isSelected = opt.id === rangeId;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={isSelected}
                  className={`sx-contrib-range-btn ${isSelected ? "is-active" : ""}`}
                  onClick={() => setRangeId(opt.id)}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="sx-contrib-range-bg"
                      className="sx-contrib-range-bg"
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                    />
                  )}
                  <span className="sx-contrib-range-text">{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="sx-contrib-arrows">
            <button
              type="button"
              className="sx-slide-btn"
              onClick={() => handleSlide(-1)}
              aria-label="Slide to earlier weeks"
              title="Earlier weeks"
            >
              &#8592;
            </button>
            <button
              type="button"
              className="sx-slide-btn"
              onClick={() => handleSlide(1)}
              aria-label="Slide to recent weeks"
              title="Recent weeks"
            >
              &#8594;
            </button>
          </div>
        </div>
      </header>

      <div className="sx-contrib-board">
        <div className="sx-contrib-weekdays" aria-hidden="true">
          {WEEKDAY_LABELS.map((day, idx) => (
            <span
              key={idx}
              className="sx-contrib-weekday"
              style={{ height: `${columnWidth - 3}px` }}
            >
              {day}
            </span>
          ))}
        </div>

        <div
          ref={scrollerRef}
          className="sx-contrib-scroller"
          tabIndex={0}
          aria-label="Scrollable habit contribution calendar"
        >
          <div className="sx-contrib-inner">
            <div
              className="sx-contrib-months"
              style={{
                width: `${gridData.weeks.length * columnWidth}px`,
              }}
              aria-hidden="true"
            >
              {gridData.monthLabels.map((month) => (
                <span
                  key={`${month.weekIndex}-${month.label}`}
                  className="sx-contrib-month"
                  style={{ left: `${month.weekIndex * columnWidth}px` }}
                >
                  {month.label}
                </span>
              ))}
            </div>

            <div className="sx-contrib-weeks" role="grid">
              {gridData.weeks.map((week, weekIdx) => (
                <div key={weekIdx} className="sx-contrib-col" role="row">
                  {week.map((cell) => {
                    const label = cell.isFuture
                      ? `${cell.formatted} (upcoming)`
                      : `${cell.completed} of ${cell.target} habits completed on ${cell.formatted}`;

                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        role="gridcell"
                        disabled={cell.isFuture}
                        style={{
                          width: `${columnWidth - 3}px`,
                          height: `${columnWidth - 3}px`,
                        }}
                        className={`sx-contrib-cell sx-contrib-level-${cell.level} ${
                          cell.isToday ? "is-today" : ""
                        } ${cell.isFuture ? "is-future" : ""}`}
                        aria-label={label}
                        title={label}
                        onMouseEnter={() => {
                          if (!cell.isFuture) setSelectedCell(cell);
                        }}
                        onFocus={() => {
                          if (!cell.isFuture) setSelectedCell(cell);
                        }}
                        onClick={() => {
                          if (!cell.isFuture) setSelectedCell(cell);
                        }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {canScroll && (
        <div className="sx-contrib-slider-row">
          <span className="sx-contrib-slider-edge">Older</span>
          <input
            type="range"
            min="0"
            max="100"
            value={scrollPct}
            onChange={handleSliderChange}
            className="sx-contrib-slider"
            aria-label="Slide through contribution weeks"
          />
          <span className="sx-contrib-slider-edge">Today</span>
        </div>
      )}

      <footer className="sx-contrib-footer">
        <p className="sx-contrib-readout" aria-live="polite">
          {selectedCell ? (
            <>
              <strong>{selectedCell.formatted}:</strong>{" "}
              {selectedCell.completed} of {selectedCell.target} habit
              {selectedCell.target === 1 ? "" : "s"} completed
            </>
          ) : (
            "Hover or tap any square to inspect daily completions."
          )}
        </p>

        <div className="sx-contrib-legend" aria-label="Contribution intensity legend">
          <span>Less</span>
          <span className="sx-contrib-swatch sx-contrib-level-0" />
          <span className="sx-contrib-swatch sx-contrib-level-1" />
          <span className="sx-contrib-swatch sx-contrib-level-2" />
          <span className="sx-contrib-swatch sx-contrib-level-3" />
          <span className="sx-contrib-swatch sx-contrib-level-4" />
          <span>More</span>
        </div>
      </footer>
    </section>
  );
}

export default ContributionGraph;
