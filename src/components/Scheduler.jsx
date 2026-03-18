import { useState, useCallback } from 'react';
import { SchedulerProvider, useScheduler } from './SchedulerContext';
import DayView from './DayView';
import WeekView from './WeekView';
import MonthView from './MonthView';
import { AgendaView, KanbanView } from './AgendaKanbanViews';
import EventModal from './EventModal';
import { addDays, formatMonthYear, startOfWeek, endOfWeek, formatDate } from './utils';
import styles from './Scheduler.module.css';

const VIEWS = [
  { id: 'day',    label: 'Day' },
  { id: 'week',   label: 'Week' },
  { id: 'month',  label: 'Month' },
  { id: 'agenda', label: 'Agenda' },
  { id: 'kanban', label: 'Kanban' },
];

function SchedulerInner() {
  const { categories, resources } = useScheduler();
  const [view, setView] = useState('week');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [modalState, setModalState] = useState(null); // null | { event, defaultDate }
  const [filterResource, setFilterResource] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');

  const navigate = (dir) => {
    setCurrentDate(prev => {
      const d = new Date(prev);
      const delta = dir === 'prev' ? -1 : 1;
      if (view === 'day') d.setDate(d.getDate() + delta);
      else if (view === 'week') d.setDate(d.getDate() + delta * 7);
      else if (view === 'month') d.setMonth(d.getMonth() + delta);
      else d.setDate(d.getDate() + delta * 7);
      return d;
    });
  };

  const goToday = () => setCurrentDate(new Date());

  const getTitle = () => {
    if (view === 'day') return formatDate(currentDate);
    if (view === 'week') {
      const s = startOfWeek(currentDate);
      const e = endOfWeek(currentDate);
      if (s.getMonth() === e.getMonth()) {
        return `${s.toLocaleDateString('en-US', { month: 'long' })} ${s.getDate()}–${e.getDate()}, ${s.getFullYear()}`;
      }
      return `${formatDate(s)} – ${formatDate(e)}`;
    }
    if (view === 'month') return formatMonthYear(currentDate);
    if (view === 'agenda') return `Agenda · Next 30 days`;
    return 'Kanban Board';
  };

  const openNewEvent = useCallback((defaultDate) => {
    setModalState({ event: null, defaultDate });
  }, []);

  const openEditEvent = useCallback((event) => {
    // If it's a recurring instance, edit the original
    const original = event.isRecurringInstance ? { ...event, id: event.originalId } : event;
    setModalState({ event: original, defaultDate: null });
  }, []);

  const closeModal = useCallback(() => setModalState(null), []);

  const showNavigation = !['kanban'].includes(view);

  return (
    <div className={styles.scheduler}>
      {/* Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <button className={styles.btnToday} onClick={goToday}>Today</button>
          {showNavigation && (
            <>
              <button className={styles.navBtn} onClick={() => navigate('prev')}>‹</button>
              <button className={styles.navBtn} onClick={() => navigate('next')}>›</button>
            </>
          )}
          <span className={styles.currentTitle}>{getTitle()}</span>
        </div>

        <div className={styles.toolbarCenter}>
          <div className={styles.viewTabs}>
            {VIEWS.map(v => (
              <button
                key={v.id}
                className={`${styles.viewTab} ${view === v.id ? styles.viewTabActive : ''}`}
                onClick={() => setView(v.id)}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.toolbarRight}>
          <select
            className={styles.filterSelect}
            value={filterResource}
            onChange={e => setFilterResource(e.target.value)}
          >
            <option value="all">All Coordinators</option>
            {resources.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <select
            className={styles.filterSelect}
            value={filterCategory}
            onChange={e => setFilterCategory(e.target.value)}
          >
            <option value="all">All Categories</option>
            {Object.entries(categories).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
          <button
            className={styles.btnAddEvent}
            onClick={() => openNewEvent(new Date())}
          >
            + New Event
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className={styles.legend}>
        {Object.entries(categories).map(([key, cat]) => (
          <div key={key} className={styles.legendItem}>
            <div className={styles.legendDot} style={{ background: cat.color }} />
            <span>{cat.label}</span>
          </div>
        ))}
      </div>

      {/* View area */}
      <div className={styles.viewArea}>
        {view === 'day' && (
          <DayView
            currentDate={currentDate}
            onEventClick={openEditEvent}
            onSlotClick={openNewEvent}
          />
        )}
        {view === 'week' && (
          <WeekView
            currentDate={currentDate}
            onEventClick={openEditEvent}
            onSlotClick={openNewEvent}
          />
        )}
        {view === 'month' && (
          <MonthView
            currentDate={currentDate}
            onEventClick={openEditEvent}
            onSlotClick={openNewEvent}
          />
        )}
        {view === 'agenda' && (
          <AgendaView
            currentDate={currentDate}
            onEventClick={openEditEvent}
          />
        )}
        {view === 'kanban' && (
          <KanbanView
            currentDate={currentDate}
            onEventClick={openEditEvent}
          />
        )}
      </div>

      {/* Modal */}
      {modalState !== null && (
        <EventModal
          event={modalState.event}
          defaultDate={modalState.defaultDate}
          onClose={closeModal}
        />
      )}
    </div>
  );
}

export default function Scheduler() {
  return (
    <SchedulerProvider>
      <SchedulerInner />
    </SchedulerProvider>
  );
}