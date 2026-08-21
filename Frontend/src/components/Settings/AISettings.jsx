import React, { useContext } from 'react';
import { Section, ToggleRow, SelectRow, InputRow, ActionRow } from './SharedComponents';
import { SettingsContext } from '../../context/SettingsContext';

const AISettings = ({ settings, onChange, isDarkMode }) => {
  const { clearAIHistory } = useContext(SettingsContext);

  return (
    <div className="space-y-6">
      <Section title="AI Assistant Capabilities" isDarkMode={isDarkMode}>
        <ToggleRow 
          title="Enable AI Assistant" 
          description="Turn on/off the AI assistant globally across the IDE."
          checked={settings?.aiEnabled} 
          onChange={(val) => onChange('aiEnabled', val)}
          isDarkMode={isDarkMode}
        />
        <div className="ml-8 border-l-2 border-gray-200 dark:border-gray-700 pl-4 space-y-4 mt-4">
          <ToggleRow 
            title="Code Generation" 
            description="Allow AI to generate complete code snippets and files."
            checked={settings?.aiCodeGeneration} 
            onChange={(val) => onChange('aiCodeGeneration', val)}
            isDarkMode={isDarkMode}
            disabled={!settings?.aiEnabled}
          />
          <ToggleRow 
            title="Refactoring Suggestions" 
            description="AI will provide inline suggestions for refactoring code."
            checked={settings?.aiRefactorCode} 
            onChange={(val) => onChange('aiRefactorCode', val)}
            isDarkMode={isDarkMode}
            disabled={!settings?.aiEnabled}
          />
          <ToggleRow 
            title="Code Explanation" 
            description="AI can explain complex blocks of code."
            checked={settings?.aiExplainCode} 
            onChange={(val) => onChange('aiExplainCode', val)}
            isDarkMode={isDarkMode}
            disabled={!settings?.aiEnabled}
          />
          <ToggleRow 
            title="Fix Errors & Bugs" 
            description="AI will try to identify and fix runtime/syntax errors."
            checked={settings?.aiFixErrors} 
            onChange={(val) => onChange('aiFixErrors', val)}
            isDarkMode={isDarkMode}
            disabled={!settings?.aiEnabled}
          />
          <ToggleRow 
            title="Optimize Code" 
            description="AI will suggest performance and structural optimizations."
            checked={settings?.aiOptimizeCode} 
            onChange={(val) => onChange('aiOptimizeCode', val)}
            isDarkMode={isDarkMode}
            disabled={!settings?.aiEnabled}
          />
        </div>
      </Section>

      <Section title="Data & Privacy" isDarkMode={isDarkMode}>
        <ActionRow 
          title="Clear AI History" 
          description="Permanently delete all your AI conversations and contextual history."
          icon={null}
          buttonText="Clear History"
          danger
          onClick={async () => {
            if(window.confirm("Are you sure you want to clear your AI history? This cannot be undone.")) {
               await clearAIHistory();
            }
          }}
          isDarkMode={isDarkMode}
        />
      </Section>
    </div>
  );
};

export default AISettings;
