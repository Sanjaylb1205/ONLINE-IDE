import React from 'react';
import { Section, ToggleRow, SelectRow, InputRow, ActionRow } from './SharedComponents';

const ProjectSettings = ({ settings, onChange, isDarkMode }) => (
  <div className="space-y-6">
    <Section title='Files & Projects' description="How your codebase is managed." isDarkMode={isDarkMode}>
      <SelectRow 
        title="Default Project Visibility" 
        description="Are new projects public or private by default?"
        value={settings.defaultProjectVisibility || "Private"}
        options={["Public", "Private"]}
        onChange={(v) => onChange('defaultProjectVisibility', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Show Hidden Files" 
        description="Display files like .env or .gitignore in the file tree."
        active={settings.showHiddenFiles}
        onChange={(v) => onChange('showHiddenFiles', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Auto-Save Projects" 
        description="Automatically save project metadata changes."
        active={settings.autoSaveProjects}
        onChange={(v) => onChange('autoSaveProjects', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="File Versioning" 
        description="Keep a history of file changes so you can restore older versions."
        active={settings.fileVersioning}
        onChange={(v) => onChange('fileVersioning', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>
  </div>
);

export default ProjectSettings;
