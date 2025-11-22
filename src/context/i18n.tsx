
'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import en from '@/locales/en.json';
import ar from '@/locales/ar.json';
import enLogin from '@/locales/en/login.json';
import arLogin from '@/locales/ar/login.json';
import enDashboard from '@/locales/en/dashboard.json';
import arDashboard from '@/locales/ar/dashboard.json';
import enAddClient from '@/locales/en/add-client.json';
import arAddClient from '@/locales/ar/add-client.json';
import enMap from '@/locales/en/map.json';
import arMap from '@/locales/ar/map.json';
import enAnalysis from '@/locales/en/analysis.json';
import arAnalysis from '@/locales/ar/analysis.json';
import enMarketAnalysis from '@/locales/en/market-analysis.json';
import arMarketAnalysis from '@/locales/ar/market-analysis.json';
import enSmartAgent from '@/locales/en/smart-agent.json';
import arSmartAgent from '@/locales/ar/smart-agent.json';
import enContact from '@/locales/en/contact.json';
import arContact from '@/locales/ar/contact.json';
import enTraining from '@/locales/en/training.json';
import arTraining from '@/locales/ar/training.json';
import enMessaging from '@/locales/en/messaging.json';
import arMessaging from '@/locales/ar/messaging.json';
import enSettings from '@/locales/en/settings.json';
import arSettings from '@/locales/ar/settings.json';

type Locale = 'en' | 'ar';

const translations = {
  en: {
    ...en,
    login: enLogin,
    dashboard: enDashboard,
    addClient: enAddClient,
    map: enMap,
    analysis: enAnalysis,
    marketAnalysis: enMarketAnalysis,
    smartAgent: enSmartAgent,
    contact: enContact,
    training: enTraining,
    messaging: enMessaging,
    settings: enSettings,
  },
  ar: {
    ...ar,
    login: arLogin,
    dashboard: arDashboard,
    addClient: arAddClient,
    map: arMap,
    analysis: arAnalysis,
    marketAnalysis: arMarketAnalysis,
    smartAgent: arSmartAgent,
    contact: arContact,
    training: arTraining,
    messaging: arMessaging,
    settings: arSettings,
  }
};

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, options?: { [key: string]: string | number }) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>('en');

  useEffect(() => {
    const storedLocale = localStorage.getItem('locale') as Locale | null;
    if (storedLocale && ['en', 'ar'].includes(storedLocale)) {
      setLocale(storedLocale);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('locale', locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    // Add a class for Arabic font
    if (locale === 'ar') {
      document.body.classList.add('font-ar');
    } else {
      document.body.classList.remove('font-ar');
    }
  }, [locale]);

  const t = (key: string, options?: { [key: string]: string | number }): string => {
    const keys = key.split('.');
    let result: any = translations[locale];
    for (const k of keys) {
      result = result?.[k];
      if (result === undefined) {
        // Fallback to English if translation is missing
        let fallbackResult: any = translations.en;
        for (const fk of keys) {
          fallbackResult = fallbackResult?.[fk];
        }
        if (fallbackResult === undefined) return key;
        result = fallbackResult;
        break;
      }
    }

    if (typeof result === 'string' && options) {
      Object.keys(options).forEach((optKey) => {
        result = result.replace(`{${optKey}}`, String(options[optKey]));
      });
    }

    return result ?? key;
  };

  const value = {
    locale,
    setLocale: (newLocale: Locale) => setLocale(newLocale),
    t,
  };

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (context === undefined) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
}
