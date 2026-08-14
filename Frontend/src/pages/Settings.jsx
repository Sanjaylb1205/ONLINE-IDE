import { useState, useContext, useEffect } from "react";
import { ThemeContext } from "../context/ThemeProvider";
import { SettingsContext } from "../context/SettingsContext";
import { 
  FiSettings, FiCode, FiUser, FiShield, FiBell, FiDatabase, 
  FiCommand, FiLink, FiMonitor, FiRefreshCw, FiGithub, FiGitlab, FiDownload,
  FiFileText, FiHardDrive, FiCpu, FiTerminal, FiAlertCircle, FiUploadCloud, FiSearch, FiMail, FiX
} from "react-icons/fi";
import { BsStars, BsDiscord, BsSlack, BsGoogle, BsWindows } from "react-icons/bs";
import { BiGlobe, BiCodeAlt, BiSave, BiPalette, BiFontFamily, BiFontSize, BiGridAlt, BiListUl, BiAlignLeft, BiTab, BiBracket, BiAlignRight, BiBot, BiKey, BiLockAlt, BiHistory } from "react-icons/bi";
import { LOCAL_STORAGE_USERNAME_KEY, LOCAL_STORAGE_TOKEN_KEY } from "../utils/constants";

// Helper Components
const ToggleButton = ({ active, onClick }) => (
  <button 
    onClick={onClick}
    className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-300 ${active ? 'bg-indigo-500' : 'bg-gray-600'}`}
  >
    <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ${active ? 'translate-x-6' : 'translate-x-0'}`}></div>
  </button>
);

const Section = ({ title, description, children }) => (
  <div className="mb-8">
    <h2 className="text-lg font-semibold mb-1">{title}</h2>
    {description && <p className="text-sm text-gray-400 mb-4">{description}</p>}
    <div className="border border-gray-800 rounded-xl overflow-hidden bg-[#0d1326]">
      {children}
    </div>
  </div>
);

const RowWrapper = ({ title, description, icon: Icon, children, isLast }) => (
  <div className={`flex items-center justify-between p-4 ${!isLast ? 'border-b border-gray-800' : ''}`}>
    <div className="flex items-start space-x-4 max-w-[70%]">
      {Icon && <div className="mt-0.5"><Icon className="text-xl text-gray-400" /></div>}
      <div>
        <div className="font-medium">{title}</div>
        {description && <div className="text-xs text-gray-500 mt-1">{description}</div>}
      </div>
    </div>
    <div className="flex items-center justify-end flex-1 pl-4">
      {children}
    </div>
  </div>
);

const ToggleRow = ({ title, description, icon, active, onChange, isLast }) => (
  <RowWrapper title={title} description={description} icon={icon} isLast={isLast}>
    <ToggleButton active={active} onClick={onChange} />
  </RowWrapper>
);

