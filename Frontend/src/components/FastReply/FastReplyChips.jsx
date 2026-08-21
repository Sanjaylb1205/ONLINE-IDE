import React from 'react';
import { FiCode, FiZap, FiTool, FiCheckSquare, FiMessageSquare, FiAlertCircle, FiShield, FiFileText } from 'react-icons/fi';
import { BsBugFill } from 'react-icons/bs';

const ACTIONS = [
  { id: 'EXPLAIN_CODE', label: 'Explain Code', icon: <FiCode /> },
  { id: 'FIND_BUG', label: 'Find Bug', icon: <BsBugFill /> },
  { id: 'FIX_CODE', label: 'Fix Code', icon: <FiTool /> },
  { id: 'OPTIMIZE', label: 'Optimize', icon: <FiZap /> },
  { id: 'REFACTOR', label: 'Refactor', icon: <FiCode /> },
  { id: 'GENERATE_TESTS', label: 'Generate Tests', icon: <FiCheckSquare /> },
  { id: 'ADD_COMMENTS', label: 'Add Comments', icon: <FiMessageSquare /> },
  { id: 'EXPLAIN_ERROR', label: 'Explain Error', icon: <FiAlertCircle /> },
  { id: 'COMPLETE_CODE', label: 'Complete Code', icon: <FiCode /> },
  { id: 'DOCUMENT_CODE', label: 'Docs', icon: <FiFileText /> },
  { id: 'SECURITY_CHECK', label: 'Security Check', icon: <FiShield /> }
];

const FastReplyChips = ({ onActionClick, hasError, isCodeEmpty, settings }) => {
  // Sort actions based on context priority
  const getSortedActions = () => {
    // Check if AI is entirely disabled
    if (settings && settings.aiEnabled === false) return [];

    let priorities = {};
    if (hasError) {
      priorities = { 'EXPLAIN_ERROR': 1, 'FIX_CODE': 2, 'FIND_BUG': 3 };
    } else if (isCodeEmpty) {
      // If empty, complete code might be most useful (or generate code, which we map to complete code)
      priorities = { 'COMPLETE_CODE': 1 };
    } else {
      priorities = { 'EXPLAIN_CODE': 1, 'OPTIMIZE': 2, 'REFACTOR': 3, 'GENERATE_TESTS': 4 };
    }

    return [...ACTIONS]
      .filter(action => {
        if (!settings) return true;
        if (action.id === 'EXPLAIN_CODE' && settings.aiExplainCode === false) return false;
        if (action.id === 'FIX_CODE' && settings.aiFixErrors === false) return false;
        if (action.id === 'OPTIMIZE' && settings.aiOptimizeCode === false) return false;
        if (action.id === 'REFACTOR' && settings.aiRefactorCode === false) return false;
        if (action.id === 'COMPLETE_CODE' && settings.aiCodeGeneration === false) return false;
        return true;
      })
      .sort((a, b) => {
        const rankA = priorities[a.id] || 99;
        const rankB = priorities[b.id] || 99;
        return rankA - rankB;
      });
  };

  const sortedActions = getSortedActions();

  return (
    <div className="flex overflow-x-auto space-x-2 p-2 scrollbar-hide">
      {sortedActions.map(action => (
        <button
          key={action.id}
          onClick={() => onActionClick(action.id, action.label)}
          className="flex-shrink-0 flex items-center space-x-1.5 px-3 py-1.5 bg-white dark:bg-[#001124] border border-gray-200 dark:border-white/10 rounded-full text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-500/20 dark:hover:text-blue-400 transition-colors shadow-sm"
        >
          <span className="text-blue-500 dark:text-blue-400 opacity-80">{action.icon}</span>
          <span>{action.label}</span>
        </button>
      ))}
    </div>
  );
};

export default FastReplyChips;
