// ─── Date helpers ───────────────────────────────────────────────────────────

export function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function startOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfWeek(date) {
  const d = startOfWeek(date);
  d.setDate(d.getDate() + 6);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

export function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

export function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

export function formatTime(date) {
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

export function formatDate(date) {
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatMonthYear(date) {
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function getDaysInMonth(date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const days = [];
  // pad to start on Sunday
  for (let i = 0; i < firstDay.getDay(); i++) {
    days.push(null);
  }
  for (let d = 1; d <= lastDay.getDate(); d++) {
    days.push(new Date(year, month, d));
  }
  return days;
}

export function getWeekDays(referenceDate) {
  const start = startOfWeek(referenceDate);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function minutesToHeight(minutes) {
  return (minutes / 60) * 64; // 64px per hour
}

export function getEventPosition(event) {
  const startMinutes = event.start.getHours() * 60 + event.start.getMinutes();
  const duration = (event.end - event.start) / 60000;
  return {
    top: minutesToHeight(startMinutes),
    height: Math.max(minutesToHeight(duration), 24),
  };
}

// ─── Recurring event expansion ───────────────────────────────────────────────

export function generateRecurringEvents(events, rangeStart, rangeEnd) {
  const result = [];

  events.forEach(event => {
    if (!event.recurring) {
      if (event.start <= rangeEnd && event.end >= rangeStart) {
        result.push(event);
      }
      return;
    }

    const { freq, days } = event.recurring;
    const cursor = new Date(event.start);
    const duration = event.end - event.start;
    let count = 0;

    while (cursor <= rangeEnd && count < 365) {
      count++;
      if (cursor >= rangeStart) {
        const dayOfWeek = cursor.getDay();
        const shouldInclude =
          freq === 'daily' ? (days ? days.includes(dayOfWeek) : true) :
          freq === 'weekly' ? days.includes(dayOfWeek) :
          true;

        if (shouldInclude) {
          result.push({
            ...event,
            id: `${event.id}_${cursor.getTime()}`,
            start: new Date(cursor),
            end: new Date(cursor.getTime() + duration),
            isRecurringInstance: true,
            originalId: event.id,
          });
        }
      }
      cursor.setDate(cursor.getDate() + 1);
    }
  });

  return result.sort((a, b) => a.start - b.start);
}

// ─── Drag & drop ─────────────────────────────────────────────────────────────

export function snapToSlot(y, slotHeight = 16) {
  return Math.round(y / slotHeight) * slotHeight;
}

export function yToTime(y, baseDate) {
  const minutes = Math.round((y / 64) * 60);
  const d = new Date(baseDate);
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return d;
}
