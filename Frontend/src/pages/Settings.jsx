import { useState, useContext, useEffect, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ThemeContext } from "../context/ThemeProvider";
import { SettingsContext } from "../context/SettingsContext";
import { FiRefreshCw, FiSearch, FiCheck, FiSave, FiAlertCircle } from "react-icons/fi";

import AccountSettings from "../components/Settings/AccountSettings";
import AppearanceSettings from "../components/Settings/AppearanceSettings";
import EditorSettings from "../components/Settings/EditorSettings";
import ExecutionSettings from "../components/Settings/ExecutionSettings";
import AISettings from "../components/Settings/AISettings";
import SharingSettings from "../components/Settings/SharingSettings";
import SecuritySettings from "../components/Settings/SecuritySettings";
import NotificationSettings from "../components/Settings/NotificationSettings";
import KeybindingSettings from "../components/Settings/KeybindingSettings";
import LanguageSettings from "../components/Settings/LanguageSettings";
import StorageSettings from "../components/Settings/StorageSettings";
import HelpSettings from "../components/Settings/HelpSettings";

const TABS = [
  { id: "account", name: "Account", icon: "👤", keywords: "profile username display name bio email avatar 2fa delete" },
  { id: "appearance", name: "Appearance", icon: "🎨", keywords: "theme dark light mode accent color compact animations layout" },
  { id: "editor", name: "Editor", icon: "📝", keywords: "font size tab wrap minimap line numbers cursor brackets folding theme" },
  { id: "execution", name: "Code Execution", icon: "▶️", keywords: "run timeout output memory stdin compile clear auto-run" },
  { id: "ai", name: "AI Assistant", icon: "🤖", keywords: "gemini ai model claude gpt explain refactor code completion" },
  { id: "sharing", name: "Sharing", icon: "🔗", keywords: "share permissions public private collaborate live session expiration" },
  { id: "security", name: "Privacy & Security", icon: "🔐", keywords: "2fa session timeout telemetry alerts crash logs privacy" },
  { id: "notifications", name: "Notifications", icon: "🔔", keywords: "email alerts desktop push sounds maintenance news" },
  { id: "keybindings", name: "Keyboard Shortcuts", icon: "⌨️", keywords: "shortcuts keys hotkeys vs code vim emacs keymap" },
  { id: "languages", name: "Language & Region", icon: "🌐", keywords: "display language timezone date format first day week" },
  { id: "storage", name: "Storage & Data", icon: "💾", keywords: "cache export backup data usage reset storage cloud" },
  { id: "help", name: "Help & About", icon: "❓", keywords: "version update docs support release notes stable" },
];

