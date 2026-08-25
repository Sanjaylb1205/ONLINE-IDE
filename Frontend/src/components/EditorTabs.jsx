import { FiX, FiCircle } from 'react-icons/fi';
import { SiJavascript, SiPython, SiCplusplus, SiHtml5, SiJson, SiMarkdown } from 'react-icons/si';
import { FaJava } from 'react-icons/fa';
import { FaCss3Alt } from 'react-icons/fa6';
import { FiFile } from 'react-icons/fi';

const getFileIcon = (filename) => {
  if (filename.endsWith('.js') || filename.endsWith('.jsx')) return <SiJavascript className="text-yellow-400" />;
  if (filename.endsWith('.py')) return <SiPython className="text-green-500" />;
  if (filename.endsWith('.cpp')) return <SiCplusplus className="text-blue-500" />;
  if (filename.endsWith('.html')) return <SiHtml5 className="text-orange-500" />;
  if (filename.endsWith('.css')) return <FaCss3Alt className="text-blue-400" />;
  if (filename.endsWith('.json')) return <SiJson className="text-yellow-200" />;
  if (filename.endsWith('.md')) return <SiMarkdown className="text-gray-400" />;
  if (filename.endsWith('.java')) return <FaJava className="text-red-500" />;
  return <FiFile className="text-gray-400" />;
};

const EditorTabs = ({ openFiles, activeFileId, onTabSelect, onTabClose }) => {
  if (openFiles.length === 0) return null;

  return (
    <div className="flex bg-gray-100 dark:bg-black/20 border-b border-gray-200 dark:border-white/10 overflow-x-auto custom-scrollbar h-10 items-end">
      {openFiles.map(file => {
        const isActive = activeFileId === file._id;
        return (
          <div
            key={file._id}
            onClick={() => onTabSelect(file._id)}
            className={`group flex items-center h-full px-4 space-x-2 border-r border-gray-200 dark:border-white/10 cursor-pointer min-w-[120px] max-w-[200px] border-t-2 select-none
              ${isActive 
                ? 'bg-white dark:bg-[#001124] text-blue-600 dark:text-white border-t-blue-500' 
                : 'bg-transparent text-gray-500 hover:bg-white/50 dark:hover:bg-white/5 border-t-transparent'
              }`}
          >
            {getFileIcon(file.name)}
            <span className="truncate flex-1 text-sm">{file.name}</span>
            {file.isDirty && <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0"></span>}
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onTabClose(file._id);
              }}
              className={`p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 hover:bg-gray-200 dark:hover:bg-white/10 ${isActive ? 'opacity-100' : ''}`}
            >
              <FiX size={12} />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default EditorTabs;
