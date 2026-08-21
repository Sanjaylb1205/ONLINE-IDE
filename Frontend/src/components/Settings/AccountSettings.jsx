import React, { useContext } from 'react';
import { Section, ToggleRow, SelectRow, InputRow, ActionRow } from './SharedComponents';
import { SettingsContext } from '../../context/SettingsContext';

const AccountSettings = ({ settings, onChange, isDarkMode }) => {
  const { deleteAccount } = useContext(SettingsContext);

  return (
    <div className="space-y-6">
      <Section title="Profile Information" isDarkMode={isDarkMode}>
        <InputRow 
          title="Display Name" 
          description="Your public-facing name on the platform."
          value={settings?.displayName || ''}
          onChange={(val) => onChange('displayName', val)}
          placeholder="e.g. John Doe"
          isDarkMode={isDarkMode}
        />
        <InputRow 
          title="Bio" 
          description="A short description about yourself."
          value={settings?.bio || ''}
          onChange={(val) => onChange('bio', val)}
          placeholder="I love coding..."
          isDarkMode={isDarkMode}
        />
      </Section>

      <Section title="Account Security" isDarkMode={isDarkMode}>
        <ToggleRow 
          title="Two-Factor Authentication (2FA)" 
          description="Require a code from an authenticator app when logging in."
          checked={settings?.twoFactorEnabled} 
          onChange={(val) => onChange('twoFactorEnabled', val)}
          isDarkMode={isDarkMode}
        />
      </Section>

      <Section title="Danger Zone" isDarkMode={isDarkMode}>
        <ActionRow 
          title="Delete Account" 
          description="Permanently delete your account and all associated data. This action cannot be undone."
          buttonText="Delete Account"
          danger
          onClick={async () => {
            if(window.confirm("Are you entirely sure you want to delete your account? All data will be lost.")) {
               await deleteAccount();
            }
          }}
          isDarkMode={isDarkMode}
        />
      </Section>
    </div>
  );
};

export default AccountSettings;
