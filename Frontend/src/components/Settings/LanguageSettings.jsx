import React from 'react';
import { Section, ToggleRow, SelectRow, InputRow, ActionRow } from './SharedComponents';

const LanguageSettings = ({ settings, onChange, isDarkMode }) => (
  <div className="space-y-6">
    <Section title='Language Versions' description="Select the compiler or interpreter versions used during execution." isDarkMode={isDarkMode}>
      <SelectRow 
        title="Python Version" 
        description="The default Python interpreter."
        value={settings.pythonVersion || "3.10"}
        options={["3.8", "3.9", "3.10", "3.11", "3.12"]}
        onChange={(v) => onChange('pythonVersion', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Java Version" 
        description="The Java JDK version."
        value={settings.javaVersion || "17"}
        options={["11", "17", "21"]}
        onChange={(v) => onChange('javaVersion', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="C++ Standard" 
        description="The GCC C++ standard."
        value={settings.cppVersion || "c++17"}
        options={["c++11", "c++14", "c++17", "c++20"]}
        onChange={(v) => onChange('cppVersion', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Node.js Version" 
        description="The JavaScript runtime environment."
        value={settings.nodeVersion || "18.x"}
        options={["16.x", "18.x", "20.x", "22.x"]}
        onChange={(v) => onChange('nodeVersion', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>
  </div>
);

export default LanguageSettings;
