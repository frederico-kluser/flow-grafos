
import { useState, useEffect } from 'react';
import { translations, Language } from '../i18n/locales';

export const useLanguage = () => {
  const [language, setLanguage] = useState<Language>('en');

  useEffect(() => {
    // 1. Try local storage
    const stored = localStorage.getItem('app_language') as Language;
    if (stored && ['en', 'pt', 'es'].includes(stored)) {
      setLanguage(stored);
      return;
    }

    // 2. Try browser detection
    const browserLang = navigator.language.split('-')[0];
    if (browserLang === 'pt') setLanguage('pt');
    else if (browserLang === 'es') setLanguage('es');
    else setLanguage('en'); // Default fallback
  }, []);

  const changeLanguage = (lang: Language) => {
    setLanguage(lang);
    localStorage.setItem('app_language', lang);
  };

  const t = (key: keyof typeof translations['en']) => {
    return translations[language][key] || translations['en'][key];
  };

  return { language, changeLanguage, t };
};
