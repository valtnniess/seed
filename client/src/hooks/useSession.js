import { useMemo } from 'react';
import { STORAGE_KEYS } from '../constants.js';
import { getSessionId } from '../services/storage.js';

export function useSessionId() {
  return useMemo(() => getSessionId(STORAGE_KEYS.session), []);
}
