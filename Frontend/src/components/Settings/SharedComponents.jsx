import React from "react";

export const ToggleButton = ({ active, checked, onClick, disabled }) => {
  const isChecked = active !== undefined ? active : checked;
  return (
    <button 
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`w-12 h-6.5 flex items-center rounded-full p-1 transition-colors duration-200 cursor-pointer ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      } ${
        isChecked 
          ? 'bg-blue-600 shadow-[0_0_12px_rgba(59,130,246,0.35)]' 
          : 'bg-gray-300 dark:bg-gray-700'
      }`}
    >
      <div className={`bg-white w-4.5 h-4.5 rounded-full shadow-md transform transition-transform duration-200 ${
        isChecked ? 'translate-x-5.5' : 'translate-x-0'
      }`} />
    </button>
  );
};

export const Section = ({ title, description, children, isDarkMode }) => (
  <div className="mb-8">
    <h2 className={`text-base font-bold mb-1 tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{title}</h2>
    {description && <p className={`text-xs mb-3.5 ${isDarkMode ? 'text-gray-400' : 'text-slate-500'}`}>{description}</p>}
    <div className={`border rounded-2xl overflow-hidden shadow-sm transition-colors ${isDarkMode ? 'border-gray-800 bg-[#0d1326]' : 'border-gray-200/90 bg-white'}`}>
      {children}
    </div>
  </div>
);

export const RowWrapper = ({ title, description, icon: Icon, children, isLast, isDarkMode }) => (
  <div className={`flex flex-col sm:flex-row sm:items-center justify-between p-4.5 gap-3 sm:gap-4 ${
    !isLast ? (isDarkMode ? 'border-b border-gray-800/80' : 'border-b border-gray-100') : ''
  }`}>
    <div className="flex items-start space-x-3.5 max-w-full sm:max-w-[65%]">
      {Icon && <div className="mt-0.5 text-blue-500 flex-shrink-0 text-lg"><Icon /></div>}
      <div>
        <div className={`font-semibold text-sm ${isDarkMode ? 'text-gray-200' : 'text-slate-800'}`}>{title}</div>
        {description && <div className={`text-xs mt-1 leading-relaxed ${isDarkMode ? 'text-gray-400' : 'text-slate-500'}`}>{description}</div>}
      </div>
    </div>
    <div className="flex items-center justify-start sm:justify-end flex-shrink-0">
      {children}
    </div>
  </div>
);

export const ToggleRow = ({ title, description, icon, active, checked, onChange, disabled, isLast, isDarkMode }) => {
  const isChecked = active !== undefined ? active : checked;
  return (
    <RowWrapper title={title} description={description} icon={icon} isLast={isLast} isDarkMode={isDarkMode}>
      <ToggleButton active={isChecked} onClick={() => !disabled && onChange && onChange(!isChecked)} disabled={disabled} />
    </RowWrapper>
  );
};

export const SelectRow = ({ title, description, icon, value, options, onChange, disabled, isLast, isDarkMode }) => (
  <RowWrapper title={title} description={description} icon={icon} isLast={isLast} isDarkMode={isDarkMode}>
    <div className="w-full sm:w-[260px]">
      <select 
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-xl px-3.5 py-2 text-sm outline-none border transition-all cursor-pointer font-medium disabled:opacity-50 disabled:cursor-not-allowed ${
          isDarkMode 
            ? 'bg-[#151b2d] border-gray-700/80 text-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500' 
            : 'bg-gray-50 border-gray-300/80 text-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500'
        }`}
      >
        {options.map(opt => (
          <option key={opt.value || opt} value={opt.value || opt} className={isDarkMode ? 'bg-[#151b2d] text-white' : 'bg-white text-slate-800'}>
            {opt.label || opt}
          </option>
        ))}
      </select>
    </div>
  </RowWrapper>
);

export const InputRow = ({ title, description, icon, type = "text", value, onChange, placeholder, disabled, isLast, isDarkMode }) => (
  <RowWrapper title={title} description={description} icon={icon} isLast={isLast} isDarkMode={isDarkMode}>
    <input 
      type={type}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full sm:w-[260px] rounded-xl px-3.5 py-2 text-sm outline-none border transition-all disabled:opacity-50 ${
        isDarkMode 
          ? 'bg-[#151b2d] border-gray-700/80 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-white placeholder-gray-500' 
          : 'bg-gray-50 border-gray-300/80 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-slate-900 placeholder-slate-400'
      }`}
    />
  </RowWrapper>
);

export const ActionRow = ({ title, description, icon, buttonText, onClick, danger, isLast, isDarkMode }) => (
  <RowWrapper title={title} description={description} icon={icon} isLast={isLast} isDarkMode={isDarkMode}>
    <button 
      type="button"
      onClick={onClick}
      className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center space-x-2 cursor-pointer shadow-sm ${
        danger 
          ? "bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/30 hover:border-rose-500/50" 
          : (isDarkMode ? "bg-[#151b2d] hover:bg-gray-800 border border-gray-700 text-gray-200" : "bg-gray-100 hover:bg-gray-200 border border-gray-300 text-slate-700")
      }`}
    >
      <span>{buttonText}</span>
    </button>
  </RowWrapper>
);
