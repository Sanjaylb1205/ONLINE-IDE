import React from 'react';
import { Section, ToggleRow } from './SharedComponents';

const NotificationSettings = ({ settings, onChange, isDarkMode }) => (
  <div className="space-y-6">
    <Section title="Delivery Channels" description="Choose how and where you want to receive alerts." isDarkMode={isDarkMode}>
      <ToggleRow 
        title="Email Notifications" 
        description="Receive summary digests, project updates, and account security notices via email."
        active={settings.emailNotifications ?? true}
        onChange={(v) => onChange('emailNotifications', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="In-App Desktop Notifications" 
        description="Show browser push notifications when long-running scripts complete."
        active={settings.pushNotifications ?? settings.desktopNotifications ?? true}
        onChange={(v) => {
          onChange('pushNotifications', v);
          onChange('desktopNotifications', v);
        }}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Sound Effects" 
        description="Play audio alerts upon successful execution or compiler errors."
        active={settings.soundEffects ?? false}
        onChange={(v) => onChange('soundEffects', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>

    <Section title="Notification Triggers" description="Select the specific events that trigger notifications." isDarkMode={isDarkMode}>
      <ToggleRow 
        title="System & Service Status Alerts" 
        description="Notices about scheduled maintenance, service interruptions, or server upgrades."
        active={settings.systemAlerts ?? true}
        onChange={(v) => onChange('systemAlerts', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Security & Auth Notices" 
        description="Urgent notifications regarding password changes and login attempts."
        active={settings.securityAlerts ?? true}
        onChange={(v) => onChange('securityAlerts', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Product News & Feature Releases" 
        description="Periodic updates about newly supported programming languages and IDE tools."
        active={settings.marketingEmails ?? false}
        onChange={(v) => onChange('marketingEmails', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>
  </div>
);

export default NotificationSettings;
