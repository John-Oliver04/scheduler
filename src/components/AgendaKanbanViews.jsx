import { useScheduler } from './SchedulerContext';
import { addDays, formatDate, formatTime, startOfDay } from './utils';
import styles from './Scheduler.module.css';

// ─── Agenda View ──────────────────────────────────────────────────────────────

export function AgendaView({ currentDate, onEventClick }) {
  const { getExpandedEvents, categories } = useScheduler();

  const rangeStart = startOfDay(currentDate);
  const rangeEnd = addDays(rangeStart, 30);
  const events = getExpandedEvents(rangeStart, rangeEnd);

  // Group by date
  const grouped = {};
  events.forEach(event => {
    const key = event.start.toDateString();
    if (!grouped[key]) grouped[key] = { date: event.start, events: [] };
    grouped[key].events.push(event);
  });

  const groups = Object.values(grouped).sort((a, b) => a.date - b.date);

  if (groups.length === 0) {
    return (
      <div className={styles.agendaEmpty}>
        <div className={styles.agendaEmptyIcon}>📅</div>
        <p>No events in the next 30 days</p>
      </div>
    );
  }

  return (
    <div className={styles.agendaView}>
      {groups.map((group, gi) => (
        <div key={gi} className={styles.agendaGroup}>
          <div className={styles.agendaDateHeader}>
            <span className={styles.agendaDateLabel}>{formatDate(group.date)}</span>
          </div>
          <div className={styles.agendaEvents}>
            {group.events.map(event => (
              <div
                key={event.id}
                className={styles.agendaEventRow}
                onClick={() => onEventClick(event)}
                style={{ borderLeft: `3px solid ${event.color}` }}
              >
                <div className={styles.agendaEventTime}>
                  <span>{formatTime(event.start)}</span>
                  <span className={styles.agendaEventEndTime}>{formatTime(event.end)}</span>
                </div>
                <div className={styles.agendaEventBody}>
                  <span className={styles.agendaEventTitle}>{event.title}</span>
                  <div className={styles.agendaEventMeta}>
                    {(event.resources?.length > 0 ? event.resources : event.resource ? [event.resource] : []).map(r => (
                      <span key={r} className={styles.agendaResource}>{r}</span>
                    ))}
                    {event.category && (
                      <span
                        className={styles.categoryBadge}
                        style={{ background: event.color + '20', color: event.color }}
                      >
                        {event.category}
                      </span>
                    )}
                    {event.recurring && (
                      <span className={styles.recurringBadge}>↻ Recurring</span>
                    )}
                  </div>
                  {event.description && (
                    <span className={styles.agendaEventDesc}>{event.description}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Kanban View ──────────────────────────────────────────────────────────────

const STATUS_COLUMNS = [
  { id: 'upcoming',    label: 'Upcoming',    color: '#6366F1' },
  { id: 'inProgress',  label: 'In Progress', color: '#F59E0B' },
  { id: 'done',        label: 'Done',        color: '#10B981' },
];

function getEventStatus(event) {
  const now = new Date();
  if (event.end < now) return 'done';
  if (event.start <= now && event.end >= now) return 'inProgress';
  return 'upcoming';
}

export function KanbanView({ currentDate, onEventClick }) {
  const { getExpandedEvents, categories } = useScheduler();

  const rangeStart = addDays(startOfDay(currentDate), -7);
  const rangeEnd = addDays(startOfDay(currentDate), 30);
  const events = getExpandedEvents(rangeStart, rangeEnd);

  const columns = STATUS_COLUMNS.map(col => ({
    ...col,
    events: events.filter(e => getEventStatus(e) === col.id),
  }));

  return (
    <div className={styles.kanbanView}>
      {columns.map(col => (
        <div key={col.id} className={styles.kanbanCol}>
          <div className={styles.kanbanColHeader} style={{ borderTop: `3px solid ${col.color}` }}>
            <span className={styles.kanbanColTitle}>{col.label}</span>
            <span className={styles.kanbanColCount} style={{ background: col.color + '20', color: col.color }}>
              {col.events.length}
            </span>
          </div>
          <div className={styles.kanbanCards}>
            {col.events.length === 0 && (
              <div className={styles.kanbanEmpty}>No events</div>
            )}
            {col.events.map(event => (
              <div
                key={event.id}
                className={styles.kanbanCard}
                onClick={() => onEventClick(event)}
                style={{ borderLeft: `3px solid ${event.color}` }}
              >
                <div className={styles.kanbanCardTitle}>{event.title}</div>
                <div className={styles.kanbanCardMeta}>
                  <span className={styles.kanbanCardTime}>
                    {formatDate(event.start)} · {formatTime(event.start)}
                  </span>
                </div>
                {(event.resources?.length > 0 ? event.resources : event.resource ? [event.resource] : []).map(r => (
                  <div key={r} className={styles.kanbanCardResource}>
                    <span className={styles.resourceDot} style={{ background: event.color }} />
                    {r}
                  </div>
                ))}
                {event.description && (
                  <div className={styles.kanbanCardDesc}>{event.description}</div>
                )}
                <div className={styles.kanbanCardFooter}>
                  <span
                    className={styles.categoryBadge}
                    style={{ background: event.color + '15', color: event.color }}
                  >
                    {event.category}
                  </span>
                  {event.recurring && <span className={styles.recurringBadge}>↻</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}