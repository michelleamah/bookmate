import { Link, NavLink, useLocation } from 'react-router-dom';
import { BookHeart, LogOut, UserRound } from 'lucide-react';
import { useLibrary } from '../../context/LibraryContext.jsx';
import './Header.scss';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/genres', label: 'Discover', alsoActiveOn: ['/browse'] },
  { to: '/bookshelf', label: 'Bookshelf' },
  { to: '/community', label: 'Community' },
];

const Header = () => {
  const { pathname } = useLocation();
  const { user, ready, logOut, shelf, findBook } = useLibrary();

  // A book page belongs to Bookshelf if the book is yours, otherwise to Community (where you found it)
  const bookId = pathname.startsWith('/book/') && pathname.slice('/book/'.length);
  const section = bookId ? (findBook(bookId) ? '/bookshelf' : '/community') : pathname;

  const isActive = ({ to, alsoActiveOn = [] }) =>
    section === to || alsoActiveOn.some((prefix) => section.startsWith(prefix));

  return (
    <header className="header">
      <div className="header__inner">
        <Link to="/" className="header__logo">
          <span className="header__logo-icon"><BookHeart size={18} strokeWidth={2.25} /></span>
          BookMate
        </Link>

        <nav className="header__nav">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={`header__link ${isActive(link) ? 'header__link--active' : ''}`}
            >
              {link.label}
              {link.to === '/bookshelf' && shelf.length > 0 && <span className="header__count">{shelf.length}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="header__account">
          {ready && user && (
            <>
              <span className="header__user"><UserRound size={16} />{user.username}</span>
              <button className="header__icon-button" onClick={logOut} aria-label="Log out" title="Log out">
                <LogOut size={18} />
              </button>
            </>
          )}
          {ready && !user && (
            <Link to="/login" state={{ from: pathname }} className="header__login">Log in</Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
