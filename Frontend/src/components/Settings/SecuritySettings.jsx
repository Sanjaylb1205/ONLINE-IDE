import React from 'react';
import { Section, ToggleRow, SelectRow } from './SharedComponents';
import { FiShield, FiLock, FiEye, FiActivity } from 'react-icons/fi';

const SecuritySettings = ({ settings, onChange, isDarkMode }) => (
  <div className="space-y-6">
    <Section title="Account Security" description="Multi-factor authentication and session safeguards." isDarkMode={isDarkMode}>
      <ToggleRow 
        title="Two-Factor Authentication (2FA)" 
        description="Require a secondary authenticator verification code when logging in."
        active={settings.twoFactorAuth ?? settings.twoFactorEnabled}
        onChange={(v) => {
          onChange('twoFactorAuth', v);
          onChange('twoFactorEnabled', v);
        }}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Session Auto-Logout Timeout" 
        description="Automatically terminate inactive browser sessions for security."
        value={settings.sessionTimeout || "24h"}
        options={["15m", "1h", "4h", "24h", "7d", "Never"]}
        onChange={(v) => onChange('sessionTimeout', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>

    <Section title="Privacy & Data Sharing" description="Manage visibility of your profile and data collection preferences." isDarkMode={isDarkMode}>
      <ToggleRow 
        title="Show Email on Public Profile" 
        description="Make your email visible to other developers visiting your profile."
        active={settings.showEmailOnProfile}
        onChange={(v) => onChange('showEmailOnProfile', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Anonymous Telemetry & Crash Reports" 
        description="Send crash logs and performance metrics to help improve compiler stability."
        active={settings.allowTelemetry ?? true}
        onChange={(v) => onChange('allowTelemetry', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Security & Suspicious Login Alerts" 
        description="Receive immediate alerts if a login from a new device or IP is detected."
        active={settings.securityAlerts ?? true}
        onChange={(v) => onChange('securityAlerts', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>

    <Section title="Active Session" description="Current active session details." isDarkMode={isDarkMode}>
      <div className="p-4 flex items-center justify-between text-xs">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-green-500/10 text-green-500 flex items-center justify-center font-bold">
            ✓
          </div>
          <div>
            <div className="font-semibold text-sm">Current Browser (Windows / Chrome)</div>
            <div className="text-gray-400">Status: Active • IP: Localhost</div>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full text-emerald-500 bg-emerald-500/10 font-medium">This Device</span>
      </div>
    </Section>
  </div>
);

export default SecuritySettings;
