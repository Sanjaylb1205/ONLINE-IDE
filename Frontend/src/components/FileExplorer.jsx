import { useState } from 'react';
import { FiFolder, FiFile, FiChevronDown, FiChevronRight, FiPlus, FiTrash2, FiEdit2 } from 'react-icons/fi';
import { SiJavascript, SiPython, SiCplusplus, SiHtml5, SiJson, SiMarkdown } from 'react-icons/si';
import { FaJava } from 'react-icons/fa';
import { FaCss3Alt } from 'react-icons/fa6';
import Swal from 'sweetalert2';
import { getSwal } from '../utils/swal';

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

const FileExplorer = ({ files, activeFileId, onFileSelect, onCreateFile, onRenameFile, onDeleteFile }) => {
  const [expandedFolders, setExpandedFolders] = useState({ '/': true });

  const handleCreate = async () => {
    const swal = await getSwal();
    const { value: filename } = await swal.fire({
      title: 'New File',
      input: 'text',
      inputPlaceholder: 'Enter filename (e.g. index.js)',
      showCancelButton: true,
      inputValidator: (value) => {
        if (!value) return 'Filename is required';
        if (files.some(f => f.name === value && f.path === '/')) return 'File already exists';
      }
    });

    if (filename) {
      onCreateFile(filename, false, '/');
    }
  };

  const handleRename = async (e, file) => {
    e.stopPropagation();
    const swal = await getSwal();
    const { value: newName } = await swal.fire({
      title: 'Rename File',
      input: 'text',
      inputValue: file.name,
      showCancelButton: true,
      inputValidator: (value) => {
        if (!value) return 'Filename is required';
      }
    });

    if (newName && newName !== file.name) {
      onRenameFile(file._id, newName);
    }
  };

  const handleDelete = async (e, file) => {
    e.stopPropagation();
    const swal = await getSwal();
    const result = await swal.fire({
      title: 'Delete File?',
      text: `Are you sure you want to delete ${file.name}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
      onDeleteFile(file._id);
    }
  };

  return (
    <div className="w-64 bg-white dark:bg-[#001124] border-r border-gray-200 dark:border-white/10 flex flex-col h-full text-sm">
      <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-white/10">
        <span className="font-semibold text-gray-700 dark:text-gray-200 uppercase text-xs tracking-wider">Explorer</span>
        <div className="flex space-x-1">
          <button onClick={handleCreate} className="p-1 text-gray-500 hover:text-blue-500 dark:text-gray-400 dark:hover:text-white transition-colors" title="New File">
            <FiPlus />
          </button>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
        {files.length === 0 ? (
          <div className="text-center text-gray-500 p-4 text-xs">No files. Click + to create one.</div>
        ) : (
          <div className="space-y-0.5">
            {files.map(file => (
              <div 
                key={file._id}
                onClick={() => onFileSelect(file)}
                className={`flex items-center justify-between px-2 py-1.5 rounded cursor-pointer group transition-colors
                  ${activeFileId === file._id 
                    ? 'bg-blue-50 dark:bg-white/10 text-blue-600 dark:text-white' 
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5'
                  }`}
              >
                <div className="flex items-center space-x-2 overflow-hidden">
                  {getFileIcon(file.name)}
                  <span className="truncate">{file.name}</span>
                </div>
                <div className="hidden group-hover:flex items-center space-x-1">
                  <button onClick={(e) => handleRename(e, file)} className="text-gray-400 hover:text-blue-500"><FiEdit2 size={12} /></button>
                  <button onClick={(e) => handleDelete(e, file)} className="text-gray-400 hover:text-red-500"><FiTrash2 size={12} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default FileExplorer;
