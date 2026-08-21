import React from 'react';
import { Section, ToggleRow, SelectRow, InputRow, ActionRow } from './SharedComponents';

const AppearanceSettings = ({ settings, onChange, isDarkMode }) => (
  <div className="space-y-6">
    <Section title='Appearance' description="Global look and feel." isDarkMode={isDarkMode}>
      <SelectRow 
        title="App Theme" 
        description="The primary color scheme for the entire application UI."
        value={settings.appTheme || "System"}
        options={["System", "Dark", "Light"]}
        onChange={(v) => onChange('appTheme', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Accent Color" 
        description="The primary highlight color for buttons and active states."
        value={settings.accentColor || "Blue"}
        options={["Blue", "Purple", "Green", "Red", "Orange"]}
        onChange={(v) => onChange('accentColor', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Compact Mode" 
        description="Reduce padding and margins to fit more content on screen."
        active={settings.compactMode}
        onChange={(v) => onChange('compactMode', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Animations" 
        description="Enable smooth transitions and micro-interactions."
        active={settings.animationsEnabled}
        onChange={(v) => onChange('animationsEnabled', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>
  </div>
);

export default AppearanceSettings;
