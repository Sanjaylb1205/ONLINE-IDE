import { useState, useContext, useEffect, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ThemeContext } from "../context/ThemeProvider";
import { SettingsContext } from "../context/SettingsContext";
import { 
  FiSettings, FiCode, FiUser, FiShield, FiBell, FiDatabase, 
  FiCommand, FiLink, FiMonitor, FiRefreshCw, FiAlertCircle, FiSearch, FiHelpCircle, FiFile, FiShare2, FiActivity
} from "react-icons/fi";
import { BiWrench } from "react-icons/bi";
import { GiBrain } from "react-icons/gi";
import { LOCAL_STORAGE_USERNAME_KEY, LOCAL_STORAGE_TOKEN_KEY, BACKEND_API_URL } from "../utils/constants";
import GeneralSettings from "../components/Settings/GeneralSettings";
import EditorSettings from "../components/Settings/EditorSettings";
import ExecutionSettings from "../components/Settings/ExecutionSettings";
import LanguageSettings from "../components/Settings/LanguageSettings";
import AISettings from "../components/Settings/AISettings";
import ProjectSettings from "../components/Settings/ProjectSettings";
import SharingSettings from "../components/Settings/SharingSettings";
import AccountSettings from "../components/Settings/AccountSettings";
import SecuritySettings from "../components/Settings/SecuritySettings";
import NotificationSettings from "../components/Settings/NotificationSettings";
import KeybindingSettings from "../components/Settings/KeybindingSettings";
import AppearanceSettings from "../components/Settings/AppearanceSettings";
import UsageSettings from "../components/Settings/UsageSettings";
import HelpSettings from "../components/Settings/HelpSettings";
import AdvancedSettings from "../components/Settings/AdvancedSettings";

const TABS = [
  { id: "general", name: "General", icon: <FiSettings /> },
  { id: "editor", name: "Editor", icon: <FiCode /> },
  { id: "execution", name: "Code Execution", icon: <FiMonitor /> },
  { id: "languages", name: "Languages", icon: <BiWrench /> },
  { id: "ai", name: "AI Assistant", icon: <GiBrain /> },
  { id: "projects", name: "Files & Projects", icon: <FiFile /> },
  { id: "sharing", name: "Sharing", icon: <FiShare2 /> },
  { id: "account", name: "Account", icon: <FiUser /> },
  { id: "security", name: "Security & Privacy", icon: <FiShield /> },
  { id: "notifications", name: "Notifications", icon: <FiBell /> },
  { id: "keybindings", name: "Keyboard Shortcuts", icon: <FiCommand /> },
  { id: "appearance", name: "Appearance", icon: <FiMonitor /> },
  { id: "usage", name: "Usage & Limits", icon: <FiActivity /> },
  { id: "help", name: "Help & Support", icon: <FiHelpCircle /> },
  { id: "advanced", name: "Advanced", icon: <FiAlertCircle /> },
];

