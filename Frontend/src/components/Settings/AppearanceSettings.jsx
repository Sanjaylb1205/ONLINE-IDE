import React from 'react';
import { Section, ToggleRow, SelectRow, RowWrapper } from './SharedComponents';
import { FiSun, FiMoon, FiMonitor } from 'react-icons/fi';

const AppearanceSettings = ({ settings, onChange, isDarkMode }) => {
  const currentTheme = settings.appTheme || (isDarkMode ? "Dark" : "Light");
  const currentAccent = settings.accentColor || "Blue";

  const themes = [
    { id: "Dark", name: "Dark Mode", desc: "Easy on the eyes in low light", icon: FiMoon },
    { id: "Light", name: "Light Mode", desc: "Clean and bright high contrast", icon: FiSun },
    { id: "System", name: "System", desc: "Sync with OS theme settings", icon: FiMonitor }
  ];

  const accents = [
    { name: "Blue", bg: "bg-blue-500", ring: "ring-blue-500" },
    { name: "Purple", bg: "bg-purple-500", ring: "ring-purple-500" },
    { name: "Emerald", bg: "bg-emerald-500", ring: "ring-emerald-500" },
    { name: "Rose", bg: "bg-rose-500", ring: "ring-rose-500" },
    { name: "Amber", bg: "bg-amber-500", ring: "ring-amber-500" },
    { name: "Cyan", bg: "bg-cyan-500", ring: "ring-cyan-500" },
  ];

  return (
    <div className="space-y-6">
      {/* Theme Selection Cards */}
      <Section title="Interface Theme" description="Choose your default appearance mode across the entire IDE." isDarkMode={isDarkMode}>
        <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {themes.map((t) => {
            const Icon = t.icon;
            const isSelected = currentTheme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  onChange('appTheme', t.id);
                  if (t.id === 'Dark' || t.id === 'Light') {
                    onChange('theme', t.id);
                  }
                }}
                className={`p-4 rounded-xl border text-left transition-all relative ${
                  isSelected 
                    ? 'border-blue-500 ring-2 ring-blue-500/20 bg-blue-500/5' 
                    : (isDarkMode ? 'border-gray-800 bg-[#151b2d] hover:border-gray-700' : 'border-gray-200 bg-gray-50 hover:border-gray-300')
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`p-2 rounded-lg ${isSelected ? 'bg-blue-500 text-white' : (isDarkMode ? 'bg-gray-800 text-gray-300' : 'bg-gray-200 text-gray-700')}`}>
                    <Icon className="text-lg" />
                  </div>
                  {isSelected && (
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                  )}
                </div>
                <div className="font-semibold text-sm">{t.name}</div>
                <div className="text-xs text-gray-400 mt-0.5">{t.desc}</div>
              </button>
            );
          })}
        </div>
      </Section>

      {/* Accent Colors */}
      <Section title="Accent Color" description="Customize button highlights, focus rings, and active state indicators." isDarkMode={isDarkMode}>
        <div className="p-4">
          <div className="flex flex-wrap gap-4 items-center">
            {accents.map((acc) => {
              const isSelected = currentAccent.toLowerCase() === acc.name.toLowerCase();
              return (
                <button
                  key={acc.name}
                  type="button"
                  onClick={() => onChange('accentColor', acc.name)}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg border text-sm transition-all ${
                    isSelected 
                      ? 'border-blue-500 bg-blue-500/10 font-semibold' 
                      : (isDarkMode ? 'border-gray-800 bg-[#151b2d] text-gray-400 hover:text-white' : 'border-gray-200 bg-gray-50 text-gray-600 hover:text-black')
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full ${acc.bg} shadow-sm`}></span>
                  <span>{acc.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </Section>

      {/* Layout & Animations */}
      <Section title="Layout & Effects" description="Fine-tune visual density and motion preferences." isDarkMode={isDarkMode}>
        <ToggleRow 
          title="Compact Mode" 
          description="Reduce padding and margins in sidebars and tables to fit more code on screen."
          active={settings.compactMode}
          onChange={(v) => onChange('compactMode', v)}
          isDarkMode={isDarkMode}
        />
        <ToggleRow 
          title="Interface Animations" 
          description="Enable smooth page transitions, modal blur effects, and micro-interactions."
          active={settings.animationsEnabled ?? true}
          onChange={(v) => onChange('animationsEnabled', v)}
          isLast
          isDarkMode={isDarkMode}
        />
      </Section>
    </div>
  );
};

export default AppearanceSettings;