const SelectRow = ({ title, description, icon, value, options, onChange, isLast }) => (
  <RowWrapper title={title} description={description} icon={icon} isLast={isLast}>
    <div className="w-[200px]">
      <select 
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-[#151b2d] border border-gray-700 rounded-lg px-3 py-1.5 text-sm outline-none focus:border-indigo-500 appearance-none"
      >
        {options.map(opt => <option key={opt.value || opt} value={opt.value || opt}>{opt.label || opt}</option>)}
      </select>
    </div>
  </RowWrapper>
);

const InputRow = ({ title, description, icon, type = "text", value, onChange, placeholder, isLast }) => (
  <RowWrapper title={title} description={description} icon={icon} isLast={isLast}>
    <input 
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-[200px] bg-[#151b2d] border border-gray-700 rounded-lg px-3 py-1.5 text-sm outline-none focus:border-indigo-500"
    />
  </RowWrapper>
);

const ActionRow = ({ title, description, icon, buttonText, onClick, danger, isLast }) => (
  <RowWrapper title={title} description={description} icon={icon} isLast={isLast}>
    <button 
      onClick={onClick}
      className={`px-4 py-2 rounded-lg text-sm transition-colors flex items-center space-x-2 ${
        danger 
          ? "bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30" 
          : "bg-[#151b2d] hover:bg-gray-800 border border-gray-700 text-gray-300"
      }`}
    >
      <span>{buttonText}</span>
    </button>
  </RowWrapper>
);


const defaultSettings = {
  // Fallbacks if not loaded
  theme: "Dark",
  accentColor: "Purple",
};

const Settings = () => {
  const { isDarkMode, toggleTheme } = useContext(ThemeContext);
  const { settings, updateSetting, loading, resetAllSettings } = useContext(SettingsContext);
  const [activeTab, setActiveTab] = useState("Editor");
  const [activeModal, setActiveModal] = useState(null);
  const [pendingIntegration, setPendingIntegration] = useState(null);
  const [genericModalData, setGenericModalData] = useState(null);
  const [profilePicLoading, setProfilePicLoading] = useState(false);

  const savedUsername = localStorage.getItem(LOCAL_STORAGE_USERNAME_KEY);
  useEffect(() => {
    if (settings && savedUsername && savedUsername !== settings.username) {
      updateSetting("username", savedUsername);
    }
  }, [settings, savedUsername, updateSetting]);

  const handleProfilePicChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setProfilePicLoading(true);
      setTimeout(() => {
        const url = URL.createObjectURL(e.target.files[0]);
        updateSetting("profilePicture", url);
        setProfilePicLoading(false);
      }, 1000);
    }
  };

  const handleExportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(settings, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "user_settings_export.json");
    document.body.appendChild(downloadAnchorNode); 
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const openConfirmModal = (title, desc, actionName, isDanger, iconName) => {
    setGenericModalData({ title, desc, actionName, isDanger, iconName });
    setActiveModal('genericConfirm');
  };

  const handleIntegrationToggle = (key) => {
    if (settings[key]) {
      updateSetting(key, false);
    } else {
      setPendingIntegration(key);
      setActiveModal('integrationAuth');
    }
  };

  const submitModal = async (e, modalName) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerText;
    btn.innerText = "Processing...";
    btn.disabled = true;

    try {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      
      if (modalName === 'password') {
        const currentPassword = e.target.elements[0].value;
        const newPassword = e.target.elements[1].value;
        const confirmPassword = e.target.elements[2].value;

        if (newPassword !== confirmPassword) {
          throw new Error('Passwords do not match');
        }

        const res = await fetch('http://localhost:5000/api/user/password', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ currentPassword, newPassword })
        });
        
        const data = await res.json();
        if (!res.ok) throw new Error(data.msg || 'Failed to update password');
      } else if (modalName === 'delete') {
        const res = await fetch('http://localhost:5000/api/user/delete', {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (!res.ok) throw new Error('Failed to delete account');
      }

      btn.innerText = "Success!";
      btn.classList.add("bg-green-600");
      setTimeout(() => {
        setActiveModal(null);
        if (modalName === 'delete' || modalName === 'factoryReset') {
          localStorage.clear();
          window.location.href = "/login";
        } else if (modalName === 'integrationAuth') {
          updateSetting(pendingIntegration, true);
          setPendingIntegration(null);
        } else if (modalName === 'resetAll') {
          resetAllSettings();
        }
      }, 1000);
    } catch (err) {
      console.error(err);
      btn.innerText = err.message || "Error";
      btn.classList.add("bg-red-600");
      setTimeout(() => {
        btn.innerText = originalText;
        btn.classList.remove("bg-red-600");
        btn.disabled = false;
      }, 2000);
    }
  };

  const tabs = [
    { name: "Editor", icon: <FiCode /> },
    { name: "Appearance", icon: <BiPalette /> },
    { name: "Keybindings", icon: <FiCommand /> },
    { name: "Account", icon: <FiUser /> },
    { name: "Privacy & Security", icon: <FiShield /> },
    { name: "Integrations", icon: <FiLink /> },
    { name: "Notifications", icon: <FiBell /> },
    { name: "Data & Storage", icon: <FiDatabase /> },
    { name: "Advanced", icon: <FiSettings /> },
  ];

  if (loading || !settings) {
    return (
      <div className={`min-h-screen ${isDarkMode ? 'bg-[#0a0f1c] text-white' : 'bg-gray-50 text-gray-900'} p-8 flex justify-center items-center`}>
        <div className="flex flex-col items-center">
            <FiRefreshCw className="w-8 h-8 text-indigo-500 animate-spin mb-4" />
            <span className="text-gray-400">Loading settings...</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-[#0a0f1c] text-gray-200' : 'bg-gray-50 text-gray-800'} transition-colors duration-300 flex font-sans`}>
      <div className="px-10 py-8 flex justify-between items-start flex-shrink-0 w-full absolute top-0 left-0 z-10">
        <div>
          <h1 className="text-3xl font-bold mb-2">Settings</h1>
          <p className="text-gray-400 text-sm">Manage your preferences and account settings</p>
        </div>
        <button 
          onClick={() => setActiveModal('resetAll')}
          className="flex items-center space-x-2 px-4 py-2 bg-transparent border border-gray-700 hover:border-gray-500 rounded-lg text-sm transition-colors text-gray-300"
        >
          <FiRefreshCw className="text-gray-400" />
          <span>Reset to defaults</span>
        </button>
      </div>

      <div className="flex flex-grow overflow-hidden px-6 pt-32 w-full max-w-7xl mx-auto">
        <div className="w-[260px] flex-shrink-0 overflow-y-auto custom-scrollbar pr-4 pb-10">
          <div className="space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.name}
                onClick={() => setActiveTab(tab.name)}
                className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg transition-colors text-sm ${
                  activeTab === tab.name 
                    ? "bg-indigo-600/20 text-indigo-400" 
                    : "text-gray-400 hover:bg-white/5 hover:text-gray-200"
                }`}
              >
                <span className="text-lg">{tab.icon}</span>
                <span>{tab.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex-grow overflow-y-auto custom-scrollbar pl-8 pr-10 pb-20">
          
          {/* EDITOR TAB */}
          {activeTab === "Editor" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <Section title="Basic Settings">
                <SelectRow icon={BiFontFamily} title="Font Family" description="Set the font family used in editor" value={settings.fontFamily} onChange={(v) => updateSetting("fontFamily", v)} options={["JetBrains Mono", "Fira Code", "Consolas", "Monaco", "Courier New"]} />
                <SelectRow icon={BiFontSize} title="Font Size" description="Set the font size in pixels" value={settings.fontSize} onChange={(v) => updateSetting("fontSize", v)} options={["12px", "14px", "16px", "18px", "20px"]} />
                <SelectRow icon={BiAlignLeft} title="Line Height" description="Set the line height for better readability" value={settings.lineHeight} onChange={(v) => updateSetting("lineHeight", v)} options={["1.2", "1.4", "1.6", "1.8", "2.0"]} />
                <SelectRow icon={BiTab} title="Tab Size" description="Number of spaces per tab" value={settings.tabSize} onChange={(v) => updateSetting("tabSize", v)} options={["2", "4", "8"]} isLast />
              </Section>
              
              <Section title="Editor Behavior">
                <ToggleRow icon={BiAlignLeft} title="Word Wrap" description="Wrap long lines in the editor" active={settings.wordWrap} onChange={() => updateSetting("wordWrap", !settings.wordWrap)} />
                <ToggleRow icon={BiListUl} title="Line Numbers" description="Show line numbers in the editor" active={settings.lineNumbers} onChange={() => updateSetting("lineNumbers", !settings.lineNumbers)} />
                <ToggleRow icon={FiMonitor} title="Minimap" description="Show code minimap on the right" active={settings.minimap} onChange={() => updateSetting("minimap", !settings.minimap)} />
                <ToggleRow icon={BiAlignLeft} title="Auto Indentation" description="Automatically adjust indentation" active={settings.autoIndentation} onChange={() => updateSetting("autoIndentation", !settings.autoIndentation)} />
                <ToggleRow icon={BiBracket} title="Auto Closing Brackets" description="Automatically add closing brackets" active={settings.autoClosingBrackets} onChange={() => updateSetting("autoClosingBrackets", !settings.autoClosingBrackets)} />
                <ToggleRow icon={BiBracket} title="Auto Closing Quotes" description="Automatically add closing quotes" active={settings.autoClosingQuotes} onChange={() => updateSetting("autoClosingQuotes", !settings.autoClosingQuotes)} />
                <ToggleRow icon={FiFileText} title="Trim Trailing Whitespace" description="Remove trailing spaces on save" active={settings.trimTrailingWhitespace} onChange={() => updateSetting("trimTrailingWhitespace", !settings.trimTrailingWhitespace)} />
                <SelectRow icon={BiCodeAlt} title="Cursor Style" description="Change the cursor appearance" value={settings.cursorStyle} onChange={(v) => updateSetting("cursorStyle", v)} options={["line", "block", "underline"]} />
                <ToggleRow icon={BiCodeAlt} title="Cursor Blinking" description="Enable cursor blinking animation" active={settings.cursorBlinking} onChange={() => updateSetting("cursorBlinking", !settings.cursorBlinking)} />
                <ToggleRow icon={BiGridAlt} title="Smooth Scrolling" description="Enable smooth scrolling in editor" active={settings.smoothScrolling} onChange={() => updateSetting("smoothScrolling", !settings.smoothScrolling)} isLast />
              </Section>

              <Section title="Code Intelligence">
                <ToggleRow icon={BsStars} title="Auto Complete" description="Show suggestions while typing" active={settings.autoComplete} onChange={() => updateSetting("autoComplete", !settings.autoComplete)} />
                <ToggleRow icon={FiCode} title="Parameter Hints" description="Show function parameter hints" active={settings.parameterHints} onChange={() => updateSetting("parameterHints", !settings.parameterHints)} />
                <ToggleRow icon={BiGlobe} title="IntelliSense Suggestions" description="Enable advanced code analysis" active={settings.intelliSenseSuggestions} onChange={() => updateSetting("intelliSenseSuggestions", !settings.intelliSenseSuggestions)} />
                <ToggleRow icon={BiAlignLeft} title="Code Folding" description="Enable code folding" active={settings.codeFolding} onChange={() => updateSetting("codeFolding", !settings.codeFolding)} isLast />
              </Section>

              <Section title="Editor Autosave">
                <ToggleRow icon={BiSave} title="Enable Autosave" description="Automatically save your code" active={settings.autoSave} onChange={() => updateSetting("autoSave", !settings.autoSave)} />
                <ToggleRow icon={BiAlignRight} title="Format on Save" description="Automatically format code before saving" active={settings.formatOnSave} onChange={() => updateSetting("formatOnSave", !settings.formatOnSave)} isLast />
              </Section>
            </div>
          )}

          {/* APPEARANCE TAB */}
          {activeTab === "Appearance" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <Section title="Theme & Colors">
                <RowWrapper title="Theme" description="Choose your preferred theme" icon={BiPalette}>
                  <div className="flex p-0.5 bg-[#151b2d] border border-gray-700 rounded-lg">
                    {["Light", "Dark", "System"].map((mode) => (
                      <button key={mode} onClick={() => updateSetting("theme", mode)} className={`px-4 py-1 text-sm rounded-md transition-colors ${settings.theme === mode ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-gray-200"}`}>
                        {mode}
                      </button>
                    ))}
                  </div>
                </RowWrapper>
                <SelectRow icon={BiPalette} title="Accent Color" description="Primary color for UI elements" value={settings.accentColor} onChange={(v) => updateSetting("accentColor", v)} options={["Purple", "Blue", "Green", "Orange", "Red"]} isLast />
              </Section>

              <Section title="UI Customization">
                <SelectRow icon={BiGridAlt} title="Sidebar Position" description="Position of the main sidebar" value={settings.sidebarPosition} onChange={(v) => updateSetting("sidebarPosition", v)} options={["Left", "Right"]} />
                <ToggleRow icon={BiGridAlt} title="Compact Mode" description="Reduce padding and margins" active={settings.compactMode} onChange={() => updateSetting("compactMode", !settings.compactMode)} />
                <SelectRow icon={BiGridAlt} title="UI Density" description="Adjust the spacing of UI" value={settings.uiDensity} onChange={(v) => updateSetting("uiDensity", v)} options={["Compact", "Comfortable", "Spacious"]} />
                <SelectRow icon={BiGridAlt} title="Border Radius" description="Roundness of UI elements" value={settings.borderRadius} onChange={(v) => updateSetting("borderRadius", v)} options={["None", "Small", "Medium", "Large", "Full"]} />
                <SelectRow icon={BiGridAlt} title="Icon Size" description="Size of icons in the sidebar" value={settings.iconSize} onChange={(v) => updateSetting("iconSize", v)} options={["Small", "Medium", "Large"]} />
                <SelectRow icon={BiFontFamily} title="Font Style" description="General UI font style" value={settings.fontStyle} onChange={(v) => updateSetting("fontStyle", v)} options={["Normal", "Italic"]} />
                <SelectRow icon={FiMonitor} title="Zoom Level" description="Overall interface zoom" value={settings.zoomLevel} onChange={(v) => updateSetting("zoomLevel", v)} options={["80%", "90%", "100%", "110%", "120%"]} isLast />
              </Section>

              <Section title="Visual Effects">
                <SelectRow icon={FiMonitor} title="Animation Speed" description="Speed of UI transitions" value={settings.animationSpeed} onChange={(v) => updateSetting("animationSpeed", v)} options={["Off", "Slow", "Normal", "Fast"]} />
                <ToggleRow icon={FiMonitor} title="Enable Glassmorphism" description="Use translucent blurred backgrounds" active={settings.enableGlassmorphism} onChange={() => updateSetting("enableGlassmorphism", !settings.enableGlassmorphism)} />
                <SelectRow icon={FiMonitor} title="Background Blur" description="Intensity of backdrop blur" value={settings.backgroundBlur} onChange={(v) => updateSetting("backgroundBlur", v)} options={["Low", "Medium", "High"]} />
                <SelectRow icon={FiMonitor} title="Editor Background Opacity" description="Transparency of editor background" value={settings.editorBackgroundOpacity} onChange={(v) => updateSetting("editorBackgroundOpacity", v)} options={["80%", "90%", "100%"]} />
                <InputRow icon={FiMonitor} title="Custom Wallpaper" description="Image URL for background" value={settings.customWallpaper} onChange={(v) => updateSetting("customWallpaper", v)} placeholder="https://..." isLast />
              </Section>
            </div>
          )}

          {/* KEYBINDINGS TAB */}
          {activeTab === "Keybindings" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <Section title="Keymap Configurations">
                <SelectRow icon={FiCommand} title="Preset Keymap" description="Use shortcuts from popular editors" value={settings.keymap} onChange={(v) => updateSetting("keymap", v)} options={["VS Code", "Sublime Text", "Atom", "IntelliJ"]} />
                <ToggleRow icon={FiTerminal} title="Vim Mode" description="Enable Vim keybindings" active={settings.vimMode} onChange={() => updateSetting("vimMode", !settings.vimMode)} />
                <ToggleRow icon={FiTerminal} title="Emacs Mode" description="Enable Emacs keybindings" active={settings.emacsMode} onChange={() => updateSetting("emacsMode", !settings.emacsMode)} isLast />
              </Section>
              
              <Section title="Manage Shortcuts">
                <ActionRow icon={FiRefreshCw} title="Reset Shortcuts" description="Restore default keybindings" buttonText="Reset" onClick={() => {}} />
                <ActionRow icon={FiDownload} title="Export Shortcuts" description="Save your keybindings to a file" buttonText="Export" onClick={() => {}} />
                <ActionRow icon={FiUploadCloud} title="Import Shortcuts" description="Load keybindings from a file" buttonText="Import" onClick={() => {}} isLast />
              </Section>

              <Section title="Custom Editor Shortcuts">
                <ActionRow icon={FiSearch} title="Search Keyboard Shortcuts" description="Find existing shortcuts" buttonText="Search" onClick={() => {}} />
                <ActionRow icon={FiCode} title="Custom Shortcut Editor" description="Open the JSON editor for keybindings" buttonText="Open Editor" onClick={() => {}} isLast />
              </Section>
            </div>
          )}

          {/* ACCOUNT TAB */}
          {activeTab === "Account" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="border border-gray-800 rounded-xl overflow-hidden bg-[#0d1326] p-6 flex items-center space-x-6">
                <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white text-3xl font-bold shadow-lg overflow-hidden">
                  {settings.profilePicture ? (
                    <img src={settings.profilePicture} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    (settings.username || "G").charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white mb-1">{settings.username}</h3>
                  <p className="text-gray-400 text-sm mb-2">{settings.email}</p>
                  <span className="px-3 py-1 bg-purple-500/20 text-purple-400 rounded-full text-xs font-semibold border border-purple-500/30">
                    Pro Plan
                  </span>
                </div>
                <div className="flex-1 flex justify-end relative">
                  <label className="cursor-pointer px-4 py-2 bg-[#151b2d] border border-gray-700 rounded-lg text-sm transition-colors text-gray-300 hover:bg-gray-800">
                    {profilePicLoading ? "Uploading..." : "Change Picture"}
                    <input type="file" className="hidden" accept="image/*" onChange={handleProfilePicChange} disabled={profilePicLoading} />
                  </label>
                </div>
              </div>

              <Section title="Profile Information">
                <InputRow icon={FiUser} title="Username" description="Your public display name" value={settings.username} onChange={(v) => updateSetting("username", v)} />
                <InputRow icon={FiUser} title="Full Name" description="Your real name (optional)" value={settings.fullName} onChange={(v) => updateSetting("fullName", v)} placeholder="John Doe" />
                <InputRow icon={FiMail} title="Email Address" description="Primary contact email" value={settings.email} onChange={(v) => updateSetting("email", v)} type="email" isLast />
              </Section>

              <Section title="Security & Authentication">
                <ActionRow icon={BiKey} title="Change Password" description="Update your account password" buttonText="Update Password" onClick={() => setActiveModal('password')} />
                <ToggleRow icon={BiLockAlt} title="Two-Factor Authentication (2FA)" description="Secure your account with 2FA" active={settings.twoFactorAuth} onChange={() => updateSetting("twoFactorAuth", !settings.twoFactorAuth)} isLast />
              </Section>

              <Section title="Connected Accounts">
                <ActionRow 
                  icon={BsGoogle} title="Google" description="Connect your Google account" 
                  buttonText={settings.googleConnected ? "Disconnect" : "Connect"} 
                  onClick={() => handleIntegrationToggle("googleConnected")} 
                  danger={settings.googleConnected}
                />
                <ActionRow 
                  icon={FiGithub} title="GitHub" description="Connect your GitHub account" 
                  buttonText={settings.githubConnected ? "Disconnect" : "Connect"} 
                  onClick={() => handleIntegrationToggle("githubConnected")} 
                  danger={settings.githubConnected}
                  isLast 
                />
              </Section>

              <Section title="Session & Data Management">
                <ActionRow icon={FiMonitor} title="Session Management" description="View and manage active devices" buttonText="Manage Sessions" onClick={() => setActiveModal('sessions')} />
                <ActionRow icon={BiHistory} title="Login History" description="View recent login activity" buttonText="View History" onClick={() => setActiveModal('history')} />
                <ActionRow icon={BiKey} title="API Keys" description="Manage personal access tokens" buttonText="Manage Keys" onClick={() => setActiveModal('apikeys')} />
                <ActionRow icon={FiDownload} title="Export User Data" description="Download a copy of your data" buttonText="Export Data" onClick={handleExportData} />
                <ActionRow icon={FiAlertCircle} title="Delete Account" description="Permanently remove your account" buttonText="Delete Account" onClick={() => setActiveModal('delete')} danger isLast />
              </Section>
            </div>
          )}

          {/* PRIVACY & SECURITY TAB */}
          {activeTab === "Privacy & Security" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <Section title="Security Settings">
                <ToggleRow icon={BiLockAlt} title="Enable 2FA" description="Require two-factor authentication" active={settings.twoFactorAuth} onChange={() => updateSetting("twoFactorAuth", !settings.twoFactorAuth)} />
                <ToggleRow icon={FiShield} title="Data Encryption" description="Encrypt stored projects at rest" active={settings.dataEncryption} onChange={() => updateSetting("dataEncryption", !settings.dataEncryption)} />
                <InputRow icon={FiMail} title="Account Recovery Email" description="Alternative email for recovery" value={settings.accountRecoveryEmail} onChange={(v) => updateSetting("accountRecoveryEmail", v)} type="email" placeholder="backup@example.com" isLast />
              </Section>

              <Section title="Sessions & Alerts">
                <ActionRow icon={FiMonitor} title="Device Management" description="Manage devices authorized on your account" buttonText="Manage Devices" onClick={() => setActiveModal('sessions')} />
                <ActionRow icon={FiCommand} title="Active Sessions" description="Log out of active sessions" buttonText="View Sessions" onClick={() => setActiveModal('sessions')} />
                <ToggleRow icon={FiBell} title="Login Alerts" description="Get notified of new logins" active={settings.loginAlerts} onChange={() => updateSetting("loginAlerts", !settings.loginAlerts)} isLast />
              </Section>

              <Section title="Privacy Preferences">
                <ToggleRow icon={FiShield} title="Private Projects" description="Make new projects private by default" active={settings.privateProjects} onChange={() => updateSetting("privateProjects", !settings.privateProjects)} />
                <ToggleRow icon={FiUser} title="Public Profile Toggle" description="Make your profile visible to others" active={settings.publicProfile} onChange={() => updateSetting("publicProfile", !settings.publicProfile)} />
                <ToggleRow icon={FiDatabase} title="Allow Analytics" description="Share anonymous usage data" active={settings.allowAnalytics} onChange={() => updateSetting("allowAnalytics", !settings.allowAnalytics)} />
                <SelectRow icon={FiShield} title="Cookie Preferences" description="Manage tracking cookies" value={settings.cookiePreferences} onChange={(v) => updateSetting("cookiePreferences", v)} options={["Strict", "Balanced", "All"]} isLast />
              </Section>

              <Section title="Data Control">
                <ActionRow icon={FiDownload} title="Download Personal Data" description="Request an archive of your data" buttonText="Download" onClick={handleExportData} />
                <ActionRow icon={FiAlertCircle} title="Delete Stored Data" description="Erase all telemetry and cached data" buttonText="Clear Data" onClick={() => openConfirmModal("Clear Stored Data", "Are you sure you want to permanently erase all telemetry, history, and cached data? This cannot be undone.", "clearData", true, "alert")} danger isLast />
              </Section>
            </div>
          )}

          {/* INTEGRATIONS TAB */}
          {activeTab === "Integrations" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <Section title="Version Control">
                <ActionRow 
                  icon={FiGithub} title="GitHub" description="Import and export repositories" 
                  buttonText={settings.githubConnected ? "Disconnect" : "Connect"} 
                  onClick={() => handleIntegrationToggle("githubConnected")} 
                  danger={settings.githubConnected} 
                />
                <ActionRow 
                  icon={FiGitlab} title="GitLab" description="Import and export repositories" 
                  buttonText={settings.gitlabConnected ? "Disconnect" : "Connect"} 
                  onClick={() => handleIntegrationToggle("gitlabConnected")} 
                  danger={settings.gitlabConnected} 
                />
                <ActionRow 
                  icon={FiCode} title="Bitbucket" description="Import and export repositories" 
                  buttonText={settings.bitbucketConnected ? "Disconnect" : "Connect"} 
                  onClick={() => handleIntegrationToggle("bitbucketConnected")} 
                  danger={settings.bitbucketConnected} 
                  isLast 
                />
              </Section>

              <Section title="Cloud Storage">
                <ActionRow 
                  icon={BsGoogle} title="Google Drive" description="Sync files with Google Drive" 
                  buttonText={settings.googleDriveConnected ? "Disconnect" : "Connect"} 
                  onClick={() => handleIntegrationToggle("googleDriveConnected")} 
                  danger={settings.googleDriveConnected} 
                />
                <ActionRow 
                  icon={BsWindows} title="OneDrive" description="Sync files with Microsoft OneDrive" 
                  buttonText={settings.oneDriveConnected ? "Disconnect" : "Connect"} 
                  onClick={() => handleIntegrationToggle("oneDriveConnected")} 
                  danger={settings.oneDriveConnected} 
                />
                <ActionRow 
                  icon={FiUploadCloud} title="Dropbox" description="Sync files with Dropbox" 
                  buttonText={settings.dropboxConnected ? "Disconnect" : "Connect"} 
                  onClick={() => handleIntegrationToggle("dropboxConnected")} 
                  danger={settings.dropboxConnected} 
                  isLast 
                />
              </Section>

              <Section title="Communication">
                <InputRow icon={BsDiscord} title="Discord Webhook" description="Send notifications to a Discord channel" value={settings.discordWebhook} onChange={(v) => updateSetting("discordWebhook", v)} placeholder="https://discord.com/api/webhooks/..." />
                <InputRow icon={BsSlack} title="Slack Webhook" description="Send notifications to a Slack channel" value={settings.slackWebhook} onChange={(v) => updateSetting("slackWebhook", v)} placeholder="https://hooks.slack.com/services/..." isLast />
              </Section>

              <Section title="Sync & Environment">
                <ActionRow icon={FiRefreshCw} title="VS Code Sync" description="Sync settings with VS Code" buttonText="Sync Now" onClick={() => setActiveModal('vscodesync')} isLast />
              </Section>

              <Section title="AI & API Keys">
                <InputRow icon={BsStars} title="OpenAI API Key" description="For GPT models" type="password" value={settings.openAiApiKey} onChange={(v) => updateSetting("openAiApiKey", v)} placeholder="sk-..." />
                <InputRow icon={BsStars} title="Gemini API Key" description="For Google Gemini models" type="password" value={settings.geminiApiKey} onChange={(v) => updateSetting("geminiApiKey", v)} placeholder="AIza..." />
                <InputRow icon={BsStars} title="Claude API Key" description="For Anthropic Claude models" type="password" value={settings.claudeApiKey} onChange={(v) => updateSetting("claudeApiKey", v)} placeholder="sk-ant-..." />
                <InputRow icon={BsStars} title="Hugging Face Token" description="For HF Inference endpoints" type="password" value={settings.huggingFaceToken} onChange={(v) => updateSetting("huggingFaceToken", v)} placeholder="hf_..." isLast />
              </Section>
            </div>
          )}

          {/* NOTIFICATIONS TAB */}
          {activeTab === "Notifications" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <Section title="Delivery Methods">
                <ToggleRow icon={FiMail} title="Email Notifications" description="Receive updates via email" active={settings.emailNotifications} onChange={() => updateSetting("emailNotifications", !settings.emailNotifications)} />
                <ToggleRow icon={FiBell} title="Push Notifications" description="Browser push notifications" active={settings.pushNotifications} onChange={() => updateSetting("pushNotifications", !settings.pushNotifications)} />
                <ToggleRow icon={FiMonitor} title="Desktop Notifications" description="System desktop notifications" active={settings.desktopNotifications} onChange={() => updateSetting("desktopNotifications", !settings.desktopNotifications)} isLast />
              </Section>

              <Section title="Alert Types">
                <ToggleRow icon={BsStars} title="AI Completion Alerts" description="Notify when long AI tasks finish" active={settings.aiCompletionAlerts} onChange={() => updateSetting("aiCompletionAlerts", !settings.aiCompletionAlerts)} />
                <ToggleRow icon={FiUser} title="Shared Project Alerts" description="Notify when invited to a project" active={settings.sharedProjectAlerts} onChange={() => updateSetting("sharedProjectAlerts", !settings.sharedProjectAlerts)} />
                <ToggleRow icon={FiShield} title="Login Alerts" description="Notify on new logins" active={settings.loginAlerts} onChange={() => updateSetting("loginAlerts", !settings.loginAlerts)} />
                <ToggleRow icon={FiRefreshCw} title="System Updates" description="Notify about platform updates" active={settings.systemUpdates} onChange={() => updateSetting("systemUpdates", !settings.systemUpdates)} />
                <ToggleRow icon={FiMail} title="Weekly Summary" description="Receive weekly coding stats" active={settings.weeklySummary} onChange={() => updateSetting("weeklySummary", !settings.weeklySummary)} isLast />
              </Section>

              <Section title="Preferences">
                <ToggleRow icon={FiBell} title="Sound Effects" description="Play sounds for notifications" active={settings.soundEffects} onChange={() => updateSetting("soundEffects", !settings.soundEffects)} />
                <ActionRow icon={BiHistory} title="Notification History" description="View past notifications" buttonText="View Log" onClick={() => setActiveModal('history')} isLast />
              </Section>
            </div>
          )}

          {/* DATA & STORAGE TAB */}
          {activeTab === "Data & Storage" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <Section title="Storage Overview">
                <div className="p-4 border-b border-gray-800">
                  <div className="flex items-center space-x-4 mb-2">
                    <FiHardDrive className="text-xl text-indigo-400" />
                    <div className="font-medium">Storage Used</div>
                  </div>
                  <div className="text-xs text-gray-400 mb-3 ml-9">45MB / 1GB (4.5%)</div>
                  <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden ml-9 max-w-[90%]">
                    <div className="h-full bg-indigo-500 w-[4.5%]"></div>
                  </div>
                </div>
                <ActionRow icon={FiAlertCircle} title="Clear Cache" description="Free up local storage space" buttonText="Clear Cache" onClick={() => openConfirmModal("Clear Cache", "This will remove temporary files and might slow down your next load.", "clearCache", true, "alert")} />
                <ActionRow icon={FiDatabase} title="Manage Local Data" description="View data stored in your browser" buttonText="Manage" onClick={() => {}} isLast />
              </Section>

              <Section title="Backup Settings">
                <ToggleRow icon={FiRefreshCw} title="Automatic Backup" description="Backup projects to cloud" active={settings.automaticBackup} onChange={() => updateSetting("automaticBackup", !settings.automaticBackup)} />
                <SelectRow icon={FiRefreshCw} title="Backup Frequency" description="How often to backup" value={settings.backupFrequency} onChange={(v) => updateSetting("backupFrequency", v)} options={["Hourly", "Daily", "Weekly", "Manual"]} isLast />
              </Section>
            </div>
          )}

          {/* ADVANCED TAB */}
          {activeTab === "Advanced" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <Section title="System Settings">
                <ToggleRow icon={FiSettings} title="Developer Mode" description="Enable extra developer tools" active={settings.developerMode} onChange={() => updateSetting("developerMode", !settings.developerMode)} />
                <ToggleRow icon={FiSettings} title="Experimental Features" description="Try out beta features" active={settings.experimentalFeatures} onChange={() => updateSetting("experimentalFeatures", !settings.experimentalFeatures)} />
                <ToggleRow icon={FiCpu} title="Hardware Acceleration" description="Use GPU for better performance" active={settings.hardwareAcceleration} onChange={() => updateSetting("hardwareAcceleration", !settings.hardwareAcceleration)} />
                <ToggleRow icon={FiCpu} title="GPU Rendering" description="Offload rendering to GPU" active={settings.gpuRendering} onChange={() => updateSetting("gpuRendering", !settings.gpuRendering)} />
                <SelectRow icon={FiCpu} title="Memory Limit" description="Maximum memory for editor" value={settings.memoryLimit} onChange={(v) => updateSetting("memoryLimit", v)} options={["2GB", "4GB", "8GB", "Unlimited"]} />
                <SelectRow icon={FiTerminal} title="Execution Timeout" description="Max time for running code" value={settings.executionTimeout} onChange={(v) => updateSetting("executionTimeout", v)} options={["10s", "30s", "60s", "5m"]} />
                <SelectRow icon={FiTerminal} title="Default Shell" description="Terminal shell to use" value={settings.defaultShell} onChange={(v) => updateSetting("defaultShell", v)} options={["bash", "zsh", "powershell", "cmd"]} isLast />
              </Section>

              <Section title="Network & API">
                <InputRow icon={FiGlobe} title="Proxy Configuration" description="HTTP proxy URL" value={settings.proxyConfiguration} onChange={(v) => updateSetting("proxyConfiguration", v)} placeholder="http://proxy..." />
                <SelectRow icon={FiLink} title="API Endpoint" description="Backend API location" value={settings.apiEndpoint} onChange={(v) => updateSetting("apiEndpoint", v)} options={["Default", "US East", "EU West", "Asia Pacific"]} isLast />
              </Section>

              <Section title="Diagnostics">
                <ToggleRow icon={FiAlertCircle} title="Debug Mode" description="Enable verbose logging" active={settings.debugMode} onChange={() => updateSetting("debugMode", !settings.debugMode)} />
                <ToggleRow icon={FiFileText} title="Error Logging" description="Send error reports automatically" active={settings.errorLogging} onChange={() => updateSetting("errorLogging", !settings.errorLogging)} isLast />
              </Section>
            </div>
          )}

        </div>
      </div>

      {/* MODALS */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#0a0f1c] border border-gray-800 rounded-2xl shadow-2xl w-[90%] max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-4 border-b border-gray-800 bg-[#0d1326]">
              <h3 className="font-semibold text-white">
                {activeModal === 'password' && "Change Password"}
                {activeModal === 'delete' && "Delete Account"}
                {activeModal === 'sessions' && "Active Sessions"}
                {activeModal === 'history' && "Activity History"}
                {activeModal === 'apikeys' && "API Keys"}
                {activeModal === 'integrationAuth' && `Connect ${pendingIntegration?.replace('Connected', '')}`}
                {activeModal === 'resetAll' && "Reset All Settings"}
                {activeModal === 'genericConfirm' && genericModalData?.title}
              </h3>
              <button onClick={() => setActiveModal(null)} className="text-gray-400 hover:text-white transition-colors">
                <FiX className="text-xl" />
              </button>
            </div>

            {/* Generic Confirmation Modal */}
            {activeModal === 'genericConfirm' && (
              <div className="p-6">
                <div className="flex items-start space-x-4 mb-6">
                  <div className={`p-3 rounded-full flex-shrink-0 ${genericModalData.isDanger ? 'bg-red-500/10 text-red-500' : 'bg-indigo-500/10 text-indigo-500'}`}>
                    <FiAlertCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-300">{genericModalData.desc}</p>
                  </div>
                </div>
                <div className="flex justify-end space-x-3">
                  <button onClick={() => setActiveModal(null)} className="px-4 py-2 rounded-lg text-sm bg-gray-800 hover:bg-gray-700 text-white transition-colors">Cancel</button>
                  <button onClick={confirmAction} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${genericModalData.isDanger ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-indigo-600 hover:bg-indigo-700 text-white'}`}>
                    {genericModalData.actionName || "Confirm"}
                  </button>
                </div>
              </div>
            )}

            {/* Reset All Modal */}
            {activeModal === 'resetAll' && (
              <form onSubmit={(e) => submitModal(e, 'resetAll')} className="p-6">
                <p className="text-sm text-gray-300 mb-6">Are you sure you want to reset all settings to their factory defaults? This action cannot be undone.</p>
                <div className="flex justify-end space-x-3">
                  <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 rounded-lg text-sm bg-gray-800 hover:bg-gray-700 text-white transition-colors">Cancel</button>
                  <button type="submit" className="px-4 py-2 rounded-lg text-sm font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors">Reset All Settings</button>
                </div>
              </form>
            )}

            {/* Integration Auth Modal */}
            {activeModal === 'integrationAuth' && (
              <form onSubmit={(e) => submitModal(e, 'integrationAuth')} className="p-6">
                <p className="text-sm text-gray-400 mb-6">You will be redirected to the provider to authorize access to your account.</p>
                <div className="flex justify-end space-x-3">
                  <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 rounded-lg text-sm bg-[#151b2d] hover:bg-gray-800 text-white transition-colors">Cancel</button>
                  <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center space-x-2">
                    <span>Continue</span>
                    <FiLink />
                  </button>
                </div>
              </form>
            )}

            {/* Password Modal */}
            {activeModal === 'password' && (
              <form onSubmit={(e) => submitModal(e, 'password')} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Current Password</label>
                  <input required type="password" placeholder="••••••••" className="w-full bg-[#151b2d] border border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">New Password</label>
                  <input required type="password" placeholder="••••••••" className="w-full bg-[#151b2d] border border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Confirm New Password</label>
                  <input required type="password" placeholder="••••••••" className="w-full bg-[#151b2d] border border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-500" />
                </div>
                <div className="pt-2 flex justify-end">
                  <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg text-sm font-semibold transition-colors">
                    Update Password
                  </button>
                </div>
              </form>
            )}

            {/* Delete Account Modal */}
            {activeModal === 'delete' && (
              <form onSubmit={(e) => submitModal(e, 'delete')} className="p-6 space-y-4">
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-lg mb-4 text-sm">
                  <p className="font-bold mb-1">Warning: This action is irreversible.</p>
                  <p>All your projects, settings, and associated data will be permanently deleted.</p>
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Type "DELETE" to confirm</label>
                  <input required type="text" pattern="DELETE" placeholder="DELETE" className="w-full bg-[#151b2d] border border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-red-500" />
                </div>
                <div className="pt-2 flex justify-end space-x-3">
                  <button type="button" onClick={() => setActiveModal(null)} className="px-6 py-2 rounded-lg text-sm font-semibold bg-[#151b2d] hover:bg-gray-800 text-gray-300 transition-colors border border-gray-700">Cancel</button>
                  <button type="submit" className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg text-sm font-semibold transition-colors">
                    Delete Account
                  </button>
                </div>
              </form>
            )}

            {/* Sessions Modal */}
            {activeModal === 'sessions' && (
              <div className="p-0 max-h-[400px] overflow-y-auto custom-scrollbar">
                <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-[#151b2d]/50">
                  <div className="flex items-center space-x-3">
                    <FiMonitor className="text-indigo-400 text-xl" />
                    <div>
                      <div className="font-semibold text-sm">Windows 11 • Edge Browser</div>
                      <div className="text-xs text-gray-500">Current Session • Bengaluru, India</div>
                    </div>
                  </div>
                  <span className="text-xs text-green-400 bg-green-400/10 px-2 py-1 rounded border border-green-400/20">Active Now</span>
                </div>
                <div className="p-4 border-b border-gray-800 flex justify-between items-center">
                  <div className="flex items-center space-x-3">
                    <FiMonitor className="text-gray-400 text-xl" />
                    <div>
                      <div className="font-semibold text-sm text-gray-300">MacOS • Chrome</div>
                      <div className="text-xs text-gray-500">Last active 2 days ago • Mumbai, India</div>
                    </div>
                  </div>
                  <button className="text-xs text-red-400 hover:text-red-300 transition-colors">Revoke</button>
                </div>
              </div>
            )}

            {/* History Modal */}
            {activeModal === 'history' && (
              <div className="p-0 max-h-[400px] overflow-y-auto custom-scrollbar">
                {[1,2,3,4,5].map((i) => (
                  <div key={i} className="p-4 border-b border-gray-800 flex justify-between items-center">
                    <div>
                      <div className="font-semibold text-sm text-gray-200">Successful Login</div>
                      <div className="text-xs text-gray-500">IP: 192.168.1.{100 + i} • Windows 11</div>
                    </div>
                    <div className="text-xs text-gray-400">Oct {15 - i}, 2026</div>
                  </div>
                ))}
              </div>
            )}

            {/* API Keys Modal */}
            {activeModal === 'apikeys' && (
              <div className="p-4 space-y-4">
                <div className="bg-[#151b2d] border border-gray-700 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-semibold text-sm text-gray-200">Production API Key</span>
                    <button className="text-xs text-red-400 hover:text-red-300 transition-colors">Revoke</button>
                  </div>
                  <div className="text-xs text-gray-500 mb-2">Created: Oct 1, 2026 • Last used: Today</div>
                  <div className="flex items-center space-x-2">
                    <input readOnly value="sk_live_1234567890abcdef1234567890abcdef" className="flex-1 bg-[#0a0f1c] border border-gray-800 rounded px-2 py-1 text-xs font-mono text-gray-400 outline-none" />
                    <button className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs transition-colors">Copy</button>
                  </div>
                </div>
                <button className="w-full py-2 border border-dashed border-gray-600 hover:border-indigo-500 rounded-lg text-sm text-gray-400 hover:text-indigo-400 transition-colors flex items-center justify-center space-x-2">
                  <span>+</span>
                  <span>Generate New Key</span>
                </button>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
};

export default Settings;
