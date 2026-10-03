import React from 'react';
import { Section, ToggleRow, SelectRow } from './SharedComponents';

const LanguageSettings = ({ settings, onChange, isDarkMode }) => (
  <div className="space-y-6">
    <Section 
      title="Regional & Localization" 
      description="Configure your interface language, timezone, and regional formats." 
      isDarkMode={isDarkMode}
    >
      <SelectRow 
        title="Display Language" 
        description="Select the language used throughout the application interface."
        value={settings.displayLanguage || "English (US)"}
        options={[
          "English (US)",
          "English (UK)",
          "Español",
          "Français",
          "Deutsch",
          "中文 (Simplified)",
          "日本語",
          "हिन्दी",
          "Português"
        ]}
        onChange={(v) => onChange('displayLanguage', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Timezone & Region" 
        description="Used for timestamping executions, project updates, and logs."
        value={settings.regionTimezone || "UTC"}
        options={[
          "UTC",
          "America/New_York (EST/EDT)",
          "America/Los_Angeles (PST/PDT)",
          "America/Chicago (CST/CDT)",
          "Europe/London (GMT/BST)",
          "Europe/Paris (CET/CEST)",
          "Asia/Kolkata (IST)",
          "Asia/Tokyo (JST)",
          "Asia/Singapore (SGT)",
          "Australia/Sydney (AEST)"
        ]}
        onChange={(v) => onChange('regionTimezone', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Date Format" 
        description="Choose how dates and audit logs are displayed."
        value={settings.dateFormat || "MM/DD/YYYY"}
        options={["MM/DD/YYYY", "DD/MM/YYYY", "YYYY-MM-DD"]}
        onChange={(v) => onChange('dateFormat', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="First Day of Week" 
        description="First day for calendar pickers and date calculations."
        value={settings.firstDayOfWeek || "Sunday"}
        options={["Sunday", "Monday"]}
        onChange={(v) => onChange('firstDayOfWeek', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>

    <Section 
      title="Programming Languages & Compilers" 
      description="Select default programming languages, compiler standards, and runtime versions." 
      isDarkMode={isDarkMode}
    >
      <SelectRow 
        title="Default Code Language" 
        description="Initial language selected when creating a new file or workspace."
        value={settings.defaultLanguage || "javascript"}
        options={[
          { value: "javascript", label: "JavaScript (Node.js)" },
          { value: "python", label: "Python" },
          { value: "cpp", label: "C++" },
          { value: "java", label: "Java" },
          { value: "c", label: "C" },
          { value: "typescript", label: "TypeScript" },
          { value: "html", label: "HTML/CSS" },
          { value: "sql", label: "SQL / SQLite" }
        ]}
        onChange={(v) => onChange('defaultLanguage', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Python Runtime Version" 
        description="Python interpreter used when executing .py scripts."
        value={settings.pythonVersion || "3.10"}
        options={["3.8", "3.9", "3.10", "3.11", "3.12"]}
        onChange={(v) => onChange('pythonVersion', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Java JDK Version" 
        description="Java Development Kit version for compilation and execution."
        value={settings.javaVersion || "17"}
        options={["11", "17", "21"]}
        onChange={(v) => onChange('javaVersion', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="C++ Standard" 
        description="GCC compiler flags for C++ standard compliance."
        value={settings.cppVersion || "c++17"}
        options={["c++11", "c++14", "c++17", "c++20"]}
        onChange={(v) => onChange('cppVersion', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Node.js Version" 
        description="V8 JavaScript execution environment version."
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