const Settings = () => {
  const { category = "account" } = useParams();
  const navigate = useNavigate();
  const { isDarkMode } = useContext(ThemeContext);
  const { 
    settings, 
    updateMultipleSettings, 
    loading, 
    resetAllSettings 
  } = useContext(SettingsContext);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [localSettings, setLocalSettings] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null); // 'loading' | 'success' | 'error' | null
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    if (settings) {
      setLocalSettings(prev => ({
        ...settings,
        ...prev, // Keep pending local tweaks if any
      }));
    }
  }, [settings]);

  // Compute pending differences between localSettings and server settings
  const changedKeys = useMemo(() => {
    if (!settings || !localSettings) return [];
    return Object.keys(localSettings).filter(key => {
      // Ignore internal metadata fields
      if (['_id', 'userId', '__v', 'createdAt', 'updatedAt'].includes(key)) return false;
      return localSettings[key] !== settings[key];
    });
  }, [localSettings, settings]);

  const hasUnsavedChanges = changedKeys.length > 0;

  const handleSettingChange = (key, value) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
    setSaveStatus(null);
  };

  const handleSave = async (overrides = null) => {
    const settingsToSave = overrides || localSettings;
    const diff = {};
    for (const key of Object.keys(settingsToSave)) {
      if (settings && settingsToSave[key] !== settings[key]) {
        diff[key] = settingsToSave[key];
      }
    }

    if (Object.keys(diff).length === 0) {
      setSaveStatus('success');
      setStatusMessage('All settings are up to date');
      setTimeout(() => setSaveStatus(null), 2500);
      return;
    }

    setIsSaving(true);
    setSaveStatus('loading');
    setStatusMessage('Saving changes...');

    try {
      const updated = await updateMultipleSettings(diff);
      setLocalSettings(updated);
      setSaveStatus('success');
      setStatusMessage('✓ Settings saved successfully');
      setTimeout(() => setSaveStatus(null), 3500);
    } catch (err) {
      console.error('Failed to save settings:', err);
      setSaveStatus('error');
      setStatusMessage(err.message || 'Failed to save settings');
      setTimeout(() => setSaveStatus(null), 4000);
    } finally {
      setIsSaving(false);
    }
  };

  // Keyboard shortcut Ctrl+S or Cmd+S inside Settings to quickly save
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (hasUnsavedChanges) {
          handleSave();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasUnsavedChanges, localSettings, settings]);

  // Seamless navigation: when clicking another tab, persist smoothly without roadblock
  const handleNavClick = async (path) => {
    if (hasUnsavedChanges) {
      // Auto-save pending changes in the background smoothly
      handleSave();
    }
    navigate(path);
  };

  const handleReset = async () => {
    if (window.confirm("Are you sure you want to reset all settings to their default values?")) {
      try {
        setIsSaving(true);
        const resetData = await resetAllSettings();
        setLocalSettings(resetData);
        setSaveStatus('success');
        setStatusMessage('✓ All settings reset to defaults');
        setTimeout(() => setSaveStatus(null), 3000);
      } catch (err) {
        setSaveStatus('error');
        setStatusMessage('Failed to reset settings');
      } finally {
        setIsSaving(false);
      }
    }
  };

  const activeCategory = category === "general" ? "account" : category;

  const renderContent = () => {
    const props = { 
      settings: localSettings, 
      onChange: handleSettingChange, 
      onSave: handleSave,
      isDarkMode 
    };
    switch(activeCategory) {
      case "account": return <AccountSettings {...props} />;
      case "appearance": return <AppearanceSettings {...props} />;
      case "editor": return <EditorSettings {...props} />;
      case "execution": return <ExecutionSettings {...props} />;
      case "ai": return <AISettings {...props} />;
      case "sharing": return <SharingSettings {...props} />;
      case "security":
      case "privacy-security":
        return <SecuritySettings {...props} />;
      case "notifications": return <NotificationSettings {...props} />;
      case "keybindings":
      case "shortcuts":
        return <KeybindingSettings {...props} />;
      case "languages":
      case "language-region":
        return <LanguageSettings {...props} />;
      case "storage":
      case "storage-data":
        return <StorageSettings {...props} />;
      case "help":
      case "help-about":
        return <HelpSettings {...props} />;
      default: return <AccountSettings {...props} />;
    }
  };

  if (loading || !settings) {
    return (
      <div className={`min-h-screen ${isDarkMode ? 'bg-[#0a0f1c] text-white' : 'bg-gray-50 text-gray-900'} p-8 flex flex-col justify-center items-center`}>
        <FiRefreshCw className="w-8 h-8 text-blue-500 animate-spin mb-4" />
        <p className="text-sm text-gray-400">Loading your IDE settings...</p>
      </div>
    );
  }

  const currentTab = TABS.find(t => t.id === activeCategory) || TABS[0];

  const filteredTabs = TABS.filter(tab => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return tab.name.toLowerCase().includes(q) || tab.keywords.toLowerCase().includes(q);
  });

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-[#0a0f1c] text-gray-200' : 'bg-gray-50 text-gray-800'} flex font-sans`}>
      {/* Sidebar */}
      <div className={`w-72 flex flex-col border-r flex-shrink-0 ${isDarkMode ? 'border-gray-800 bg-[#0d1326]' : 'border-gray-200 bg-white'}`}>
        <div className="p-6 pb-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">
              v2.0
            </span>
          </div>
          <div className="relative mt-4">
            <FiSearch className="absolute left-3 top-3 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search settings (e.g. font, 2fa, ai)..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-9 pr-3 py-2 rounded-lg text-sm outline-none border transition-colors ${
                isDarkMode 
                  ? 'bg-[#151b2d] border-gray-700 focus:border-blue-500 text-white placeholder-gray-500' 
                  : 'bg-gray-100 border-gray-300 focus:border-blue-500 text-gray-900 placeholder-gray-400'
              }`}
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-1">
          {filteredTabs.map(tab => {
            const isTabActive = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleNavClick(`/settings/${tab.id}`)}
                className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all text-left ${
                  isTabActive 
                    ? (isDarkMode ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30 shadow-sm' : 'bg-blue-50 text-blue-600 border border-blue-200 shadow-sm') 
                    : (isDarkMode ? 'hover:bg-gray-800/60 text-gray-400 hover:text-gray-200 border border-transparent' : 'hover:bg-gray-100 text-gray-600 hover:text-gray-900 border border-transparent')
                }`}
              >
                <span className="text-lg flex-shrink-0 flex items-center justify-center w-6">{tab.icon}</span>
                <span className="truncate flex-1">{tab.name}</span>
                {isTabActive && <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>}
              </button>
            );
          })}
          {filteredTabs.length === 0 && (
            <div className="text-center py-8 text-xs text-gray-400">
              No settings match "{searchQuery}"
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header bar with save/status */}
        <div className={`h-16 border-b flex items-center justify-between px-8 flex-shrink-0 z-10 ${isDarkMode ? 'border-gray-800 bg-[#0a0f1c]' : 'border-gray-200 bg-white'}`}>
          <div className="flex items-center space-x-3">
             <span className="text-2xl">{currentTab.icon}</span>
             <h2 className="text-xl font-bold">{currentTab.name}</h2>
             
             {saveStatus === 'loading' && (
               <span className="text-xs font-medium text-blue-500 flex items-center ml-4 bg-blue-500/10 border border-blue-500/20 px-2.5 py-1 rounded-full">
                 <FiRefreshCw className="animate-spin mr-1.5"/> Saving...
               </span>
             )}
             {saveStatus === 'success' && (
               <span className="text-xs font-medium text-emerald-500 flex items-center ml-4 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full animate-in fade-in">
                 <FiCheck className="mr-1"/> {statusMessage || 'Saved'}
               </span>
             )}
             {saveStatus === 'error' && (
               <span className="text-xs font-medium text-rose-500 flex items-center ml-4 bg-rose-500/10 border border-rose-500/20 px-2.5 py-1 rounded-full">
                 <FiAlertCircle className="mr-1"/> {statusMessage || 'Save failed'}
               </span>
             )}
          </div>
          <div className="flex items-center space-x-3">
            {hasUnsavedChanges && (
              <span className="text-xs px-2.5 py-1 rounded-full font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20 animate-pulse">
                {changedKeys.length} unsaved {changedKeys.length === 1 ? 'change' : 'changes'}
              </span>
            )}
            
            <button 
              type="button"
              onClick={handleReset} 
              className="px-3.5 py-1.5 text-xs text-red-500 hover:bg-red-500/10 rounded-lg transition-colors font-medium border border-transparent hover:border-red-500/20 cursor-pointer"
            >
              Reset All
            </button>
            
            <button 
              type="button"
              onClick={() => handleSave()} 
              disabled={!hasUnsavedChanges || isSaving}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-all flex items-center space-x-2 shadow-sm ${
                hasUnsavedChanges && !isSaving
                  ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer ring-2 ring-blue-500/30' 
                  : 'bg-gray-500/20 text-gray-400 cursor-not-allowed'
              }`}
            >
              {isSaving ? (
                <>
                  <FiRefreshCw className="animate-spin text-sm" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <FiSave className="text-sm" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-4xl mx-auto pb-16">
             {renderContent()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
