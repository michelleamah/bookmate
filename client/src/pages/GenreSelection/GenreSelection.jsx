import { useNavigate } from 'react-router-dom';
import { BookOpen, Ghost, Heart, Landmark, Rocket, Search, WandSparkles, Zap } from 'lucide-react';
import './GenreSelection.scss';

// `subject` is the Open Library subject the server looks up; `color` tints the icon tile.
const GENRES = [
  { icon: BookOpen, label: 'Fiction', subject: 'fiction', color: '#2563eb' },
  { icon: Landmark, label: 'Non-Fiction', subject: 'nonfiction', color: '#0d9488' },
  { icon: Rocket, label: 'Science Fiction', subject: 'science_fiction', color: '#7c3aed' },
  { icon: WandSparkles, label: 'Fantasy', subject: 'fantasy', color: '#c026d3' },
  { icon: Search, label: 'Mystery', subject: 'mystery', color: '#475569' },
  { icon: Heart, label: 'Romance', subject: 'romance', color: '#e11d48' },
  { icon: Zap, label: 'Thriller', subject: 'thriller', color: '#d97706' },
  { icon: Ghost, label: 'Horror', subject: 'horror', color: '#334155' },
];

const GenreSelection = () => {
  const navigate = useNavigate();

  return (
    <div className="page genre">
      <h1 className="page-title">Choose your next adventure</h1>
      <p className="page-subtitle">Pick a genre and we&apos;ll find 5 books for you to swipe through.</p>
      <div className="genre__grid">
        {GENRES.map(({ icon: Icon, label, subject, color }) => (
          <button
            key={subject}
            className="genre__card"
            style={{ '--genre-color': color }}
            onClick={() => navigate('/browse', { state: { genre: subject, label } })}
          >
            <span className="genre__icon"><Icon size={26} strokeWidth={1.75} /></span>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default GenreSelection;
