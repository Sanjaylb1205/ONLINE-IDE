import React from 'react';
import { Section, ToggleRow, SelectRow, InputRow, ActionRow } from './SharedComponents';

const UsageSettings = ({ settings, onChange, isDarkMode }) => (
  <div className="space-y-6">
    <Section title='Usage & Limits' description="Monitor your resource consumption." isDarkMode={isDarkMode}>
      <ToggleRow 
        title="Show Usage Stats" 
        description="Display your current monthly limits and usage on the dashboard."
        active={settings.showUsageStats}
        onChange={(v) => onChange('showUsageStats', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Overage Alerts" 
        description="Send an email when you are approaching your execution limits."
        active={settings.overageAlerts}
        onChange={(v) => onChange('overageAlerts', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>
    <Section title='Current Plan' isDarkMode={isDarkMode}>
        <div className="p-4">
            <h3 className="text-lg font-medium text-blue-500">Free Tier</h3>
            <p className="text-sm text-gray-500 mt-1">You are currently on the Free tier. Upgrade for longer execution timeouts and more AI requests.</p>
            <button className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors">
                Upgrade Plan
            </button>
        </div>
    </Section>
  </div>
);

export default UsageSettings;
