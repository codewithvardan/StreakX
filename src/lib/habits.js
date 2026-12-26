export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function shiftDateKey(dateKey, deltaDays) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const shifted = new Date(year, month - 1, day + deltaDays);
  return getLocalDateKey(shifted);
}

export function formatDayShort(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(date);
}

export function formatReadableDate(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(date);
}

function buildPastDateRange(todayKey, daysBackCount) {
  const dates = [];
  for (let i = daysBackCount; i >= 1; i -= 1) {
    dates.push(shiftDateKey(todayKey, -i));
  }
  return dates;
}

export function createDefaultHabits(todayKey = getLocalDateKey()) {
  return [
    {
      id: "habit-meditate",
      name: "Morning Stillness",
      category: "Mindfulness",
      schedule: "Daily • 15 min",
      completedDates: buildPastDateRange(todayKey, 5),
      bestStreak: 12,
      legacyStreakOffset: 0,
      legacyAnchorDate: null,
    },
    {
      id: "habit-deep-work",
      name: "Deep Focus Sprint",
      category: "Deep Work",
      schedule: "Daily • 90 min",
      completedDates: buildPastDateRange(todayKey, 3),
      bestStreak: 9,
      legacyStreakOffset: 0,
      legacyAnchorDate: null,
    },
    {
      id: "habit-movement",
      name: "Strength & Mobility",
      category: "Fitness",
      schedule: "Daily • 40 min",
      completedDates: [shiftDateKey(todayKey, -3), shiftDateKey(todayKey, -2)],
      bestStreak: 7,
      legacyStreakOffset: 0,
      legacyAnchorDate: null,
    },
    {
      id: "habit-hydration",
      name: "Evening Wind-Down",
      category: "Health",
      schedule: "Daily • 10:00 PM",
      completedDates: [shiftDateKey(todayKey, -1)],
      bestStreak: 6,
      legacyStreakOffset: 0,
      legacyAnchorDate: null,
    },
  ];
}

export function normalizeHabit(rawHabit, todayKey = getLocalDateKey()) {
  if (!rawHabit || typeof rawHabit !== "object") return null;

  if (Array.isArray(rawHabit.completedDates)) {
    const cleanDates = Array.from(
      new Set(rawHabit.completedDates.filter((d) => typeof d === "string"))
    ).sort();

    return {
      id: rawHabit.id || `habit-${Date.now()}`,
      name: rawHabit.name || "Untitled Habit",
      category: rawHabit.category || "Health",
      schedule: rawHabit.schedule || "Daily",
      completedDates: cleanDates,
      bestStreak: Math.max(0, Number(rawHabit.bestStreak) || 0),
      legacyStreakOffset: Number.isFinite(rawHabit.legacyStreakOffset)
        ? rawHabit.legacyStreakOffset
        : 0,
      legacyAnchorDate: rawHabit.legacyAnchorDate || null,
    };
  }

  // Migrate legacy habit objects (which only tracked completedToday boolean)
  // so yesterday's completion is preserved and today starts fresh & unmarked.
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const wasCompletedPreviously = Boolean(rawHabit.completedToday);
  const legacyStreak = Math.max(0, Number(rawHabit.streak) || 0);
  const bestStreak = Math.max(
    Number(rawHabit.bestStreak) || 0,
    legacyStreak
  );

  return {
    id: rawHabit.id || `habit-${Date.now()}`,
    name: rawHabit.name || "Untitled Habit",
    category: rawHabit.category || "Health",
    schedule: rawHabit.schedule || "Daily",
    completedDates: wasCompletedPreviously ? [yesterdayKey] : [],
    bestStreak,
    legacyStreakOffset: wasCompletedPreviously
      ? Math.max(0, legacyStreak - 1)
      : 0,
    legacyAnchorDate: wasCompletedPreviously ? yesterdayKey : null,
  };
}

export function computeHabitStats(habit, todayKey = getLocalDateKey()) {
  const dateSet = new Set(habit.completedDates || []);
  const completedToday = dateSet.has(todayKey);
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const completedYesterday = dateSet.has(yesterdayKey);

  let cursor = completedToday
    ? todayKey
    : completedYesterday
      ? yesterdayKey
      : null;

  let streak = 0;
  let appliedLegacyOffset = false;

  while (cursor && dateSet.has(cursor)) {
    streak += 1;
    if (
      !appliedLegacyOffset &&
      habit.legacyAnchorDate &&
      cursor === habit.legacyAnchorDate
    ) {
      streak += habit.legacyStreakOffset || 0;
      appliedLegacyOffset = true;
    }
    cursor = shiftDateKey(cursor, -1);
  }

  const bestStreak = Math.max(habit.bestStreak || 0, streak);

  return {
    ...habit,
    completedToday,
    completedYesterday,
    streak,
    bestStreak,
  };
}

export function toggleHabitCompletion(habit, dateKey = getLocalDateKey()) {
  const dateSet = new Set(habit.completedDates || []);
  if (dateSet.has(dateKey)) {
    dateSet.delete(dateKey);
  } else {
    dateSet.add(dateKey);
  }

  const nextDates = Array.from(dateSet).sort();
  const updated = {
    ...habit,
    completedDates: nextDates,
  };

  const { streak, bestStreak } = computeHabitStats(updated, dateKey);
  return {
    ...updated,
    bestStreak: Math.max(bestStreak, streak),
  };
}

export function updateHabitDetails(habit, { name, category, schedule }) {
  return {
    ...habit,
    name: name.trim() || habit.name,
    category: category || habit.category,
    schedule: schedule.trim() || "Daily",
  };
}

