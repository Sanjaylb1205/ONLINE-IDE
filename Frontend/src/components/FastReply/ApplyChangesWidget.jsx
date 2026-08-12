import React, { useState } from 'react';
import { FiCheck, FiCode, FiCornerDownLeft } from 'react-icons/fi';

const ApplyChangesWidget = ({ codeText, language, onApply }) => {
  const [applied, setApplied] = useState(false);

  const handleApply = () => {
    onApply(codeText);
    setApplied(true);
    setTimeout(() => setApplied(false), 2000);
  };

  return (
    <div className="relative group bg-[#0f1222] rounded-xl my-3 overflow-hidden border border-indigo-500/30 shadow-md">
      <div className="flex justify-between items-center px-4 py-2 bg-indigo-500/10 text-indigo-300 text-xs border-b border-indigo-500/20">
        <div className="flex items-center space-x-2 font-semibold">
          <FiCode /> 
          <span>AI Generated Changes ({language || 'code'})</span>
        </div>
        <button 
          onClick={handleApply}
          className={`flex items-center space-x-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
            applied 
              ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
              : 'bg-indigo-500 text-white hover:bg-indigo-600 shadow-sm'
          }`}
        >
          {applied ? <FiCheck /> : <FiCornerDownLeft />}
          <span>{applied ? 'Applied!' : 'Apply Changes'}</span>
        </button>
      </div>
      <div className="p-4 overflow-x-auto text-sm text-gray-300 font-mono">
        <pre className={`language-${language}`}>
          <code>{codeText}</code>
        </pre>
      </div>
    </div>
  );
};

export default ApplyChangesWidget;
