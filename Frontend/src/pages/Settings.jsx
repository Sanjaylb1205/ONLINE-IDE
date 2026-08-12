import { useState, useContext, useEffect } from "react";
import { ThemeContext } from "../context/ThemeProvider";
import { FiUser, FiMonitor, FiCode, FiSave, FiBell, FiShield } from "react-icons/fi";
import { LOCAL_STORAGE_USERNAME_KEY } from "../utils/constants";

const Settings = () => {
  const { isDarkMode, toggleTheme } = useContext(ThemeContext);
  const username = localStorage.getItem(LOCAL_STORAGE_USERNAME_KEY) || "Guest";
  
  // Editor Settings State
  const [fontSize, setFontSize] = useState(() => localStorage.getItem("editor_fontSize") || "14");
  const [tabSize, setTabSize] = useState(() => localStorage.getItem("editor_tabSize") || "2");
  const [autoSave, setAutoSave] = useState(() => localStorage.getItem("editor_autoSave") === "true");
  const [lineNumbers, setLineNumbers] = useState(() => localStorage.getItem("editor_lineNumbers") !== "false");

  useEffect(() => {
    localStorage.setItem("editor_fontSize", fontSize);
    localStorage.setItem("editor_tabSize", tabSize);
    localStorage.setItem("editor_autoSave", autoSave);
    localStorage.setItem("editor_lineNumbers", lineNumbers);
  }, [fontSize, tabSize, autoSave, lineNumbers]);

  return (
    <div className="flex-grow flex flex-col h-[calc(100vh-100px)] max-w-5xl mx-auto p-4 w-full relative z-10 overflow-y-auto custom-scrollbar">
      {/* Background Blur */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-blue-500/10 dark:bg-blue-500/5 rounded-full blur-[120px] -z-10 pointer-events-none"></div>

      <div className="mb-8 px-4">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center space-x-3">
          <FiShield className="text-blue-500" />
          <span>Settings</span>
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-2">Manage your account, appearance, and editor preferences.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 px-4">
        
        {/* Profile Card */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white/60 dark:bg-[#1a1f33]/60 backdrop-blur-md rounded-3xl p-6 border border-gray-200 dark:border-white/5 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-6 flex items-center">
              <FiUser className="mr-2 text-indigo-500" /> Profile
            </h2>
            <div className="flex flex-col items-center mb-6">
              <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white text-3xl font-bold shadow-lg mb-4">
                {username.charAt(0).toUpperCase()}
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">{username}</h3>
              <span className="px-3 py-1 bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-300 rounded-full text-xs font-semibold mt-2">
                Pro Plan
              </span>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Email Address</label>
                <input type="email" disabled value={`${username.toLowerCase()}@example.com`} className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2 text-gray-600 dark:text-gray-400 text-sm" />
              </div>
              <button className="w-full py-2 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 transition-colors rounded-xl text-sm font-semibold text-gray-700 dark:text-gray-300">
                Change Password
              </button>
            </div>
          </div>
        </div>

        {/* Preferences */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Appearance Section */}
          <div className="bg-white/60 dark:bg-[#1a1f33]/60 backdrop-blur-md rounded-3xl p-6 border border-gray-200 dark:border-white/5 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-6 flex items-center">
              <FiMonitor className="mr-2 text-blue-500" /> Appearance
            </h2>
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/5 rounded-2xl">
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white">Theme Mode</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Toggle between light and dark mode</p>
              </div>
              <button 
                onClick={toggleTheme}
                className={`w-14 h-7 flex items-center rounded-full p-1 transition-colors duration-300 ${isDarkMode ? 'bg-indigo-500' : 'bg-gray-300'}`}
              >
                <div className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform duration-300 ${isDarkMode ? 'translate-x-7' : 'translate-x-0'}`}></div>
              </button>
            </div>
          </div>

          {/* Editor Preferences */}
          <div className="bg-white/60 dark:bg-[#1a1f33]/60 backdrop-blur-md rounded-3xl p-6 border border-gray-200 dark:border-white/5 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-6 flex items-center">
              <FiCode className="mr-2 text-green-500" /> Editor Settings
            </h2>
            
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/5 rounded-2xl">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Font Size (px)</label>
                  <select 
                    value={fontSize} 
                    onChange={(e) => setFontSize(e.target.value)}
                    className="w-full bg-white dark:bg-[#1a1f33] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="12">12px</option>
                    <option value="14">14px (Default)</option>
                    <option value="16">16px</option>
                    <option value="18">18px</option>
                    <option value="20">20px</option>
                  </select>
                </div>
                
                <div className="p-4 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/5 rounded-2xl">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Tab Size</label>
                  <select 
                    value={tabSize} 
                    onChange={(e) => setTabSize(e.target.value)}
                    className="w-full bg-white dark:bg-[#1a1f33] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="2">2 spaces (Default)</option>
                    <option value="4">4 spaces</option>
                    <option value="8">8 spaces</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/5 rounded-2xl">
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white">Auto Save</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Automatically save files as you type</p>
                </div>
                <button 
                  onClick={() => setAutoSave(!autoSave)}
                  className={`w-14 h-7 flex items-center rounded-full p-1 transition-colors duration-300 ${autoSave ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                >
                  <div className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform duration-300 ${autoSave ? 'translate-x-7' : 'translate-x-0'}`}></div>
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/5 rounded-2xl">
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-white">Show Line Numbers</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Display line numbers in the editor margin</p>
                </div>
                <button 
                  onClick={() => setLineNumbers(!lineNumbers)}
                  className={`w-14 h-7 flex items-center rounded-full p-1 transition-colors duration-300 ${lineNumbers ? 'bg-indigo-500' : 'bg-gray-300 dark:bg-gray-600'}`}
                >
                  <div className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform duration-300 ${lineNumbers ? 'translate-x-7' : 'translate-x-0'}`}></div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
