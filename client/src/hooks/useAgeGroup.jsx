import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AGE_IDS, STORAGE_KEYS } from '../constants.js';
import { storage } from '../services/storage.js';

const AgeContext = createContext(null);

export function AgeProvider({ children }) {
  const [ageGroup, setAgeState] = useState(() => {
    const saved = storage.get(STORAGE_KEYS.age);
    return AGE_IDS.includes(saved) ? saved : null;
  });
  const [dialogOpen, setDialogOpen] = useState(false);

  const setAgeGroup = useCallback((id) => {
    if (!AGE_IDS.includes(id)) return;
    storage.set(STORAGE_KEYS.age, id);
    setAgeState(id);
    setDialogOpen(false);
  }, []);

  const value = useMemo(
    () => ({ ageGroup, setAgeGroup, dialogOpen, openAgeDialog: () => setDialogOpen(true), closeAgeDialog: () => setDialogOpen(false) }),
    [ageGroup, setAgeGroup, dialogOpen],
  );
  return <AgeContext.Provider value={value}>{children}</AgeContext.Provider>;
}

export function useAgeGroup() {
  const ctx = useContext(AgeContext);
  if (!ctx) throw new Error('useAgeGroup debe usarse dentro de AgeProvider');
  return ctx;
}
