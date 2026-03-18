import { useRef, useState, useCallback } from 'react';
import { useScheduler } from './SchedulerContext';
import { startOfWeek, endOfWeek, getWeekDays, getEventPosition, isSameDay, formatTime, yToTime } from './utils';
import styles from './Scheduler.module.css';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_HEIGHT = 64;
const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function WeekView({ currentDate, onEventClick, onSlotClick }) {
  const { getExpandedEvents, moveEvent } = useScheduler();
  const gridRef = useRef(null);
  const [dragging, setDragging] = useState(null);

  const days = getWeekDays(currentDate);
  const events = getExpandedEvents(days[0], new Date(days[6].getTime() + 86399999));
  const today = new Date();

  const getEventsForDay = (day) =>
    events.filter(e => isSameDay(e.start, day));

  const handleDragStart = (e, event) => {
    e.dataTransfer.effectAllowed = 'move';
    setDragging(event);
  };

  const handleDrop = useCallback((e, day) => {
    e.preventDefault();
    if (!dragging || !gridRef.current) return;
    const cols = gridRef.current.querySelectorAll(`.${styles.weekDayCol}`);
    let colEl = e.target.closest(`.${styles.weekDayCol}`);
    if (!colEl) return;
    const rect = colEl.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const newStart = yToTime(Math.max(0, y), day);
    moveEvent(dragging.originalId || dragging.id, newStart);
    setDragging(null);
  }, [dragging, moveEvent]);

  return (
    <div className={styles.weekView}>
      {/* Header */}
      <div className={styles.weekHeader}>
        <div className={styles.weekGutter} />
        {days.map((day, i) => (
          <div
            key={i}
            className={`${styles.weekDayHeader} ${isSameDay(day, today) ? styles.today : ''}`}
          >
            <span className={styles.weekDayName}>{DAY_LABELS[i]}</span>
            <span className={`${styles.weekDayNum} ${isSameDay(day, today) ? styles.todayNum : ''}`}>
              {day.getDate()}
            </span>
          </div>
        ))}
      </div>

      {/* Scrollable grid */}
      <div className={styles.weekScrollArea}>
        <div className={styles.weekGrid} ref={gridRef}>
          {/* Hour labels */}
          <div className={styles.weekGutter}>
            {HOURS.map(h => (
              <div key={h} className={styles.hourLabel} style={{ height: HOUR_HEIGHT }}>
                {h === 0 ? '' : `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? 'a' : 'p'}`}
              </div>
            ))}
          </div>

          {/* Day columns */}
          {days.map((day, di) => (
            <div
              key={di}
              className={`${styles.weekDayCol} ${isSameDay(day, today) ? styles.todayCol : ''}`}
              onDragOver={e => e.preventDefault()}
              onDrop={e => handleDrop(e, day)}
              onClick={e => {
                if (e.target === e.currentTarget || e.target.classList.contains(styles.hourSlot)) {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const y = e.clientY - rect.top;
                  onSlotClick(yToTime(Math.max(0, y), day));
                }
              }}
            >
              {HOURS.map(h => (
                <div key={h} className={styles.hourSlot} style={{ height: HOUR_HEIGHT }} />
              ))}

              {isSameDay(day, today) && <CurrentTimeIndicator />}

              {getEventsForDay(day).map(event => {
                const { top, height } = getEventPosition(event);
                return (
                  <div
                    key={event.id}
                    className={styles.eventChip}
                    style={{ top, height, background: event.color + '22', borderLeft: `3px solid ${event.color}`, color: event.color }}
                    draggable
                    onDragStart={e => handleDragStart(e, event)}
                    onClick={e => { e.stopPropagation(); onEventClick(event); }}
                  >
                    <span className={styles.eventTitle}>{event.title}</span>
                    <span className={styles.eventTime}>{formatTime(event.start)}</span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CurrentTimeIndicator() {
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const top = (minutes / 60) * HOUR_HEIGHT;
  return (
    <div className={styles.nowLine} style={{ top }}>
      <div className={styles.nowDot} />
    </div>
  );
}
