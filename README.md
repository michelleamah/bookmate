# BookMate

A Tinder-style book recommender: pick a genre, swipe through books, and save the ones you like to a virtual bookshelf where you can rate and comment on them.

## Tech stack

- **Frontend:** React, React Router, Sass, Vite
- **Backend:** Node.js, Express
- **Data:** [Open Library Subjects API](https://openlibrary.org/developers/api)
- **Storage:** Browser `localStorage` (no account or database needed)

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
| **Genre selection** | Choose from 8 genres (Fiction, Non-Fiction, Sci-Fi, Fantasy, Mystery, Romance, Thriller, Horror). |
| **Book swiper** | Shows 5 random books from that genre. ✔️ saves a book to your shelf with an "It's a match!" pop-up; ❌ skips it. |
| **Bookshelf** | All your liked books. Click one to open it, or "I've read this!" to remove it. |
| **Book details** | Give a book a 1–5 star rating and leave comments. These are saved, so they're still there when you come back. |

## Project structure

```
bookmate/
├── package.json          # one-command setup + dev scripts
├── server/
│   └── server.js         # GET /api/books?genre=fantasy → 5 random books
└── client/
    └── src/
        ├── App.jsx                 # routes
        ├── utils/books.js          # API call, bookshelf + review storage
        ├── components/             # Header, Footer, BookCover
        └── pages/                  # Home, GenreSelection, BookSwiper, Bookshelf, BookDetails
```

## API

`GET /api/books?genre=<subject>` returns 5 random books (with covers) from an Open Library subject:

```json
[{ "id": "OL27448W", "title": "The Lord of the Rings", "author": "J.R.R. Tolkien", "coverId": 14625765 }]
```

## Lessons learned

- **React Router:** navigating between pages and passing data with route parameters.
- **Async data:** fetching from an external API through my own Express server, with loading and error states.
- **State management:** React hooks plus `localStorage` so the shelf and reviews persist.
- **Styling:** Sass with BEM naming, shared variables and custom fonts.

## Next steps

- Real swipe gestures and card animations
- User accounts so your shelf follows you across devices
- More book info (descriptions, page counts, links to borrow)
- Let users pick several genres at once
