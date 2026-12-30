import React, { createContext, useState, useContext, useCallback } from 'react';
import { translations } from './translations';

const LanguageContext = createContext(null);

const getInitialLang = () => {
  const saved = localStorage.getItem('billify_lang');
  return saved === 'ta' || saved === 'en' ? saved : 'en';
};

export const LanguageProvider = ({ children }) => {
  const [lang, setLangState] = useState(getInitialLang);

  const setLang = useCallback((newLang) => {
    setLangState(newLang);
    localStorage.setItem('billify_lang', newLang);
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'ta' : 'en');
  }, [lang, setLang]);

  // t('section.key') with optional {placeholder} interpolation.
  const t = useCallback((key, vars) => {
    const parts = key.split('.');
    let value = translations[lang];
    for (const p of parts) {
      value = value?.[p];
    }
    // Fallback to English, then the key itself.
    if (value === undefined) {
      let fb = translations.en;
      for (const p of parts) fb = fb?.[p];
      value = fb;
    }
    if (value === undefined) return key;
    if (vars && typeof value === 'string') {
      return value.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : `{${k}}`));
    }
    return value;
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLang = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLang must be used within LanguageProvider');
  return ctx;
};

export default LanguageContext;
