import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import BookCover from '../../components/BookCover/BookCover.jsx';
import { findOnShelf, getReviews, addReview } from '../../utils/books.js';
import './BookDetails.scss';

const MAX_STARS = 5;

const BookDetails = () => {
  const { id } = useParams();
  const book = findOnShelf(id);
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(0);
  const [reviews, setReviews] = useState(() => getReviews(id));

  if (!book) {
    return (
      <div className="no-book">
        This book isn&apos;t on your shelf. <Link to="/bookshelf">Back to Bookshelf</Link>
      </div>
    );
  }

  const handleAddComment = () => {
    if (!comment.trim()) return;
    setReviews(addReview(id, { text: comment.trim(), rating }));
    setComment('');
    setRating(0);
  };

  return (
    <div className="books">
      <h1 className="books__title">{book.title}</h1>
      <section className="books__details">
        <BookCover book={book} className="books__cover" />
        <div className="books__flex">
          <div className="books__rating">
            <h2>Rating</h2>
            <div>
              {Array.from({ length: MAX_STARS }, (_, i) => (
                <span key={i} className="books__star" onClick={() => setRating(i + 1)}>
                  {i < rating ? '⭐️' : '☆'}
                </span>
              ))}
            </div>
          </div>
          <div className="books__comments">
            <h2>Comments</h2>
            <textarea className="books__box" value={comment} onChange={(e) => setComment(e.target.value)} />
            <button className="books__button" onClick={handleAddComment}>Add Comment</button>
            <ul className="books__review">
              {reviews.map((review, i) => (
                <li key={i}>{review.rating} ⭐️ - {review.text}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};

export default BookDetails;
