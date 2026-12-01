import { Star } from 'lucide-react';
import './Stars.scss';

const MAX_STARS = 5;

// 1–5 stars. With onChange it's a picker; without, it just shows a rating.
const Stars = ({ value, onChange }) => (
  <div className="stars" role={onChange ? 'radiogroup' : undefined}>
    {Array.from({ length: MAX_STARS }, (_, i) => (
      <button
        key={i}
        type="button"
        className={`stars__star ${i < value ? 'stars__star--on' : ''}`}
        onClick={onChange && (() => onChange(i + 1))}
        disabled={!onChange}
        aria-label={`${i + 1} star${i ? 's' : ''}`}
      >
        <Star size={onChange ? 26 : 16} fill={i < value ? 'currentColor' : 'none'} strokeWidth={1.75} />
      </button>
    ))}
  </div>
);

export default Stars;
