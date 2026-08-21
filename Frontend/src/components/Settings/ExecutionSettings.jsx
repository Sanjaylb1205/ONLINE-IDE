import React from 'react';
import { Section, ToggleRow, SelectRow, InputRow, ActionRow } from './SharedComponents';

const ExecutionSettings = ({ settings, onChange, isDarkMode }) => (
  <div className="space-y-6">
    <Section title='Code Execution' description="Settings for running and compiling code." isDarkMode={isDarkMode}>
      <SelectRow 
        title="Execution Timeout" 
        description="Maximum allowed time for a script to run before being killed."
        value={settings.executionTimeout || "10s"}
        options={["5s", "10s", "30s", "60s"]}
        onChange={(v) => onChange('executionTimeout', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Maximum Output Size" 
        description="Limit the amount of stdout/stderr returned."
        value={settings.maxOutputSize || "1MB"}
        options={["500KB", "1MB", "5MB"]}
        onChange={(v) => onChange('maxOutputSize', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Clear Output Before Execution" 
        description="Clear the terminal window automatically before running new code."
        active={settings.clearOutputBeforeExecution}
        onChange={(v) => onChange('clearOutputBeforeExecution', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Auto-Run Code" 
        description="Automatically run the code when the file is saved."
        active={settings.autoRunCode}
        onChange={(v) => onChange('autoRunCode', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Show Execution Time" 
        description="Display how long the script took to run."
        active={settings.showExecutionTime}
        onChange={(v) => onChange('showExecutionTime', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Show Memory Usage" 
        description="Display the peak memory consumed by the script (if supported)."
        active={settings.showMemoryUsage}
        onChange={(v) => onChange('showMemoryUsage', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Input / STDIN Behavior" 
        description="How the execution environment handles programs waiting for user input."
        value={settings.stdinBehavior || "Prompt"}
        options={["Prompt", "Ignore", "Error"]}
        onChange={(v) => onChange('stdinBehavior', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>
  </div>
);

export default ExecutionSettings;
