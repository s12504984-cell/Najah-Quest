import { createContext, useContext } from 'react';
import { messages } from '../i18n/ar.js';

const LanguageContext = createContext(null);
const arabicLocale = {
  locale: 'ar',
  dir: 'rtl',
  t(key, values = {}) {
    return (messages[key] ?? key).replace(
      /\{(\w+)\}/g,
      (token, name) => values[name] ?? token,
    );
  },
  setLocale() {},
};

export function LanguageProvider({ children }) {
  return (
    <LanguageContext.Provider value={arabicLocale}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
