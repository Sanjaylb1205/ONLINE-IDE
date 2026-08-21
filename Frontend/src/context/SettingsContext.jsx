import React, { createContext, useState, useEffect, useContext } from 'react';

import { ThemeContext } from './ThemeProvider'; // Assuming ThemeContext is here
import { LOCAL_STORAGE_TOKEN_KEY, BACKEND_API_URL } from '../utils/constants';
export const SettingsContext = createContext();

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
      const data = await res.json();
      
      setSettings(data);
      
      // Apply theme on load
      if (data.appearance) {
        if (data.appearance.theme === 'Dark' && !isDarkMode) toggleTheme();
        if (data.appearance.theme === 'Light' && isDarkMode) toggleTheme();
      }
      
    } catch (err) {
      console.error('Error fetching settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = async (key, value) => {
    // Optimistic UI update
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));

    try {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      await fetch(`${BACKEND_API_URL}/api/settings`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ key, value })
      });
    } catch (err) {
      console.error('Error updating setting:', err);
      // Revert on failure
      fetchSettings();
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
    } catch (err) {
      console.error('Error resetting settings:', err);
    }
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSetting, loading, fetchSettings, resetAllSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};
