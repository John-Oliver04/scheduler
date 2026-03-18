import { createContext, useContext, useReducer, useCallback } from 'react';
import { generateRecurringEvents } from './utils';

const SchedulerContext = createContext(null);

const initialState = {
  events: [
    {
      id: '1',
      title: 'Beneficiary Validation',
      start: new Date(new Date().setHours(8, 0, 0, 0)),
      end: new Date(new Date().setHours(11, 0, 0, 0)),
      category: 'validation',
      resources: ['Juan dela Cruz', 'Maria Santos'],
      description: 'Validate beneficiary list for Barangay Uno',
      recurring: null,
      color: '#4F46E5',
    },
    {
      id: '2',
      title: 'Document Submission',
      start: new Date(new Date().setHours(13, 0, 0, 0)),
      end: new Date(new Date().setHours(15, 0, 0, 0)),
      category: 'submission',
      resources: ['Pedro Reyes'],
      description: 'Submit TUPAD forms to PESO office',
      recurring: null,
      color: '#0891B2',
    },
    {
      id: '3',
      title: 'Travel to Municipality',
      start: (() => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(6, 0, 0, 0); return d; })(),
      end: (() => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d; })(),
      category: 'travel',
      resources: ['Juan dela Cruz', 'Ana Lim'],
      description: 'Travel to municipal hall for coordination',
      recurring: null,
      color: '#D97706',
    },
    {
      id: '4',
      title: 'Payroll Preparation',
      start: (() => { const d = new Date(); d.setDate(d.getDate() + 2); d.setHours(9, 0, 0, 0); return d; })(),
      end: (() => { const d = new Date(); d.setDate(d.getDate() + 2); d.setHours(12, 0, 0, 0); return d; })(),
      category: 'payroll',
      resources: ['Maria Santos', 'Pedro Reyes'],
      description: 'Prepare payroll for week 2 beneficiaries',
      recurring: null,
      color: '#059669',
    },
    {
      id: '5',
      title: 'Weekly Monitoring Report',
      start: (() => { const d = new Date(); d.setDate(d.getDate() + 3); d.setHours(15, 0, 0, 0); return d; })(),
      end: (() => { const d = new Date(); d.setDate(d.getDate() + 3); d.setHours(17, 0, 0, 0); return d; })(),
      category: 'reporting',
      resources: ['Ana Lim'],
      description: 'Submit weekly TUPAD monitoring report',
      recurring: { freq: 'weekly', days: [5] },
      color: '#7C3AED',
    },
    {
      id: '6',
      title: 'Coordinator Briefing',
      start: (() => { const d = new Date(); d.setDate(d.getDate() + 4); d.setHours(8, 30, 0, 0); return d; })(),
      end: (() => { const d = new Date(); d.setDate(d.getDate() + 4); d.setHours(10, 0, 0, 0); return d; })(),
      category: 'meeting',
      resources: ['Juan dela Cruz', 'Maria Santos', 'Pedro Reyes', 'Ana Lim'],
      description: 'General coordinator briefing on implementation updates',
      recurring: null,
      color: '#DC2626',
    },
  ],
  resources: [
    'Juan dela Cruz',
    'Maria Santos',
    'Pedro Reyes',
    'Ana Lim',
    'Roberto Garcia',
    'Luz Mendoza',
  ],
  categories: {
    validation:  { label: 'Validation',  color: '#4F46E5', bg: '#EEF2FF' },
    submission:  { label: 'Submission',  color: '#0891B2', bg: '#E0F2FE' },
    orientation: { label: 'Orientation', color: '#EA580C', bg: '#FFF7ED' },
    monitoring:      { label: 'Monitoring',      color: '#D97706', bg: '#FEF3C7' },
    payroll:     { label: 'Payroll',     color: '#059669', bg: '#D1FAE5' },
    reporting:   { label: 'Reporting',   color: '#7C3AED', bg: '#F5F3FF' },
    meeting:     { label: 'Meeting',     color: '#DC2626', bg: '#FEF2F2' },
    other:       { label: 'Other',       color: '#64748B', bg: '#F1F5F9' },
  },
};

function reducer(state, action) {
  switch (action.type) {
    case 'ADD_EVENT':
      return { ...state, events: [...state.events, { ...action.event, id: Date.now().toString() }] };
    case 'UPDATE_EVENT':
      return {
        ...state,
        events: state.events.map(e => e.id === action.event.id ? action.event : e),
      };
    case 'DELETE_EVENT':
      return { ...state, events: state.events.filter(e => e.id !== action.id) };
    case 'MOVE_EVENT':
      return {
        ...state,
        events: state.events.map(e => {
          if (e.id !== action.id) return e;
          const duration = e.end - e.start;
          return { ...e, start: action.newStart, end: new Date(action.newStart.getTime() + duration) };
        }),
      };
    case 'ADD_RESOURCE':
      return { ...state, resources: [...state.resources, action.resource] };
    default:
      return state;
  }
}

export function SchedulerProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const addEvent = useCallback((event) => dispatch({ type: 'ADD_EVENT', event }), []);
  const updateEvent = useCallback((event) => dispatch({ type: 'UPDATE_EVENT', event }), []);
  const deleteEvent = useCallback((id) => dispatch({ type: 'DELETE_EVENT', id }), []);
  const moveEvent = useCallback((id, newStart) => dispatch({ type: 'MOVE_EVENT', id, newStart }), []);

  const getExpandedEvents = useCallback((rangeStart, rangeEnd) => {
    return generateRecurringEvents(state.events, rangeStart, rangeEnd);
  }, [state.events]);

  return (
    <SchedulerContext.Provider value={{ ...state, addEvent, updateEvent, deleteEvent, moveEvent, getExpandedEvents }}>
      {children}
    </SchedulerContext.Provider>
  );
}

export function useScheduler() {
  const ctx = useContext(SchedulerContext);
  if (!ctx) throw new Error('useScheduler must be used within SchedulerProvider');
  return ctx;
}