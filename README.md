# BookMate

A Tinder-style book recommender: pick a genre, swipe through books, and save the ones you like to a virtual bookshelf where you can rate and comment on them. Create an account to keep your shelf on any device.

**Try it live: [bookmate-mfzd.onrender.com](https://bookmate-mfzd.onrender.com)** (on Render's free plan, the first visit after a quiet spell can take up to a minute to wake up).

## Tech stack

- **Frontend:** React, React Router, Sass, Vite, Lucide icons, Inter + Fraunces fonts
- **Backend:** Node.js, Express
- **Accounts:** bcrypt-hashed passwords, signed login cookie (JWT, httpOnly)
- **Data:** [Open Library API](https://openlibrary.org/developers/api) for books; Postgres for accounts in production (a local JSON file in development)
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

Run the tests (storage, recommendations, taste profile):

```bash
npm test
```

## Deploying

BookMate runs as **one web service**: in production the Express server also serves the built React app.
Accounts are stored in **Postgres** when `DATABASE_URL` is set, otherwise in a local JSON file.

1. **Database:** create a free Postgres database (e.g. [Neon](https://neon.tech) or [Supabase](https://supabase.com)) and copy its connection string. Tables are created automatically on first start.
2. **App:** on [Render](https://render.com), choose **New → Blueprint** and pick this repo. `render.yaml` sets everything up; paste the connection string as `DATABASE_URL` when asked. `JWT_SECRET` is generated for you.
3. Render builds with `npm run setup && npm run build` and starts with `npm start`. Health check: `/api/health`.

Any Node host works the same way: set `DATABASE_URL` and `JWT_SECRET`, build, then `npm start`.

## Features

| Page | What it does |
| --- | --- |
| **Home** | Landing page with a "Start Matching" button. |
| **Genre selection** | Choose from 8 genres and the language you read in (English by default; Spanish, French, German or any). |
| **Book swiper** | Rounds of 10 books, each with a cover and short description. ♥ saves it with a stamped library-card "match"; ✕ skips it; ↺ undoes the last swipe. Books other readers rated show their average. "Meet 10 more" starts a new round instantly (it loads in the background), never repeating books you've seen or saved. |
| **Bookshelf (TBR pile)** | Your liked books on wooden shelves, plus a **Your taste** panel: what BookMate has learned and how often you like its picks vs. random ones. **Finished it** moves a book to the **Finished** tab; **Unmatch** removes it and counts against its topics. Neither comes back in future rounds. |
| **Finished** | Every book you've read, newest first, with the date and all your ratings and notes (and a nudge to review ones you haven't). |
| **Book details** | Short description with **View full description**, a 1–5 star rating, your comments, and Finished it / Unmatch. Finished books can share their review with the community (or make it private again). **What other readers think** lists everyone's shared reviews and the average rating. Opens for any book, so books from the feed can be added to your pile. |
| **Community** | A live feed of reviews readers have shared, newest first, updated every 15 seconds. Your own reviews can be removed; other people's can be reported, and 3 reports hide a review. |
| **Log in / sign up** | Username + password. Logged in, your shelf and reviews are saved to your account. |

## How recommendations work

BookMate learns from every swipe, a simple **content-based recommender**:

1. Each book carries topics from Open Library ("Dragons", "Time travel", "Found family"), cleaned up on the server.
2. A **like** adds points to the book's topics (+2) and author (+3); a **skip** takes one away. Older swipes fade by 2% per swipe, so tastes can change.
3. After 3 swipes, each round asks Open Library for books matching your strongest interests (topics liked across several books first, then a random few liked once) and ranks them; topics you keep skipping count against a book.
4. About **70%** of a round is picks for you, each labelled with why ("Because you liked *Crooked Kingdom*"); **30%** stays random so you still discover new things. At most 2 books per author per round.
5. The **Your taste** panel compares your like rate on picks-for-you with random picks, which shows whether the recommendations are working.

Code: `client/src/utils/taste.js` (learning) and `server/recommend.js` (topic cleanup + ranking).

## Project structure

```
bookmate/
├── package.json          # one-command setup + dev scripts
├── server/
│   ├── server.js         # wires the routes together
│   ├── books.js          # Open Library: picks for you + discovery picks, descriptions
│   ├── recommend.js      # topic cleanup + ranking books against a reader's taste
│   ├── auth.js           # sign up / log in / log out
│   ├── library.js        # a user's saved shelf + reviews
│   ├── db/               # account storage: Postgres in production, JSON file locally
│   └── test/             # automated tests (node --test)
└── client/
    └── src/
        ├── App.jsx                       # routes
        ├── context/LibraryContext.jsx    # who's logged in + their shelf, saved to the right place
        ├── utils/api.js                  # every call to the server
        ├── utils/guestStorage.js         # shelf for logged-out visitors
        ├── utils/taste.js                # the taste profile: learns from likes and skips
        ├── styles/_themes.scss            # the colour palette (berry + cream)
        ├── styles/partials/_variables.scss  # spacing, shadows, button styles
        ├── components/                   # Header, Footer, BookCover
        └── pages/                        # Home, GenreSelection, BookSwiper, Bookshelf, BookDetails, Login
```

## API

| Endpoint | What it does |
| --- | --- |
| `GET /api/books?genre=fantasy&language=en&count=10&like=Magic&dislike=Vampires&author=…` | Up to 10 books: ~70% ranked for your taste (with a `reason`), ~30% random |
| `POST /api/auth/signup` · `/login` · `/logout` | `{ username, password }`; sets or clears the login cookie |
| `GET /api/auth/me` | The logged-in user, or `null` |
| `GET` / `PUT /api/library` | The logged-in user's `{ shelf, reviews }` |
| `GET /api/community/feed?before=…` | Latest shared reviews, 20 at a time |
| `GET /api/community/books/:id` | A book's shared reviews and average rating |
| `GET /api/community/ratings?ids=…` | Average ratings for up to 30 books |
| `POST /api/community/reviews` · `DELETE /api/community/reviews/:id` · `POST …/:id/report` | Share, remove (your own) or report a review (logged in; rate limited) |

## Lessons learned

- **React Router:** navigating between pages and passing data with route parameters.
- **Async data:** fetching from an external API through my own Express server, with loading and error states.
- **State management:** React hooks plus `localStorage` so the shelf and reviews persist.
- **Styling:** Sass with BEM naming, shared variables and custom fonts.

## Next steps

- Real swipe gestures (drag the card left or right)
- Recommendations v2: match books by meaning using AI text embeddings, then "readers like you also liked" once there are enough users
- Browser tests for the key flows (swipe, like, log in)
