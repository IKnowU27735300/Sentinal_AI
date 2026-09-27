import { useState, useEffect, useCallback } from 'react';
import { api } from './api';

export interface UserPreferences {
  theme: 'dark' | 'light' | 'system';
  sidebarCollapsed: boolean;
  compactMode: boolean;
  autoRefresh: boolean;
  refreshInterval: number; // seconds
  notifications: {
    enabled: boolean;
    sound: boolean;
    desktop: boolean;
  };
  dashboard: {
    defaultView: string;
    showCharts: boolean;
    showAuditLog: boolean;
  };
}

const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  sidebarCollapsed: false,
  compactMode: false,
  autoRefresh: true,
  refreshInterval: 30,
  notifications: {
    enabled: true,
    sound: false,
    desktop: false,
  },
  dashboard: {
    defaultView: 'dashboard',
    showCharts: true,
    showAuditLog: true,
  },
};

export function usePreferences() {
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [loading, setLoading] = useState(true);

  // Load preferences from backend
  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const stored = await api.get<UserPreferences>('/api/preferences');
        if (stored) {
          setPreferences({ ...DEFAULT_PREFERENCES, ...stored });
        }
      } catch {
        // Try localStorage as fallback
        const local = localStorage.getItem('sentinel-preferences');
        if (local) {
          try {
            setPreferences({ ...DEFAULT_PREFERENCES, ...JSON.parse(local) });
          } catch {
            // Ignore parse errors
          }
        }
      } finally {
        setLoading(false);
      }
    };

    loadPreferences();
  }, []);

  // Apply theme to document
  useEffect(() => {
    if (!loading) {
      const theme = preferences.theme;
      const root = document.documentElement;
      
      if (theme === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        root.classList.toggle('dark', prefersDark);
      } else {
        root.classList.toggle('dark', theme === 'dark');
      }
    }
  }, [preferences.theme, loading]);

  // Listen for system theme changes
  useEffect(() => {
    if (preferences.theme !== 'system') return;
    
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      document.documentElement.classList.toggle('dark', e.matches);
    };
    
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [preferences.theme]);

  const updatePreference = useCallback(async <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => {
    setPreferences(prev => {
      const updated = { ...prev, [key]: value };
      
      // Persist to localStorage immediately
      localStorage.setItem('sentinel-preferences', JSON.stringify(updated));
      
      // Persist to backend (fire and forget)
      api.post('/api/preferences', { [key]: value }).catch(() => {
        // Silently fail - localStorage is primary
      });
      
      return updated;
    });
  }, []);

  const resetPreferences = useCallback(async () => {
    setPreferences(DEFAULT_PREFERENCES);
    localStorage.setItem('sentinel-preferences', JSON.stringify(DEFAULT_PREFERENCES));
    await api.post('/api/preferences', DEFAULT_PREFERENCES).catch(() => {});
  }, []);

  const toggleTheme = useCallback(() => {
    const themes: Array<'dark' | 'light' | 'system'> = ['dark', 'light', 'system'];
    const currentIndex = themes.indexOf(preferences.theme);
    const nextTheme = themes[(currentIndex + 1) % themes.length];
    updatePreference('theme', nextTheme);
  }, [preferences.theme, updatePreference]);

  return {
    preferences,
    loading,
    updatePreference,
    resetPreferences,
    toggleTheme,
  };
}

// Backend API endpoints for preferences
export async function getPreferencesHandler(req: any, res: any) {
  // In production, fetch from DB
  res.json({}); // Return empty, frontend uses localStorage
}

export async function savePreferencesHandler(req: any, res: any) {
  // In production, save to DB
  res.json({ success: true });
}