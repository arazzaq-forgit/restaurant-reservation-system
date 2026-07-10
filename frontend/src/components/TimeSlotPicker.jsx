import { TIME_SLOTS } from '../constants';

// Renders dining slots as tappable pills instead of a plain <select>, so
// the available windows for the day are visible at a glance.
export default function TimeSlotPicker({ value, onChange }) {
  return (
    <div className="slot-grid" role="radiogroup" aria-label="Time slot">
      {TIME_SLOTS.map((slot) => (
        <button
          type="button"
          key={slot}
          role="radio"
          aria-checked={value === slot}
          className={`slot-pill ${value === slot ? 'active' : ''}`}
          onClick={() => onChange(slot)}
        >
          {slot}
        </button>
      ))}
    </div>
  );
}
