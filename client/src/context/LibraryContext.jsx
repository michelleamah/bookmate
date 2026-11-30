import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as api from '../utils/api.js';
import { loadGuestLibrary, saveGuestLibrary, clearGuestLibrary } from '../utils/guestStorage.js';
import { emptyTaste, mergeTastes, recordSwipe } from '../utils/taste.js';

// One place that knows who is logged in and what's on their shelf.
// Logged in  -> the library is saved to the server (follows you to any device).
// Logged out -> the library is saved in this browser only.
const LibraryContext = createContext(null);

const EMPTY = { shelf: [], reviews: {}, taste: emptyTaste() };

// Libraries saved before taste profiles existed don't have one yet
const withTaste = (library) => ({ ...library, taste: library.taste ?? emptyTaste() });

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

      findBook: (id) => library.shelf.find((book) => book.id === id),
      isOnShelf: (id) => library.shelf.some((book) => book.id === id),

      addToShelf: (book) =>
        update((lib) => (lib.shelf.some((b) => b.id === book.id) ? lib : { ...lib, shelf: [...lib.shelf, book] })),
      removeFromShelf: (id) => update((lib) => ({ ...lib, shelf: lib.shelf.filter((book) => book.id !== id) })),
      updateBook: (id, changes) =>
        update((lib) => ({ ...lib, shelf: lib.shelf.map((book) => (book.id === id ? { ...book, ...changes } : book)) })),
      // Every like or skip teaches the taste profile
      recordSwipe: (book, liked) => update((lib) => ({ ...lib, taste: recordSwipe(lib.taste, book, liked) })),
      resetTaste: () => update((lib) => ({ ...lib, taste: emptyTaste() })),
      addReview: (id, review) =>
        update((lib) => ({ ...lib, reviews: { ...lib.reviews, [id]: [...(lib.reviews[id] ?? []), review] } })),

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