export function getTotalCompletedDays(habits) {
  const uniqueDays = new Set();
  for (const habit of habits) {
    for (const dateKey of habit.completedDates || []) {
      uniqueDays.add(dateKey);
    }
  }
  return uniqueDays.size;
}

export function buildWeeklyHistory(habits, todayKey = getLocalDateKey()) {
  const target = Math.max(habits.length, 1);

  return Array.from({ length: 7 }, (_, idx) => {
    const offset = idx - 6;
    const dateKey = shiftDateKey(todayKey, offset);
    const completed = habits.reduce((count, habit) => {
      const dates = habit.completedDates || [];
      return count + (dates.includes(dateKey) ? 1 : 0);
    }, 0);

    return {
      dateKey,
      label: formatDayShort(dateKey),
      completed: Math.min(completed, target),
      target,
      isToday: offset === 0,
    };
  });
}

export function buildMonthlyHeatmap(
  habits,
  todayKey = getLocalDateKey(),
  daysCount = 28
) {
  const target = habits.length;

  return Array.from({ length: daysCount }, (_, idx) => {
    const offset = idx - (daysCount - 1);
    const dateKey = shiftDateKey(todayKey, offset);
    const completed = habits.reduce((count, habit) => {
      const dates = habit.completedDates || [];
      return count + (dates.includes(dateKey) ? 1 : 0);
    }, 0);

    const ratio = target > 0 ? completed / target : 0;
    let level = 0;
    if (completed > 0) {
      if (ratio >= 1) level = 4;
      else if (ratio >= 0.7) level = 3;
      else if (ratio >= 0.4) level = 2;
      else level = 1;
    }

    const [year, month, day] = dateKey.split("-").map(Number);
    const formatted = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(new Date(year, month - 1, day));

    return {
      dateKey,
      formatted,
      dayNumber: day,
      completed,
      target,
      level,
      isToday: offset === 0,
    };
  });
}

export function buildContributionGrid(
  habits,
  todayKey = getLocalDateKey(),
  weeksCount = 52
) {
  const [ty, tm, td] = todayKey.split("-").map(Number);
  const todayDate = new Date(ty, tm - 1, td);
  const todayDow = todayDate.getDay(); // 0=Sun..6=Sat
  const endOffset = 6 - todayDow; // Saturday of current week
  const startOffset = endOffset - (weeksCount * 7 - 1);
  const target = habits.length;

  const shortMonthFmt = new Intl.DateTimeFormat("en-US", { month: "short" });
  const longDateFmt = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  // Precompute completion count per dateKey in O(habits * dates)
  const countsByDate = new Map();
  for (const habit of habits) {
    for (const dateKey of habit.completedDates || []) {
      countsByDate.set(dateKey, (countsByDate.get(dateKey) || 0) + 1);
    }
  }

  const weeks = [];
  const monthLabels = [];
  let totalCheckIns = 0;
  let activeDays = 0;
  let bestDayCount = 0;
  let lastMonthLabeled = -1;

  for (let w = 0; w < weeksCount; w += 1) {
    const days = [];
    for (let d = 0; d < 7; d += 1) {
      const offset = startOffset + w * 7 + d;
      const dateKey = shiftDateKey(todayKey, offset);
      const [cy, cm, cd] = dateKey.split("-").map(Number);
      const cellDate = new Date(cy, cm - 1, cd);
      const isFuture = offset > 0;
      const completed = isFuture ? 0 : countsByDate.get(dateKey) || 0;

      if (!isFuture && completed > 0) {
        totalCheckIns += completed;
        activeDays += 1;
        if (completed > bestDayCount) bestDayCount = completed;
      }

      const ratio = target > 0 ? completed / target : 0;
      let level = 0;
      if (!isFuture && completed > 0) {
        if (ratio >= 1) level = 4;
        else if (ratio >= 0.7) level = 3;
        else if (ratio >= 0.4) level = 2;
        else level = 1;
      }

      if (d === 0) {
        const monthIdx = cellDate.getMonth();
        if (monthIdx !== lastMonthLabeled) {
          const prevLabel = monthLabels[monthLabels.length - 1];
          if (!prevLabel || w - prevLabel.weekIndex >= 2) {
            monthLabels.push({
              weekIndex: w,
              label: shortMonthFmt.format(cellDate),
            });
            lastMonthLabeled = monthIdx;
          }
        }
      }

      days.push({
        dateKey,
        formatted: longDateFmt.format(cellDate),
        completed,
        target,
        level,
        isToday: offset === 0,
        isFuture,
      });
    }
    weeks.push(days);
  }

  return {
    weeks,
    monthLabels,
    totalCheckIns,
    activeDays,
    bestDayCount,
  };
}

export function loadStoredHabits(userId, todayKey = getLocalDateKey()) {
  try {
    const raw = localStorage.getItem(`streakx_habits_${userId}`);
    if (!raw) {
      const defaults = createDefaultHabits(todayKey);
      saveStoredHabits(userId, defaults);
      return defaults;
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return createDefaultHabits(todayKey);
    }

    const normalized = parsed
      .map((item) => normalizeHabit(item, todayKey))
      .filter(Boolean);

    // Persist migrated format once so yesterday's state stays anchored
    saveStoredHabits(userId, normalized);
    return normalized;
  } catch {
    return createDefaultHabits(todayKey);
  }
}

export function saveStoredHabits(userId, habits) {
  try {
    localStorage.setItem(`streakx_habits_${userId}`, JSON.stringify(habits));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
