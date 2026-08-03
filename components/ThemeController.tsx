'use client';

import { useEffect } from 'react';
import {
  applyThemePreference,
  getThemePreference,
  subscribeThemePreference,
} from '@/lib/storage';

export default function ThemeController() {
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: light)');
    const applyCurrent = () => applyThemePreference(getThemePreference());
    applyCurrent();
    media.addEventListener('change', applyCurrent);
    const unsubscribe = subscribeThemePreference(applyCurrent);
    return () => {
      media.removeEventListener('change', applyCurrent);
      unsubscribe();
    };
  }, []);

  return null;
}
