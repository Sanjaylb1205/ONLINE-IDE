import React, { createContext, useState, useEffect, useContext } from 'react';
import { ThemeContext } from './ThemeProvider';
import { LOCAL_STORAGE_TOKEN_KEY, LOCAL_STORAGE_USERNAME_KEY, BACKEND_API_URL } from '../utils/constants';

export const SettingsContext = createContext();

const applyAccentColor = (accent) => {
  if (!accent) return;
  const colorMap = {
    Blue: '#3b82f6',
    Purple: '#a855f7',
    Emerald: '#10b981',
    Rose: '#f43f5e',
    Amber: '#f59e0b',
    Cyan: '#06b6d4',
  };
  const hex = colorMap[accent] || '#3b82f6';
  document.documentElement.style.setProperty('--accent-primary', hex);
  document.documentElement.setAttribute('data-accent', accent.toLowerCase());
};

export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const { isDarkMode, toggleTheme } = useContext(ThemeContext);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      if (!token) {
        setLoading(false);
        return;
      }
      
      const res = await fetch(`${BACKEND_API_URL}/api/settings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to load settings');
      const data = await res.json();
      
      setSettings(data);
      
      // Sync stored username if available
      if (data.username && data.username !== 'Guest') {
        localStorage.setItem(LOCAL_STORAGE_USERNAME_KEY, data.username);
      }
      
      // Apply theme on load
      const targetTheme = data.appTheme || data.theme;
      if (targetTheme === 'Dark' && !isDarkMode) toggleTheme();
      if (targetTheme === 'Light' && isDarkMode) toggleTheme();

      // Apply accent color
      if (data.accentColor) {
        applyAccentColor(data.accentColor);
      }
    } catch (err) {
      console.error('Error fetching settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = async (key, value) => {
    return updateMultipleSettings({ [key]: value });
  };

  const updateMultipleSettings = async (changes) => {
    if (!changes || Object.keys(changes).length === 0) return settings;

    // Optimistic UI update
    setSettings(prev => ({
      ...(prev || {}),
      ...changes
    }));

    // Handle instant theme switch
    if (changes.theme || changes.appTheme) {
      const newTheme = changes.appTheme || changes.theme;
      if (newTheme === 'Dark' && !isDarkMode) toggleTheme();
      if (newTheme === 'Light' && isDarkMode) toggleTheme();
    }

    // Handle instant accent switch
    if (changes.accentColor) {
      applyAccentColor(changes.accentColor);
    }

    // Handle username update in localStorage
    if (changes.username) {
      localStorage.setItem(LOCAL_STORAGE_USERNAME_KEY, changes.username);
    }

    try {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      const res = await fetch(`${BACKEND_API_URL}/api/settings`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(changes)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || 'Failed to update settings');
      
      setSettings(prev => ({ ...(prev || {}), ...data }));
      return data;
    } catch (err) {
      console.error('Error updating settings:', err);
      // Revert on failure
      fetchSettings();
      throw err;
    }
  };

  const resetAllSettings = async () => {
    try {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      const res = await fetch(`${BACKEND_API_URL}/api/settings/reset`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setSettings(data);
      if (data.accentColor) applyAccentColor(data.accentColor);
      return data;
    } catch (err) {
      console.error('Error resetting settings:', err);
      throw err;
    }
  };

  const clearAIHistory = async () => {
    try {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      await fetch(`${BACKEND_API_URL}/api/chat/history/clear`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (err) {
      console.error('Error clearing AI history:', err);
      throw err;
    }
  };

  const deleteAccount = async () => {
    try {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      const res = await fetch(`${BACKEND_API_URL}/api/user/delete`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        localStorage.clear();
        sessionStorage.clear();
        window.location.href = '/login';
      } else {
        const data = await res.json();
        alert(data.msg || 'Failed to delete account');
      }
    } catch (err) {
      console.error('Error deleting account:', err);
      alert('Error deleting account: ' + err.message);
    }
  };

  return (
    <SettingsContext.Provider value={{ 
      settings, 
      updateSetting, 
      updateMultipleSettings, 
      loading, 
      fetchSettings, 
      resetAllSettings, 
      clearAIHistory, 
      deleteAccount 
    }}>
      {children}
    </SettingsContext.Provider>
  );
};
