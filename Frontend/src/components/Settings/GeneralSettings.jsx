import React from 'react';
import { Section, ToggleRow, SelectRow, InputRow, ActionRow } from './SharedComponents';

const GeneralSettings = ({ settings, onChange, isDarkMode }) => (
  <div className="space-y-6">
    <Section title='General Settings' description="Core behavior of the IDE." isDarkMode={isDarkMode}>
      <SelectRow 
        title="Default Language" 
        description="The programming language selected by default when creating a new file."
        value={settings.defaultLanguage || "javascript"}
        options={["python", "javascript", "java", "c", "cpp", "csharp", "ruby", "go", "rust"]}
        onChange={(v) => onChange('defaultLanguage', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Auto Save" 
        description="Automatically save changes as you type."
        active={settings.autoSave}
        onChange={(v) => onChange('autoSave', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Auto Save Interval" 
        description="How often auto-save triggers."
        value={settings.autoSaveInterval || "30s"}
        options={["10s", "30s", "1m", "5m"]}
        onChange={(v) => onChange('autoSaveInterval', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Restore Last Opened" 
        description="Re-open your previously active files on startup."
        active={settings.restoreLastOpened}
        onChange={(v) => onChange('restoreLastOpened', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Confirm Before Closing" 
        description="Show a prompt before closing unsaved files."
        active={settings.confirmCloseUnsaved}
        onChange={(v) => onChange('confirmCloseUnsaved', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>
  </div>
);

export default GeneralSettings;
