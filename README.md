# BookMate

A Tinder-style book recommender: pick a genre, swipe through books, and save the ones you like to a virtual bookshelf where you can rate and comment on them. Create an account to keep your shelf on any device.

## Tech stack

- **Frontend:** React, React Router, Sass, Vite, Lucide icons, Inter + Fraunces fonts
- **Backend:** Node.js, Express
- **Accounts:** bcrypt-hashed passwords, signed login cookie (JWT, httpOnly)
- **Data:** [Open Library API](https://openlibrary.org/developers/api) for books; a JSON file (`server/data/db.json`) for accounts
- **Guests:** shelf is kept in the browser's `localStorage` and moves into your account when you sign up

## Getting started

Requires Node.js 18 or newer.

```bash
git clone git@github.com:michelleamah/bookmate.git
cd bookmate
npm run setup   # installs packages for the root, server and client
npm run dev     # starts the API (port 3000) and the app (port 5173) together
```

Then open http://localhost:5173.

## Features

| Page | What it does |
| --- | --- |
| **Home** | Landing page with a "Start Matching" button. |
| **Genre selection** | Choose from 8 genres and the language you read in (English by default; Spanish, French, German or any). |
| **Book swiper** | Rounds of 10 books, each with a cover and short description. ♥ saves it with a stamped library-card "match"; ✕ skips it. "Meet 10 more" starts a new round instantly (it loads in the background), never repeating books you've seen or saved. |
| **Bookshelf** | All your liked books. Click one to open it, or "I've read this" to remove it. |
| **Book details** | Description, a 1–5 star rating and your comments. |
| **Log in / sign up** | Username + password. Logged in, your shelf and reviews are saved to your account. |

## Project structure

```
bookmate/
├── package.json          # one-command setup + dev scripts
├── server/
│   ├── server.js         # wires the routes together
│   ├── books.js          # Open Library: random books + descriptions
│   ├── auth.js           # sign up / log in / log out
│   ├── library.js        # a user's saved shelf + reviews
│   └── db.js             # tiny JSON-file database (server/data/, git-ignored)
└── client/
    └── src/
        ├── App.jsx                       # routes
        ├── context/LibraryContext.jsx    # who's logged in + their shelf, saved to the right place
        ├── utils/api.js                  # every call to the server
        ├── utils/guestStorage.js         # shelf for logged-out visitors
        ├── styles/_themes.scss            # the colour palette (berry + cream)
        ├── styles/partials/_variables.scss  # spacing, shadows, button styles
        ├── components/                   # Header, Footer, BookCover
        └── pages/                        # Home, GenreSelection, BookSwiper, Bookshelf, BookDetails, Login
```

## API

| Endpoint | What it does |
| --- | --- |
| `GET /api/books?genre=fantasy&language=en&count=10` | Up to 10 random books with covers and short descriptions, in that language |
| `POST /api/auth/signup` · `/login` · `/logout` | `{ username, password }`; sets or clears the login cookie |
| `GET /api/auth/me` | The logged-in user, or `null` |
| `GET` / `PUT /api/library` | The logged-in user's `{ shelf, reviews }` |

## Lessons learned

- **React Router:** navigating between pages and passing data with route parameters.
- **Async data:** fetching from an external API through my own Express server, with loading and error states.
- **State management:** React hooks plus `localStorage` so the shelf and reviews persist.
- **Styling:** Sass with BEM naming, shared variables and custom fonts.

## Next steps

- Move accounts from the JSON file to a hosted database (e.g. Postgres via Supabase) and deploy
- Real swipe gestures (drag the card left or right)
- Smarter recommendations based on what you've liked
- Automated tests for the server and key pages
