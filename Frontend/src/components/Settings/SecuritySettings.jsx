import React from 'react';
import { Section, ToggleRow, SelectRow, InputRow, ActionRow } from './SharedComponents';

const SecuritySettings = ({ settings, onChange, isDarkMode }) => (
  <div className="space-y-6">
    <Section title='Security & Privacy' description="Protect your account and code." isDarkMode={isDarkMode}>
      <ToggleRow 
        title="Two-Factor Authentication (2FA)" 
        description="Require a secondary code when logging in."
        active={settings.twoFactorAuth}
        onChange={(v) => onChange('twoFactorAuth', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Session Timeout" 
        description="Automatically log out after inactivity."
        value={settings.sessionTimeout || "24h"}
        options={["1h", "4h", "24h", "7d", "Never"]}
        onChange={(v) => onChange('sessionTimeout', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Show Email on Profile" 
        description="Display your email address on your public profile."
        active={settings.showEmailOnProfile}
        onChange={(v) => onChange('showEmailOnProfile', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Telemetry & Analytics" 
        description="Allow anonymous usage data collection to improve the IDE."
        active={settings.allowTelemetry}
        onChange={(v) => onChange('allowTelemetry', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>
  </div>
);

export default SecuritySettings;
