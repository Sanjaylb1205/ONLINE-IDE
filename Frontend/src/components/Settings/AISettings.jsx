import React, { useContext } from 'react';
import { Section, ToggleRow, SelectRow, ActionRow } from './SharedComponents';
import { SettingsContext } from '../../context/SettingsContext';
import { FiTrash2, FiCpu, FiSliders } from 'react-icons/fi';

const AISettings = ({ settings, onChange, isDarkMode }) => {
  const { clearAIHistory } = useContext(SettingsContext);

  return (
    <div className="space-y-6">
      <Section title="AI Assistant Core" description="Configure intelligent assistance and model configurations." isDarkMode={isDarkMode}>
        <ToggleRow 
          title="Enable AI Assistant" 
          description="Turn on/off AI assistance features globally across the editor and panels."
          active={settings?.aiEnabled ?? true} 
          onChange={(val) => onChange('aiEnabled', val)}
          isDarkMode={isDarkMode}
        />
        <SelectRow 
          title="AI Model" 
          description="The underlying LLM used for explanations, refactoring, and code generation."
          value={settings?.aiModelSelection || "Gemini 1.5 Flash"}
          options={["Gemini 1.5 Flash", "Gemini 1.5 Pro", "Claude 3.5 Sonnet", "GPT-4o Mini"]}
          onChange={(val) => onChange('aiModelSelection', val)}
          disabled={!settings?.aiEnabled}
          isDarkMode={isDarkMode}
        />
        <SelectRow 
          title="Response Length" 
          description="Control the verbosity and explanation detail of AI responses."
          value={settings?.aiResponseLength || "Medium"}
          options={["Concise", "Medium", "Comprehensive"]}
          onChange={(val) => onChange('aiResponseLength', val)}
          disabled={!settings?.aiEnabled}
          isLast
          isDarkMode={isDarkMode}
        />
      </Section>

      <Section title="Assistance Capabilities" description="Select which automated capabilities the AI can offer." isDarkMode={isDarkMode}>
        <ToggleRow 
          title="Code Generation & Completion" 
          description="Allow AI to generate complete code snippets and assist with writing boilerplate."
          active={settings?.aiCodeGeneration ?? true} 
          onChange={(val) => onChange('aiCodeGeneration', val)}
          disabled={!settings?.aiEnabled}
          isDarkMode={isDarkMode}
        />
        <ToggleRow 
          title="Refactoring Suggestions" 
          description="AI will provide inline suggestions for refactoring code and improving readability."
          active={settings?.aiRefactorCode ?? true} 
          onChange={(val) => onChange('aiRefactorCode', val)}
          disabled={!settings?.aiEnabled}
          isDarkMode={isDarkMode}
        />
        <ToggleRow 
          title="Code Explanation" 
          description="Allow AI to explain complex blocks of algorithms, functions, and logic."
          active={settings?.aiExplainCode ?? true} 
          onChange={(val) => onChange('aiExplainCode', val)}
          disabled={!settings?.aiEnabled}
          isDarkMode={isDarkMode}
        />
        <ToggleRow 
          title="Fix Syntax & Runtime Errors" 
          description="AI analyzes compiler and stderr output to suggest instant fixes."
          active={settings?.aiFixErrors ?? true} 
          onChange={(val) => onChange('aiFixErrors', val)}
          disabled={!settings?.aiEnabled}
          isDarkMode={isDarkMode}
        />
        <ToggleRow 
          title="Performance Optimization" 
          description="Suggest Big-O improvements, memory footprint reductions, and speedups."
          active={settings?.aiOptimizeCode ?? true} 
          onChange={(val) => onChange('aiOptimizeCode', val)}
          disabled={!settings?.aiEnabled}
          isLast
          isDarkMode={isDarkMode}
        />
      </Section>

      <Section title="AI Data & Privacy" description="Manage conversation history and context retention." isDarkMode={isDarkMode}>
        <ActionRow 
          title="Clear AI Conversation History" 
          description="Permanently delete stored chat messages, prompts, and code context sent to the AI."
          buttonText="Clear History"
          icon={FiTrash2}
          danger
          onClick={async () => {
            if(window.confirm("Are you sure you want to clear your AI history? This cannot be undone.")) {
               await clearAIHistory();
               alert("AI conversation history cleared.");
            }
          }}
          isLast
          isDarkMode={isDarkMode}
        />
      </Section>
    </div>
  );
};

export default AISettings;
