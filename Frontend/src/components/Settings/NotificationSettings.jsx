import React from 'react';
import { Section, ToggleRow, SelectRow, InputRow, ActionRow } from './SharedComponents';

const NotificationSettings = ({ settings, onChange, isDarkMode }) => (
  <div className="space-y-6">
    <Section title='Notifications' description="How we communicate with you." isDarkMode={isDarkMode}>
      <ToggleRow 
        title="Email Notifications" 
        description="Receive updates and alerts via email."
        active={settings.emailNotifications}
        onChange={(v) => onChange('emailNotifications', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="In-App Push Notifications" 
        description="Show browser push notifications when the app is open."
        active={settings.pushNotifications}
        onChange={(v) => onChange('pushNotifications', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Marketing Emails" 
        description="Receive promotional content and newsletters."
        active={settings.marketingEmails}
        onChange={(v) => onChange('marketingEmails', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="System Alerts" 
        description="Critical system status and maintenance updates."
        active={settings.systemAlerts}
        onChange={(v) => onChange('systemAlerts', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>
  </div>
);

export default NotificationSettings;
