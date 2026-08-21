import React from 'react';
import { Section, ToggleRow, SelectRow, InputRow, ActionRow } from './SharedComponents';

const EditorSettings = ({ settings, onChange, isDarkMode }) => (
  <div className="space-y-6">
    <Section title='Editor Core' isDarkMode={isDarkMode}>
      <SelectRow 
        title="Theme" 
        description="The visual theme of the code editor."
        value={settings.theme || "Dark"}
        options={["Dark", "Light"]}
        onChange={(v) => onChange('theme', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Font Family" 
        description="The font used in the editor."
        value={settings.fontFamily || "Fira Code"}
        options={["Fira Code", "Source Code Pro", "Consolas", "Courier New", "Ubuntu Mono"]}
        onChange={(v) => onChange('fontFamily', v)}
        isDarkMode={isDarkMode}
      />
      <InputRow 
        title="Font Size" 
        description="Size of the editor font in pixels."
        value={settings.fontSize || "14"}
        type="number"
        onChange={(v) => onChange('fontSize', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Tab Size" 
        description="Number of spaces per indentation level."
        value={settings.tabSize || "4"}
        options={["2", "4", "8"]}
        onChange={(v) => onChange('tabSize', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Insert Spaces" 
        description="Insert spaces instead of tabs when indenting."
        active={settings.insertSpaces}
        onChange={(v) => onChange('insertSpaces', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>

    <Section title='Editor Features' isDarkMode={isDarkMode}>
      <ToggleRow 
        title="Word Wrap" 
        description="Wrap long lines to fit the editor width."
        active={settings.wordWrap}
        onChange={(v) => onChange('wordWrap', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Line Numbers" 
        description="Display line numbers in the gutter."
        active={settings.lineNumbers}
        onChange={(v) => onChange('lineNumbers', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Minimap" 
        description="Show the code minimap overview on the right."
        active={settings.minimap}
        onChange={(v) => onChange('minimap', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Auto-Closing Brackets" 
        description="Automatically insert matching brackets."
        active={settings.autoClosingBrackets}
        onChange={(v) => onChange('autoClosingBrackets', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Auto-Closing Quotes" 
        description="Automatically insert matching quotes."
        active={settings.autoClosingQuotes}
        onChange={(v) => onChange('autoClosingQuotes', v)}
        isDarkMode={isDarkMode}
      />
      <ToggleRow 
        title="Code Folding" 
        description="Allow collapsing blocks of code."
        active={settings.codeFolding}
        onChange={(v) => onChange('codeFolding', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Cursor Style" 
        description="Visual style of the editor cursor."
        value={settings.cursorStyle || "Line"}
        options={["Line", "Block", "Underline"]}
        onChange={(v) => onChange('cursorStyle', v)}
        isDarkMode={isDarkMode}
      />
      <SelectRow 
        title="Cursor Blinking" 
        description="Animation style of the blinking cursor."
        value={settings.cursorBlinking || "Blink"}
        options={["Blink", "Smooth", "Phase", "Solid"]}
        onChange={(v) => onChange('cursorBlinking', v)}
        isLast
        isDarkMode={isDarkMode}
      />
    </Section>
  </div>
);

export default EditorSettings;
