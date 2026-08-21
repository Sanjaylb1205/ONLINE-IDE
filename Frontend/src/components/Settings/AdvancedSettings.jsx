import React, { useContext } from 'react';
import { Section, ActionRow, ToggleRow } from './SharedComponents';
import { SettingsContext } from '../../context/SettingsContext';

const AdvancedSettings = ({ settings, onChange, isDarkMode }) => {
  const { resetAllSettings } = useContext(SettingsContext);

  return (
    <div className="space-y-6">
      <Section title="Experimental Features" isDarkMode={isDarkMode}>
        <ToggleRow 
          title="Enable Hardware Acceleration" 
          description="Use GPU acceleration for faster rendering."
          checked={settings?.hardwareAcceleration} 
          onChange={(val) => onChange('hardwareAcceleration', val)}
          isDarkMode={isDarkMode}
        />
        <ToggleRow 
          title="Developer Mode" 
          description="Show advanced debugging information in the console."
          checked={settings?.developerMode} 
          onChange={(val) => onChange('developerMode', val)}
          isDarkMode={isDarkMode}
        />
      </Section>

      <Section title="Reset Settings" isDarkMode={isDarkMode}>
        <ActionRow 
          title="Factory Reset" 
          description="Reset ALL your settings back to their original defaults. This cannot be undone."
          buttonText="Reset Settings"
          danger
          onClick={async () => {
            if(window.confirm("Are you sure you want to reset all settings to defaults?")) {
               await resetAllSettings();
            }
          }}
          isDarkMode={isDarkMode}
        />
      </Section>
    </div>
  );
};

export default AdvancedSettings;
