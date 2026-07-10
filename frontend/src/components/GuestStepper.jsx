import { IconPlus, IconMinus } from './Icons';

// A tactile +/- stepper for party size, replacing a bare number input.
export default function GuestStepper({ value, onChange, min = 1, max = 20 }) {
  const dec = () => onChange(Math.max(min, Number(value) - 1));
  const inc = () => onChange(Math.min(max, Number(value) + 1));

  return (
    <div className="stepper">
      <button type="button" onClick={dec} disabled={value <= min} aria-label="Decrease guests">
        <IconMinus width={14} height={14} />
      </button>
      <span className="stepper-value">{value}</span>
      <button type="button" onClick={inc} disabled={value >= max} aria-label="Increase guests">
        <IconPlus width={14} height={14} />
      </button>
    </div>
  );
}