const Settings = () => {
  const { category } = useParams();
  const navigate = useNavigate();
  const { isDarkMode } = useContext(ThemeContext);
  const { settings, updateSetting, loading, resetAllSettings } = useContext(SettingsContext);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  const [localSettings, setLocalSettings] = useState({});
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);
  const [pendingNav, setPendingNav] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null);

  useEffect(() => {
    if (settings) {
      setLocalSettings(settings);
      setUnsavedChanges(false);
    }
  }, [settings]);

  const handleSettingChange = (key, value) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
    setUnsavedChanges(true);
    setSaveStatus(null);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveStatus('loading');
    try {
      // Create an array of promises for each setting change
      const updatePromises = [];
      for (const key of Object.keys(localSettings)) {
        if (localSettings[key] !== settings[key]) {
          updatePromises.push(updateSetting(key, localSettings[key]));
        }
      }
      
      // Wait for all backend updates to complete
      await Promise.all(updatePromises);

      setUnsavedChanges(false);
      setSaveStatus('success');
      setTimeout(() => setSaveStatus(null), 3000);
      
      if (pendingNav) {
        navigate(pendingNav);
        setPendingNav(null);
        setShowUnsavedModal(false);
      }
    } catch (err) {
      console.error(err);
      setSaveStatus('error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleNavClick = (e, path) => {
    if (unsavedChanges) {
      e.preventDefault();
      setPendingNav(path);
      setShowUnsavedModal(true);
    }
  };

  const discardChanges = () => {
    setLocalSettings(settings);
    setUnsavedChanges(false);
    setShowUnsavedModal(false);
    if (pendingNav) {
      navigate(pendingNav);
      setPendingNav(null);
    }
  };

  const handleReset = async () => {
    if(window.confirm("Reset all settings to default?")) {
      await resetAllSettings();
    }
  };

  const renderContent = () => {
    const props = { settings: localSettings, onChange: handleSettingChange, isDarkMode };
    switch(category) {
      case "general": return <GeneralSettings {...props} />;
      case "editor": return <EditorSettings {...props} />;
      case "execution": return <ExecutionSettings {...props} />;
      case "languages": return <LanguageSettings {...props} />;
      case "ai": return <AISettings {...props} />;
      case "projects": return <ProjectSettings {...props} />;
      case "sharing": return <SharingSettings {...props} />;
      case "account": return <AccountSettings {...props} />;
      case "security": return <SecuritySettings {...props} />;
      case "notifications": return <NotificationSettings {...props} />;
      case "keybindings": return <KeybindingSettings {...props} />;
      case "appearance": return <AppearanceSettings {...props} />;
      case "usage": return <UsageSettings {...props} />;
      case "help": return <HelpSettings {...props} />;
      case "advanced": return <AdvancedSettings {...props} />;
      default: return <GeneralSettings {...props} />;
    }
  };

  if (loading || !settings) {
    return (
      <div className={`min-h-screen ${isDarkMode ? 'bg-[#0a0f1c] text-white' : 'bg-gray-50 text-gray-900'} p-8 flex justify-center items-center`}>
        <FiRefreshCw className="w-8 h-8 text-blue-500 animate-spin mb-4" />
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-[#0a0f1c] text-gray-200' : 'bg-gray-50 text-gray-800'} flex font-sans`}>
      {/* Sidebar */}
      <div className={`w-72 flex flex-col border-r ${isDarkMode ? 'border-gray-800 bg-[#0d1326]' : 'border-gray-200 bg-white'}`}>
        <div className="p-6">
          <h1 className="text-2xl font-bold">Settings</h1>
          <div className="relative mt-4">
            <FiSearch className="absolute left-3 top-3 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search settings..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-10 pr-4 py-2 rounded-lg text-sm outline-none border ${isDarkMode ? 'bg-[#151b2d] border-gray-700 focus:border-blue-500' : 'bg-gray-100 border-gray-300 focus:border-blue-500'}`}
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-1">
          {TABS.filter(t => t.name.toLowerCase().includes(searchQuery.toLowerCase())).map(tab => (
            <Link 
              key={tab.id}
              to={`/settings/${tab.id}`}
              onClick={(e) => handleNavClick(e, `/settings/${tab.id}`)}
              className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm transition-colors ${category === tab.id ? (isDarkMode ? 'bg-blue-600/20 text-blue-400' : 'bg-blue-100 text-blue-600') : (isDarkMode ? 'hover:bg-gray-800 text-gray-400 hover:text-gray-200' : 'hover:bg-gray-100 text-gray-600 hover:text-gray-900')}`}
            >
              <span className="text-lg">{tab.icon}</span>
              <span>{tab.name}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header bar with save/status */}
        <div className={`h-16 border-b flex items-center justify-between px-8 flex-shrink-0 ${isDarkMode ? 'border-gray-800 bg-[#0a0f1c]' : 'border-gray-200 bg-white'}`}>
          <div className="flex items-center space-x-4">
             <h2 className="text-xl font-semibold">{TABS.find(t => t.id === category)?.name || 'General'}</h2>
             {saveStatus === 'loading' && <span className="text-sm text-blue-500 flex items-center"><FiRefreshCw className="animate-spin mr-2"/> Saving...</span>}
             {saveStatus === 'success' && <span className="text-sm text-green-500 flex items-center">✓ Settings saved successfully</span>}
             {saveStatus === 'error' && <span className="text-sm text-red-500 flex items-center">⚠ Failed to save settings</span>}
          </div>
          <div className="flex items-center space-x-3">
            {unsavedChanges && (
              <span className="text-sm text-yellow-500 mr-2">Unsaved changes</span>
            )}
            <button onClick={handleReset} className="px-4 py-2 text-sm text-red-500 hover:bg-red-500/10 rounded-lg transition-colors">Reset</button>
            <button 
              onClick={handleSave} 
              disabled={!unsavedChanges || isSaving}
              className={`px-4 py-2 text-sm rounded-lg transition-colors ${unsavedChanges ? 'bg-blue-600 hover:bg-blue-700 text-white' : 'bg-gray-600 text-gray-400 cursor-not-allowed'}`}
            >
              Save Changes
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-4xl mx-auto">
             {renderContent()}
          </div>
        </div>
      </div>

      {/* Unsaved Changes Modal */}
      {showUnsavedModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className={`w-[400px] p-6 rounded-xl shadow-2xl ${isDarkMode ? 'bg-[#151b2d] border border-gray-800' : 'bg-white border border-gray-200'}`}>
            <h3 className="text-xl font-semibold mb-2">Unsaved Changes</h3>
            <p className={`text-sm mb-6 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>You have unsaved changes. Do you want to save them before leaving?</p>
            <div className="flex justify-end space-x-3">
              <button onClick={discardChanges} className="px-4 py-2 text-sm text-red-400 hover:bg-red-400/10 rounded-lg">Discard Changes</button>
              <button onClick={() => setShowUnsavedModal(false)} className="px-4 py-2 text-sm text-gray-400 hover:bg-gray-800 rounded-lg">Stay</button>
              <button onClick={handleSave} className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg">Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
