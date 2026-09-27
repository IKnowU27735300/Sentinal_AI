import React from 'react';
import { Moon, Sun, Monitor, RotateCcw } from 'lucide-react';
import { usePreferences } from '../../hooks/usePreferences';

export function ThemeToggle() {
  const { preferences, toggleTheme } = usePreferences();

  const themeIcons = {
    dark: <Moon size={18} className="text-yellow-400" />,
    light: <Sun size={18} className="text-amber-400" />,
    system: <Monitor size={18} className="text-blue-400" />,
  };

  const themeLabels = {
    dark: 'Dark',
    light: 'Light',
    system: 'System',
  };

  return (
    <div className="flex items-center gap-1 bg-gray-800/50 rounded-lg p-1 border border-gray-700">
      {(['dark', 'light', 'system'] as const).map(theme => (
        <button
          key={theme}
          onClick={() => toggleTheme()}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
            preferences.theme === theme
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
          }`}
          title={themeLabels[theme]}
        >
          {themeIcons[theme]}
          <span className="hidden sm:inline">{themeLabels[theme]}</span>
        </button>
      ))}
    </div>
  );
}

export function ThemeSelect() {
  const { preferences, updatePreference } = usePreferences();

  const themes = [
    { value: 'dark' as const, label: 'Dark', icon: <Moon size={16} className="text-yellow-400" /> },
    { value: 'light' as const, label: 'Light', icon: <Sun size={16} className="text-amber-400" /> },
    { value: 'system' as const, label: 'System', icon: <Monitor size={16} className="text-blue-400" /> },
  ];

  return (
    <select
      value={preferences.theme}
      onChange={(e) => updatePreference('theme', e.target.value as any)}
      className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-blue-500 outline-none appearance-none bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiM5Y2EzYjgiIHN0cm9rZS13aWR0aD0iMiI+PHBhdGggZD0ibTYgOWw2IDYgNi02Ii8+PC9zdmc+')] bg-right-2 bg-no-repeat pr-8"
    >
      {themes.map(t => (
        <option key={t.value} value={t.value}>{t.label}</option>
      ))}
    </select>
  );
}