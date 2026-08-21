import React from "react";

export const ToggleButton = ({ active, onClick }) => (
  <button 
    onClick={onClick}
    className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-300 ${active ? 'bg-blue-500' : 'bg-gray-600'}`}
  >
    <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ${active ? 'translate-x-6' : 'translate-x-0'}`}></div>
  </button>
);

export const Section = ({ title, description, children, isDarkMode }) => (
  <div className="mb-8">
    <h2 className="text-lg font-semibold mb-1">{title}</h2>
    {description && <p className="text-sm text-gray-400 mb-4">{description}</p>}
    <div className={`border rounded-xl overflow-hidden ${isDarkMode ? 'border-gray-800 bg-[#0d1326]' : 'border-gray-200 bg-white'}`}>
      {children}
    </div>
  </div>
);

export const RowWrapper = ({ title, description, icon: Icon, children, isLast, isDarkMode }) => (
  <div className={`flex items-center justify-between p-4 ${!isLast ? (isDarkMode ? 'border-b border-gray-800' : 'border-b border-gray-200') : ''}`}>
    <div className="flex items-start space-x-4 max-w-[70%]">
      {Icon && <div className="mt-0.5"><Icon className="text-xl text-gray-400" /></div>}
      <div>
        <div className="font-medium">{title}</div>
        {description && <div className="text-xs text-gray-500 mt-1">{description}</div>}
      </div>
    </div>
    <div className="flex items-center justify-end flex-1 pl-4">
      {children}
    </div>
  </div>
);

export const ToggleRow = ({ title, description, icon, active, onChange, isLast, isDarkMode }) => (
  <RowWrapper title={title} description={description} icon={icon} isLast={isLast} isDarkMode={isDarkMode}>
    <ToggleButton active={active} onClick={() => onChange(!active)} />
  </RowWrapper>
);

export const SelectRow = ({ title, description, icon, value, options, onChange, isLast, isDarkMode }) => (
  <RowWrapper title={title} description={description} icon={icon} isLast={isLast} isDarkMode={isDarkMode}>
    <div className="w-[200px]">
      <select 
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-lg px-3 py-1.5 text-sm outline-none appearance-none border ${isDarkMode ? 'bg-[#151b2d] border-gray-700 focus:border-blue-500' : 'bg-gray-50 border-gray-300 focus:border-blue-500'}`}
      >
        {options.map(opt => <option key={opt.value || opt} value={opt.value || opt}>{opt.label || opt}</option>)}
      </select>
    </div>
  </RowWrapper>
);

export const InputRow = ({ title, description, icon, type = "text", value, onChange, placeholder, isLast, isDarkMode }) => (
  <RowWrapper title={title} description={description} icon={icon} isLast={isLast} isDarkMode={isDarkMode}>
    <input 
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-[200px] rounded-lg px-3 py-1.5 text-sm outline-none border ${isDarkMode ? 'bg-[#151b2d] border-gray-700 focus:border-blue-500 text-white' : 'bg-gray-50 border-gray-300 focus:border-blue-500 text-gray-900'}`}
    />
  </RowWrapper>
);

export const ActionRow = ({ title, description, icon, buttonText, onClick, danger, isLast, isDarkMode }) => (
  <RowWrapper title={title} description={description} icon={icon} isLast={isLast} isDarkMode={isDarkMode}>
    <button 
      onClick={onClick}
      className={`px-4 py-2 rounded-lg text-sm transition-colors flex items-center space-x-2 ${
        danger 
          ? "bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30" 
          : (isDarkMode ? "bg-[#151b2d] hover:bg-gray-800 border border-gray-700 text-gray-300" : "bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-700")
      }`}
    >
      <span>{buttonText}</span>
    </button>
  </RowWrapper>
);
