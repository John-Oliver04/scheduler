import { useScheduler } from './SchedulerContext';
import { startOfMonth, endOfMonth, getDaysInMonth, isSameDay, formatTime } from './utils';
import styles from './Scheduler.module.css';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function MonthView({ currentDate, onEventClick, onSlotClick }) {
  const { getExpandedEvents } = useScheduler();

  const rangeStart = startOfMonth(currentDate);
  const rangeEnd = endOfMonth(currentDate);
  const allEvents = getExpandedEvents(rangeStart, rangeEnd);
  const cells = getDaysInMonth(currentDate);
  const today = new Date();

  const getEventsForDay = (day) =>
    allEvents.filter(e => isSameDay(e.start, day)).slice(0, 3);

  return (
    <div className={styles.monthView}>
      {/* Day headers */}
      <div className={styles.monthHeader}>
        {DAY_LABELS.map(d => (
          <div key={d} className={styles.monthDayLabel}>{d}</div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className={styles.monthGrid}>
        {cells.map((day, i) => (
          <div
            key={i}
            className={`${styles.monthCell} ${!day ? styles.monthCellEmpty : ''} ${day && isSameDay(day, today) ? styles.monthCellToday : ''}`}
            onClick={() => day && onSlotClick(day)}
          >
            {day && (
              <>
                <span className={`${styles.monthDate} ${isSameDay(day, today) ? styles.monthDateToday : ''}`}>
                  {day.getDate()}
                </span>
                <div className={styles.monthEvents}>
                  {getEventsForDay(day).map(event => (
                    <div
                      key={event.id}
                      className={styles.monthEventChip}
                      style={{ background: event.color + '20', color: event.color, borderLeft: `2px solid ${event.color}` }}
                      onClick={e => { e.stopPropagation(); onEventClick(event); }}
                    >
                      {event.title}
                    </div>
                  ))}
                  {allEvents.filter(e => isSameDay(e.start, day)).length > 3 && (
                    <div className={styles.monthMoreLabel}>
                      +{allEvents.filter(e => isSameDay(e.start, day)).length - 3} more
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
