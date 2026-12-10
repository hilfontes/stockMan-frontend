'use client';

import { useTheme } from 'next-themes';
import { useEffect } from 'react';
import type { ThemePreference } from '@/types/api';

/** Aplica o tema guardado no perfil quando o browser ainda não tem preferência local. */
export function ThemeSync({ preference }: { preference: ThemePreference }) {
  const { setTheme } = useTheme();
  useEffect(() => {
    if (!window.localStorage.getItem('theme')) setTheme(preference);
  }, [preference, setTheme]);
  return null;
}
