import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, BookOpen, Ghost, Heart, Landmark, Rocket, Search, WandSparkles, Zap } from 'lucide-react';
import './GenreSelection.scss';

// `subject` is the Open Library subject the server looks up; `color` is the genre's accent.
const GENRES = [
  { icon: BookOpen, label: 'Fiction', blurb: 'Big feelings, small towns, life stories.', subject: 'fiction', color: '#9f1239' },
  { icon: Landmark, label: 'Non-Fiction', blurb: 'True stories and big ideas.', subject: 'nonfiction', color: '#0f766e' },
  { icon: Rocket, label: 'Science Fiction', blurb: 'Other worlds, other futures.', subject: 'science_fiction', color: '#4338ca' },
  { icon: WandSparkles, label: 'Fantasy', blurb: 'Dragons, magic and long journeys.', subject: 'fantasy', color: '#7e22ce' },
  { icon: Search, label: 'Mystery', blurb: 'Clues, suspects, one last twist.', subject: 'mystery', color: '#334155' },
  { icon: Heart, label: 'Romance', blurb: 'Slow burns and happy endings.', subject: 'romance', color: '#be123c' },
  { icon: Zap, label: 'Thriller', blurb: 'Read it in one sitting.', subject: 'thriller', color: '#b45309' },
  { icon: Ghost, label: 'Horror', blurb: 'Best read with the lights on.', subject: 'horror', color: '#3f3f46' },
];

const GenreSelection = () => {
  const navigate = useNavigate();

  return (
    <div className="page genre">
      <h1 className="page-title">Who&apos;s your type?</h1>
      <p className="page-subtitle">Pick a genre and we&apos;ll line up five books for you to meet.</p>
      <div className="genre__grid">
        {GENRES.map(({ icon: Icon, label, blurb, subject, color }) => (
          <button
            key={subject}
            className="genre__card"
            style={{ '--genre-color': color }}
            onClick={() => navigate('/browse', { state: { genre: subject, label } })}
          >
            <span className="genre__top">
              <Icon size={20} strokeWidth={1.75} className="genre__icon" />
              <ArrowUpRight size={18} className="genre__arrow" />
            </span>
            <span className="genre__name">{label}</span>
            <span className="genre__blurb">{blurb}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default GenreSelection;
