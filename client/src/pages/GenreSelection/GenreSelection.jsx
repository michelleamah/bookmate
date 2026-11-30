import { useNavigate } from 'react-router-dom';
import './GenreSelection.scss';

// `subject` is the Open Library subject name the server looks up.
const GENRES = [
  { label: 'Fiction 📖', subject: 'fiction' },
  { label: 'Non-Fiction 📚', subject: 'nonfiction' },
  { label: 'Science Fiction 🚀', subject: 'science_fiction' },
  { label: 'Fantasy 🧙‍♂️', subject: 'fantasy' },
  { label: 'Mystery 🕵️‍♀️', subject: 'mystery' },
  { label: 'Romance 💖', subject: 'romance' },
  { label: 'Thriller 🗡️', subject: 'thriller' },
  { label: 'Horror 👻', subject: 'horror' },
];

const GenreSelection = () => {
  const navigate = useNavigate();

  return (
    <div className="genre">
      <h1 className="genre__title">Choose your next adventure...</h1>
      <div className="genre__list">
        {GENRES.map(({ label, subject }) => (
          <button
            key={subject}
            className="genre__button"
            onClick={() => navigate('/browse', { state: { genre: subject } })}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default GenreSelection;
