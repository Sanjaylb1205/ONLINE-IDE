import React, { useState } from 'react';
import { Section, ToggleRow, SelectRow } from './SharedComponents';
import { FiSearch, FiCommand } from 'react-icons/fi';

const KEYBINDINGS_LIST = [
  { action: "Run Code", keys: ["Ctrl", "Enter"], mac: ["⌘", "Enter"], category: "Execution" },
  { action: "Save Current File", keys: ["Ctrl", "S"], mac: ["⌘", "S"], category: "File" },
  { action: "Format Code", keys: ["Shift", "Alt", "F"], mac: ["⇧", "⌥", "F"], category: "Editor" },
  { action: "Trigger AI Assistant", keys: ["Ctrl", "Space"], mac: ["⌘", "Space"], category: "AI" },
  { action: "Toggle Terminal Output", keys: ["Ctrl", "`"], mac: ["⌘", "`"], category: "View" },
  { action: "Find & Replace", keys: ["Ctrl", "F"], mac: ["⌘", "F"], category: "Editor" },
  { action: "Toggle Line Comment", keys: ["Ctrl", "/"], mac: ["⌘", "/"], category: "Editor" },
  { action: "Duplicate Line Down", keys: ["Shift", "Alt", "↓"], mac: ["⇧", "⌥", "↓"], category: "Editor" },
  { action: "Delete Current Line", keys: ["Ctrl", "Shift", "K"], mac: ["⌘", "⇧", "K"], category: "Editor" },
  { action: "Fold / Unfold Code", keys: ["Ctrl", "Shift", "["], mac: ["⌘", "⌥", "["], category: "Editor" },
  { action: "Open Quick Settings", keys: ["Ctrl", ","], mac: ["⌘", ","], category: "General" }
];

const KeybindingSettings = ({ settings, onChange, isDarkMode }) => {
  const [filter, setFilter] = useState("");
  const isMac = typeof navigator !== 'undefined' && navigator.platform.toUpperCase().indexOf('MAC') >= 0;

  const filteredShortcuts = KEYBINDINGS_LIST.filter(k => 
    k.action.toLowerCase().includes(filter.toLowerCase()) || 
    k.category.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <Section title="Keymap Personality" description="Choose a keyboard scheme that matches your muscle memory." isDarkMode={isDarkMode}>
        <SelectRow 
          title="Keymap Preset" 
          description="Emulate keyboard behaviors and shortcuts from popular code editors."
          value={settings.keymapMode || "VS Code"}
          options={["VS Code", "Vim", "Emacs", "Sublime Text", "JetBrains"]}
          onChange={(v) => onChange('keymapMode', v)}
          isDarkMode={isDarkMode}
        />
        <ToggleRow 
          title="Allow Custom Key Overrides" 
          description="Enable customized user-defined key combination overrides."
          active={settings.enableCustomKeybindings}
          onChange={(v) => onChange('enableCustomKeybindings', v)}
          isLast
          isDarkMode={isDarkMode}
        />
      </Section>

      <Section title="Keyboard Shortcuts Reference" description="Standard hotkeys available throughout the online IDE." isDarkMode={isDarkMode}>
        <div className="p-4 border-b border-gray-200 dark:border-gray-800">
          <div className="relative">
            <FiSearch className="absolute left-3 top-3 text-gray-400 text-sm" />
            <input 
              type="text" 
              placeholder="Search shortcuts by action or category..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className={`w-full pl-9 pr-4 py-2 rounded-lg text-sm outline-none border ${
                isDarkMode 
                  ? 'bg-[#151b2d] border-gray-700 focus:border-blue-500 text-white' 
                  : 'bg-gray-50 border-gray-300 focus:border-blue-500 text-gray-900'
              }`}
            />
          </div>
        </div>

        <div className="divide-y divide-gray-200 dark:divide-gray-800 max-h-[420px] overflow-y-auto">
          {filteredShortcuts.map((item, idx) => (
            <div key={idx} className="flex items-center justify-between p-3.5 hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
              <div>
                <span className="font-medium text-sm block">{item.action}</span>
                <span className="text-[11px] text-gray-400">{item.category}</span>
              </div>
              <div className="flex items-center space-x-1.5">
                {(isMac ? item.mac : item.keys).map((k, kIdx) => (
                  <kbd 
                    key={kIdx} 
                    className={`px-2 py-1 rounded text-xs font-mono font-semibold shadow-sm border ${
                      isDarkMode 
                        ? 'bg-[#151b2d] border-gray-700 text-gray-200' 
                        : 'bg-gray-100 border-gray-300 text-gray-800'
                    }`}
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
          {filteredShortcuts.length === 0 && (
            <div className="p-8 text-center text-sm text-gray-400">
              No shortcuts found matching "{filter}".
            </div>
          )}
        </div>
      </Section>
    </div>
  );
};

export default KeybindingSettings;
