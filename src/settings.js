import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { palettes } from './theme';
import { translate } from './i18n';

const KEY = 'dalab.settings.v1';
const SettingsContext = createContext(null);
export const useSettings = () => useContext(SettingsContext);

// Remembers the person's language (en | so) and theme (dark | light) on this phone.
export function SettingsProvider({ children }) {
  const [mode, setModeState] = useState('dark');
  const [lang, setLangState] = useState('en');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const v = JSON.parse(raw);
          if (v.mode === 'light' || v.mode === 'dark') setModeState(v.mode);
          if (v.lang === 'en' || v.lang === 'so') setLangState(v.lang);
        }
      } catch (e) {
        // storage not available: keep the defaults
      }
      setReady(true);
    })();
  }, []);

  const save = (next) => {
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  };
  const setMode = useCallback(
    (m) => {
      setModeState(m);
      save({ mode: m, lang });
    },
    [lang]
  );
  const setLang = useCallback(
    (l) => {
      setLangState(l);
      save({ mode, lang: l });
    },
    [mode]
  );

  const value = useMemo(
    () => ({
      mode,
      isDark: mode === 'dark',
      colors: palettes[mode],
      lang,
      setMode,
      setLang,
      t: (key, vars) => translate(lang, key, vars),
    }),
    [mode, lang, setMode, setLang]
  );

  if (!ready) return null;
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
