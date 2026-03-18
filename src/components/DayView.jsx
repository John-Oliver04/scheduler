import { useRef, useState, useCallback } from 'react';
import { useScheduler } from './SchedulerContext';
import { startOfDay, endOfDay, isSameDay, getEventPosition, formatTime, yToTime } from './utils';
import styles from './Scheduler.module.css';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_HEIGHT = 64;

export default function DayView({ currentDate, onEventClick, onSlotClick }) {
  const { getExpandedEvents, moveEvent } = useScheduler();
  const gridRef = useRef(null);
  const [dragging, setDragging] = useState(null);
  const [dragOver, setDragOver] = useState(null);

  const rangeStart = startOfDay(currentDate);
  const rangeEnd = endOfDay(currentDate);
  const events = getExpandedEvents(rangeStart, rangeEnd).filter(e => isSameDay(e.start, currentDate));

  const handleDragStart = (e, event) => {
    e.dataTransfer.effectAllowed = 'move';
    setDragging(event);
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    if (!dragging || !gridRef.current) return;
    const rect = gridRef.current.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const newStart = yToTime(Math.max(0, y), currentDate);
    moveEvent(dragging.originalId || dragging.id, newStart);
    setDragging(null);
  }, [dragging, currentDate, moveEvent]);

  const handleGridClick = (e) => {
    if (e.target !== e.currentTarget && !e.target.classList.contains(styles.hourSlot)) return;
    const rect = gridRef.current.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const clickedTime = yToTime(Math.max(0, y), currentDate);
    onSlotClick(clickedTime);
  };

  return (
    <div className={styles.dayView}>
      <div className={styles.timeGutter}>
        {HOURS.map(h => (
          <div key={h} className={styles.hourLabel} style={{ height: HOUR_HEIGHT }}>
            {h === 0 ? '' : `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'AM' : 'PM'}`}
          </div>
        ))}
      </div>

      <div
        className={styles.dayGrid}
        ref={gridRef}
        onDragOver={e => e.preventDefault()}
        onDrop={handleDrop}
        onClick={handleGridClick}
      >
        {HOURS.map(h => (
          <div
            key={h}
            className={styles.hourSlot}
            style={{ height: HOUR_HEIGHT }}
          />
        ))}

        {/* Current time indicator */}
        <CurrentTimeIndicator currentDate={currentDate} />

        {events.map(event => {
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
              <span className={styles.eventTime}>{formatTime(event.start)} – {formatTime(event.end)}</span>
              {event.resource && <span className={styles.eventResource}>{event.resource}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CurrentTimeIndicator({ currentDate }) {
  if (!isSameDay(currentDate, new Date())) return null;
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const top = (minutes / 60) * HOUR_HEIGHT;
  return (
    <div className={styles.nowLine} style={{ top }}>
      <div className={styles.nowDot} />
    </div>
  );
}
