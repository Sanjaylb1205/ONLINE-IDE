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
      if (data.theme) {
        if (data.theme === 'Dark' && !isDarkMode) toggleTheme();
        if (data.theme === 'Light' && isDarkMode) toggleTheme();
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

    if (key === 'theme') {
      if (value === 'Dark' && !isDarkMode) toggleTheme();
      if (value === 'Light' && isDarkMode) toggleTheme();
    }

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

  const clearAIHistory = async () => {
    try {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      await fetch(`${BACKEND_API_URL}/api/chat/history/clear`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (err) {
      console.error('Error clearing AI history:', err);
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
        localStorage.removeItem(LOCAL_STORAGE_TOKEN_KEY);
        window.location.href = '/login';
      }
    } catch (err) {
      console.error('Error deleting account:', err);
    }
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSetting, loading, fetchSettings, resetAllSettings, clearAIHistory, deleteAccount }}>
      {children}
    </SettingsContext.Provider>
  );
};
