import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useScheduler } from './SchedulerContext';
import styles from './Scheduler.module.css';

function toLocalDatetimeValue(date) {
  if (!date) return '';
  const d = new Date(date);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ─── Multi-select coordinator picker (portal dropdown) ────────────────────────
function CoordinatorPicker({ resources, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [dropPos, setDropPos] = useState({ top: 0, left: 0, width: 0 });
  const triggerRef = useRef(null);
  const dropdownRef = useRef(null);

  // Close when clicking outside both trigger and dropdown
  useEffect(() => {
    const handler = (e) => {
      if (
        triggerRef.current && !triggerRef.current.contains(e.target) &&
        dropdownRef.current && !dropdownRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Recalculate position on open and on scroll/resize
  useEffect(() => {
    if (!open) return;
    const calcPos = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      setDropPos({ top: rect.bottom + 4, left: rect.left, width: rect.width });
    };
    calcPos();
    window.addEventListener('scroll', calcPos, true);
    window.addEventListener('resize', calcPos);
    return () => {
      window.removeEventListener('scroll', calcPos, true);
      window.removeEventListener('resize', calcPos);
    };
  }, [open]);

  const toggle = (r) => onChange(value.includes(r) ? value.filter(x => x !== r) : [...value, r]);
  const removeOne = (e, r) => { e.stopPropagation(); onChange(value.filter(x => x !== r)); };
  const initials = (name) => name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className={styles.coordPicker} ref={triggerRef}>
      <div
        className={`${styles.coordTrigger} ${open ? styles.coordTriggerOpen : ''}`}
        onClick={() => setOpen(v => !v)}
        tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && setOpen(v => !v)}
      >
        <div className={styles.coordPills}>
          {value.length === 0 && (
            <span className={styles.coordPlaceholder}>Select coordinators…</span>
          )}
          {value.map(r => (
            <span key={r} className={styles.coordPill}>
              <span className={styles.coordPillAvatar}>{initials(r)}</span>
              {r.split(' ')[0]}
              <button type="button" className={styles.coordPillRemove} onClick={e => removeOne(e, r)}>×</button>
            </span>
          ))}
        </div>
        <span className={styles.coordChevron}>{open ? '▴' : '▾'}</span>
      </div>

      {open && createPortal(
        <div
          ref={dropdownRef}
          className={styles.coordDropdown}
          style={{ position: 'fixed', top: dropPos.top, left: dropPos.left, width: dropPos.width, zIndex: 9999 }}
        >
          <div className={styles.coordDropdownHeader}>
            {value.length} of {resources.length} selected
          </div>
          {resources.map(r => {
            const selected = value.includes(r);
            return (
              <div
                key={r}
                className={`${styles.coordOption} ${selected ? styles.coordOptionSelected : ''}`}
                onClick={() => toggle(r)}
              >
                <span className={`${styles.coordOptionAvatar} ${selected ? styles.coordOptionAvatarSelected : ''}`}>
                  {initials(r)}
                </span>
                <span className={styles.coordOptionName}>{r}</span>
                {selected && <span className={styles.coordOptionCheck}>✓</span>}
              </div>
            );
          })}
        </div>,
        document.body
      )}
    </div>
  );
}

// ─── Main Modal ───────────────────────────────────────────────────────────────
export default function EventModal({ event, onClose, defaultDate }) {
  const { categories, resources, addEvent, updateEvent, deleteEvent } = useScheduler();
  const isEdit = !!event?.id;

  const defaultStart = defaultDate || new Date();
  const defaultEnd = new Date(defaultStart.getTime() + 60 * 60 * 1000);

  const [form, setForm] = useState({
    title: '',
    start: toLocalDatetimeValue(defaultStart),
    end: toLocalDatetimeValue(defaultEnd),
    category: 'validation',
    resources: [],
    description: '',
    recurringFreq: 'none',
    recurringDays: [],
  });

  useEffect(() => {
    if (event) {
      setForm({
        title: event.title || '',
        start: toLocalDatetimeValue(event.start),
        end: toLocalDatetimeValue(event.end),
        category: event.category || 'validation',
        resources: Array.isArray(event.resources) ? event.resources : (event.resource ? [event.resource] : []),
        description: event.description || '',
        recurringFreq: event.recurring?.freq || 'none',
        recurringDays: event.recurring?.days || [],
      });
    }
  }, [event]);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const toggleDay = (day) => {
    setForm(f => ({
      ...f,
      recurringDays: f.recurringDays.includes(day)
        ? f.recurringDays.filter(d => d !== day)
        : [...f.recurringDays, day],
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const payload = {
      ...(isEdit ? event : {}),
      title: form.title.trim(),
      start: new Date(form.start),
      end: new Date(form.end),
      category: form.category,
      resources: form.resources,
      resource: form.resources[0] || '',
      description: form.description,
      color: categories[form.category]?.color || '#4F46E5',
      recurring: form.recurringFreq !== 'none'
        ? { freq: form.recurringFreq, days: form.recurringDays }
        : null,
    };
    if (isEdit) updateEvent(payload);
    else addEvent(payload);
    onClose();
  };

  const handleDelete = () => {
    if (window.confirm('Delete this event?')) {
      deleteEvent(event.id);
      onClose();
    }
  };

  const dayLabels = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  const selectedCat = categories[form.category];

  return (
    <div className={styles.modalBackdrop}>
      <div className={styles.modal}>
        <div className={styles.modalHeader}>
          {selectedCat && <span className={styles.modalCatDot} style={{ background: selectedCat.color }} />}
          <span className={styles.modalTitle}>{isEdit ? 'Edit Event' : 'New Event'}</span>
          <button className={styles.modalClose} onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className={styles.modalForm}>

          {/* Title */}
          <div className={styles.formGroup}>
            <label className={styles.label}>Title</label>
            <input
              className={styles.input}
              type="text"
              value={form.title}
              onChange={e => set('title', e.target.value)}
              placeholder="Event title…"
              required
              autoFocus
            />
          </div>

          {/* Start / End */}
          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Start</label>
              <input className={styles.input} type="datetime-local" value={form.start}
                onChange={e => set('start', e.target.value)} required />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>End</label>
              <input className={styles.input} type="datetime-local" value={form.end}
                onChange={e => set('end', e.target.value)} required />
            </div>
          </div>

          {/* Category grid */}
          <div className={styles.formGroup}>
            <label className={styles.label}>Category</label>
            <div className={styles.categoryGrid}>
              {Object.entries(categories).map(([key, cat]) => (
                <button
                  key={key}
                  type="button"
                  className={`${styles.categoryOption} ${form.category === key ? styles.categoryOptionActive : ''}`}
                  style={form.category === key
                    ? { background: cat.color + '18', borderColor: cat.color, color: cat.color }
                    : {}}
                  onClick={() => set('category', key)}
                >
                  <span className={styles.categoryOptionDot} style={{ background: cat.color }} />
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* TUPAD Coordinators multi-select */}
          <div className={styles.formGroup}>
            <label className={styles.label}>
              TUPAD Coordinators
              {form.resources.length > 0 && (
                <span className={styles.coordCount}> · {form.resources.length} selected</span>
              )}
            </label>
            <CoordinatorPicker
              resources={resources}
              value={form.resources}
              onChange={val => set('resources', val)}
            />
          </div>

          {/* Description */}
          <div className={styles.formGroup}>
            <label className={styles.label}>Description</label>
            <textarea
              className={styles.textarea}
              value={form.description}
              onChange={e => set('description', e.target.value)}
              placeholder="Optional description…"
              rows={2}
            />
          </div>

          {/* Recurring */}
          <div className={styles.formGroup}>
            <label className={styles.label}>Recurring</label>
            <select className={styles.select} value={form.recurringFreq}
              onChange={e => set('recurringFreq', e.target.value)}>
              <option value="none">Does not repeat</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>

          {form.recurringFreq !== 'none' && (
            <div className={styles.formGroup}>
              <label className={styles.label}>On days</label>
              <div className={styles.dayPicker}>
                {dayLabels.map((d, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`${styles.dayBtn} ${form.recurringDays.includes(i) ? styles.dayBtnActive : ''}`}
                    onClick={() => toggleDay(i)}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className={styles.modalActions}>
            {isEdit && (
              <button type="button" className={styles.btnDanger} onClick={handleDelete}>Delete</button>
            )}
            <div style={{ flex: 1 }} />
            <button type="button" className={styles.btnSecondary} onClick={onClose}>Cancel</button>
            <button type="submit" className={styles.btnPrimary}>
              {isEdit ? 'Save Changes' : 'Add Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}