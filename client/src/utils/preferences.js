// Small reader preferences remembered in this browser.
const LANGUAGE_KEY = 'bookmate:language';

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'any', label: 'Any language' },
];

export const getLanguage = () => {
  const saved = localStorage.getItem(LANGUAGE_KEY);
  return LANGUAGES.some((l) => l.code === saved) ? saved : 'en';
};

export const setLanguage = (code) => localStorage.setItem(LANGUAGE_KEY, code);
