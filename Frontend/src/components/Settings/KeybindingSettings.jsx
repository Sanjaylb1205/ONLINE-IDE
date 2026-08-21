import React from 'react';
import { Section, ToggleRow, SelectRow, InputRow, ActionRow } from './SharedComponents';

const KeybindingSettings = ({ settings, onChange, isDarkMode }) => (
  <div className="space-y-6">
    <Section title='Keyboard Shortcuts' description="Customize how you interact with the editor." isDarkMode={isDarkMode}>
      <SelectRow 
        title="Keymap Mode" 
        description="Emulate popular editors."
        value={settings.keymapMode || "Standard"}
        options={["Standard", "Vim", "Emacs", "Sublime", "VS Code"]}
        onChange={(v) => onChange('keymapMode', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Custom Keybindings" 
        description="Enable user-defined keyboard shortcuts."
        active={settings.enableCustomKeybindings}
        onChange={(v) => onChange('enableCustomKeybindings', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>
  </div>
);

export default KeybindingSettings;
