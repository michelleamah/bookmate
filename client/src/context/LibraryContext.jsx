import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as api from '../utils/api.js';
import { loadGuestLibrary, saveGuestLibrary, clearGuestLibrary } from '../utils/guestStorage.js';
import { emptyTaste, mergeTastes, recordSwipe, recordUnmatch } from '../utils/taste.js';
import { bookKey } from '../utils/bookKey.js';

// One place that knows who is logged in and what's on their shelf.
// Logged in  -> the library is saved to the server (follows you to any device).
// Logged out -> the library is saved in this browser only.
const LibraryContext = createContext(null);

const EMPTY = { shelf: [], reviews: {}, taste: emptyTaste(), finished: [] };

// Libraries saved before taste profiles or finished books existed don't have them yet
const withTaste = (library) => ({ ...library, taste: library.taste ?? emptyTaste(), finished: library.finished ?? [] });

// When a guest logs in, keep what they saved before logging in.
const mergeLibraries = (account, guest) => {
  const ids = new Set(account.shelf.map((book) => book.id));
  const reviews = { ...account.reviews };
  Object.entries(guest.reviews).forEach(([id, list]) => {
    reviews[id] = [...(reviews[id] ?? []), ...list];
  });
  return {
    shelf: [...account.shelf, ...guest.shelf.filter((book) => !ids.has(book.id))],
    reviews,
    taste: mergeTastes(account.taste, guest.taste),
    finished: [...account.finished, ...guest.finished.filter((book) => !account.finished.some((f) => f.id === book.id))],
  };
};

export const LibraryProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [library, setLibrary] = useState(EMPTY);

  const loadAccountLibrary = useCallback(async () => {
    const guest = withTaste(loadGuestLibrary());
    const account = withTaste(await api.getLibrary());
    const hasGuestData = guest.shelf.length > 0 || Object.keys(guest.reviews).length > 0 || guest.taste.swipes > 0;
    const merged = hasGuestData ? mergeLibraries(account, guest) : account;
    if (hasGuestData) {
      await api.saveLibrary(merged);
      clearGuestLibrary();
    }
    setLibrary(merged);
  }, []);

  // On first load: are we already logged in?
  useEffect(() => {
    api.getCurrentUser().then(async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        await loadAccountLibrary().catch(() => setLibrary(EMPTY));
      } else {
        setLibrary(withTaste(loadGuestLibrary()));
      }
      setReady(true);
    });
  }, [loadAccountLibrary]);

  // Every change the user makes is saved to the right place (account or this browser).
  const needsSave = useRef(false);

  const update = useCallback((change) => {
    needsSave.current = true;
    setLibrary(change);
  }, []);

  useEffect(() => {
    if (!needsSave.current) return;
    needsSave.current = false;
    if (user) api.saveLibrary(library).catch((error) => console.error('Could not save library:', error));
    else saveGuestLibrary(library);
  }, [library, user]);

  const value = useMemo(() => {
    const signIn = async (signInFn, username, password) => {
      const signedIn = await signInFn(username, password);
      setUser(signedIn);
      await loadAccountLibrary();
    };

    return {
      user,
      ready,
      shelf: library.shelf,
      reviews: library.reviews,
      taste: library.taste,
      finished: library.finished, // books read, oldest first; each has finishedAt

      // A book on the TBR pile, or one already finished (then it has finishedAt)
      findBook: (id) => library.shelf.find((book) => book.id === id) ?? library.finished.find((book) => book.id === id),
      isOnShelf: (id) => library.shelf.some((book) => book.id === id),

      // Has this reader already dealt with this book (saved, finished or passed on)?
      // Matched by id and by title + author, so a book listed twice by Open Library still counts.
      knownBooks: () => {
        const ids = new Set([...library.taste.skipped, ...library.shelf.map((b) => b.id), ...library.finished.map((b) => b.id)]);
        const keys = new Set([...library.shelf, ...library.finished].map(bookKey));
        return { ids, keys };
      },

      addToShelf: (book) =>
        update((lib) => (lib.shelf.some((b) => b.id === book.id) ? lib : { ...lib, shelf: [...lib.shelf, book] })),
      // Read it: off the TBR pile, remembered so it's never suggested again
      finishBook: (id) =>
        update((lib) => {
          const book = lib.shelf.find((b) => b.id === id);
          if (!book) return lib;
          const { title, author, coverId, topics, description } = book;
          const read = { id, title, author, coverId, topics, description, finishedAt: new Date().toISOString() };
          return { ...lib, shelf: lib.shelf.filter((b) => b.id !== id), finished: [...lib.finished, read] };
        }),
      // Changed my mind: off the pile, counted against its topics, never suggested again
      unmatchBook: (id) =>
        update((lib) => {
          const book = lib.shelf.find((b) => b.id === id);
          if (!book) return lib;
          return { ...lib, shelf: lib.shelf.filter((b) => b.id !== id), taste: recordUnmatch(lib.taste, book) };
        }),
      updateBook: (id, changes) =>
        update((lib) => ({
          ...lib,
          shelf: lib.shelf.map((book) => (book.id === id ? { ...book, ...changes } : book)),
          finished: lib.finished.map((book) => (book.id === id ? { ...book, ...changes } : book)),
        })),
      // Every like or skip teaches the taste profile
      recordSwipe: (book, liked) => update((lib) => ({ ...lib, taste: recordSwipe(lib.taste, book, liked) })),
      // Take back the last swipe: put the taste profile back as it was, and un-save the book if it was a like
      undoSwipe: ({ book, liked, tasteBefore }) =>
        update((lib) => ({
          ...lib,
          taste: tasteBefore,
          shelf: liked ? lib.shelf.filter((b) => b.id !== book.id) : lib.shelf,
        })),
      resetTaste: () => update((lib) => ({ ...lib, taste: emptyTaste() })),
      addReview: (id, review) =>
        update((lib) => ({ ...lib, reviews: { ...lib.reviews, [id]: [...(lib.reviews[id] ?? []), review] } })),
      // A review shared with the community has sharedId; this marks it private again after it's taken down
      forgetShared: (sharedId) =>
        update((lib) => ({
          ...lib,
          reviews: Object.fromEntries(
            Object.entries(lib.reviews).map(([id, list]) => [
              id,
              list.map(({ sharedId: shared, ...review }) => (shared && shared !== sharedId ? { ...review, sharedId: shared } : review)),
            ]),
          ),
        })),

      logIn: (username, password) => signIn(api.logIn, username, password),
      signUp: (username, password) => signIn(api.signUp, username, password),
      logOut: async () => {
        await api.logOut();
        setUser(null);
        setLibrary(withTaste(loadGuestLibrary()));
      },
    };
  }, [user, ready, library, update, loadAccountLibrary]);

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components -- the hook belongs with its provider
export const useLibrary = () => useContext(LibraryContext);
