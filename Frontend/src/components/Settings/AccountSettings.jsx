import React, { useContext, useState } from 'react';
import { Section, ToggleRow, InputRow, ActionRow } from './SharedComponents';
import { SettingsContext } from '../../context/SettingsContext';
import { LOCAL_STORAGE_USERNAME_KEY } from '../../utils/constants';
import { FiUser, FiMail, FiCheck, FiShield, FiSave, FiCalendar } from 'react-icons/fi';

const AccountSettings = ({ settings, onChange, onSave, isDarkMode }) => {
  const { deleteAccount } = useContext(SettingsContext);
  const storedUsername = localStorage.getItem(LOCAL_STORAGE_USERNAME_KEY) || 'Developer';
  
  const currentUsername = (settings?.username && settings.username !== 'Guest') 
    ? settings.username 
    : storedUsername;
    
  const currentDisplayName = settings?.displayName || currentUsername;
  const userEmail = settings?.email || 'sanjaylb125@gmail.com';
  const memberSince = settings?.createdAt 
    ? new Date(settings.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
    : 'Oct 2026';

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState(false);

  const handleQuickSaveProfile = async () => {
    setSavingProfile(true);
    try {
      if (onSave) {
        await onSave();
      }
      setProfileSavedMsg(true);
      setTimeout(() => setProfileSavedMsg(false), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Profile Card Header */}
      <div className={`p-6 rounded-2xl border flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-5 transition-all ${isDarkMode ? 'bg-[#0d1326] border-gray-800' : 'bg-white border-gray-200'}`}>
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg flex-shrink-0">
          {currentDisplayName.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-3">
            <h3 className="text-xl font-bold">{currentDisplayName}</h3>
            <span className="inline-block mt-1 sm:mt-0 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20 w-fit self-center sm:self-auto">
              Pro Developer
            </span>
          </div>
          <div className="flex items-center justify-center sm:justify-start space-x-3 mt-1.5 text-xs text-gray-400">
            <span>@{currentUsername.toLowerCase().replace(/\s+/g, '')}</span>
            <span>•</span>
            <span className="flex items-center text-emerald-500">
              <FiCheck className="mr-1 text-xs" /> {userEmail}
            </span>
            <span>•</span>
            <span className="flex items-center">
              <FiCalendar className="mr-1 text-xs" /> Joined {memberSince}
            </span>
          </div>
          <p className="text-xs text-gray-400 mt-2.5 max-w-xl leading-relaxed">
            {settings?.bio || "Full-stack developer building modern web and cloud applications with Online IDE."}
          </p>
        </div>
      </div>

      <Section 
        title="Profile Information" 
        description="Manage your public profile and biographical info." 
        isDarkMode={isDarkMode}
      >
        <InputRow 
          title="Display Name" 
          description="Your public-facing name on the platform."
          value={settings?.displayName || currentDisplayName}
          onChange={(val) => onChange('displayName', val)}
          placeholder="e.g. Sanjay"
          isDarkMode={isDarkMode}
        />
        <InputRow 
          title="Username / Handle" 
          description="Unique username used for mentions and profile links."
          value={settings?.username && settings.username !== 'Guest' ? settings.username : currentUsername}
          onChange={(val) => onChange('username', val)}
          placeholder="e.g. sanjay"
          isDarkMode={isDarkMode}
        />
        <InputRow 
          title="Bio" 
          description="A short description about yourself or what you build."
          value={settings?.bio || ''}
          onChange={(val) => onChange('bio', val)}
          placeholder="Full-stack developer building with React & Python..."
          isDarkMode={isDarkMode}
        />

        <div className="p-4 flex items-center justify-between bg-gray-50/50 dark:bg-gray-800/20 border-t border-gray-200 dark:border-gray-800">
          <span className="text-xs text-gray-400">
            {profileSavedMsg ? (
              <span className="text-emerald-500 font-semibold flex items-center">
                <FiCheck className="mr-1" /> Profile updated successfully!
              </span>
            ) : (
              "Changes will update across all public snippets and projects."
            )}
          </span>
          <button
            type="button"
            onClick={handleQuickSaveProfile}
            disabled={savingProfile}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center space-x-1.5 transition-colors cursor-pointer shadow-sm disabled:opacity-60"
          >
            <FiSave />
            <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </div>
      </Section>

      <Section 
        title="Account Security & Access" 
        description="Control multi-factor authentication and access credentials." 
        isDarkMode={isDarkMode}
      >
        <ToggleRow 
          title="Two-Factor Authentication (2FA)" 
          description="Require an email verification code when signing into your account."
          active={settings?.twoFactorEnabled ?? settings?.twoFactorAuth ?? false} 
          onChange={(val) => {
            onChange('twoFactorEnabled', val);
            onChange('twoFactorAuth', val);
          }}
          isLast
          isDarkMode={isDarkMode}
        />
      </Section>

      <Section title="Danger Zone" description="Irreversible actions for your account." isDarkMode={isDarkMode}>
        <ActionRow 
          title="Delete Account" 
          description="Permanently delete your account, projects, snippets, and all associated data. This action cannot be undone."
          buttonText="Delete Account"
          danger
          onClick={async () => {
            if (window.confirm("Are you entirely sure you want to delete your account? All projects and settings will be permanently erased.")) {
               await deleteAccount();
            }
          }}
          isLast
          isDarkMode={isDarkMode}
        />
      </Section>
    </div>
  );
};

export default AccountSettings;
