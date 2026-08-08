import { useState, useEffect, useRef } from "react";
import { FiFolder, FiFile, FiSearch, FiUploadCloud, FiFolderPlus, FiMoreVertical, FiArrowLeft, FiEdit2, FiTrash2 } from "react-icons/fi";
import { BsFiletypeHtml, BsFiletypePy, BsFiletypeJs, BsFiletypeCss, BsFiletypeJson } from "react-icons/bs";
import { SiCplusplus, SiRust, SiC, SiGo, SiSwift, SiRuby, SiTypescript, SiMongodb } from "react-icons/si";
import { FaJava } from "react-icons/fa";
import { apiFetch } from "../utils/apifetch";
import { BACKEND_API_URL, LOCAL_STORAGE_TOKEN_KEY } from "../utils/constants";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { getSwal } from "../utils/swal";
import "sweetalert2/src/sweetalert2.scss";

const getLanguageIcon = (language) => {
  switch(language?.toLowerCase()) {
    case 'python': return <BsFiletypePy className="text-green-500" />;
    case 'javascript': return <BsFiletypeJs className="text-yellow-400" />;
    case 'html': return <BsFiletypeHtml className="text-orange-500" />;
    case 'css': return <BsFiletypeCss className="text-blue-500" />;
    case 'cpp': return <SiCplusplus className="text-blue-500" />;
    case 'c': return <SiC className="text-blue-400" />;
    case 'java': return <FaJava className="text-orange-600" />;
    case 'rust': return <SiRust className="text-orange-500" />;
    case 'go': return <SiGo className="text-cyan-400" />;
    case 'swift': return <SiSwift className="text-orange-500" />;
    case 'ruby': return <SiRuby className="text-red-500" />;
    case 'typescript': return <SiTypescript className="text-blue-500" />;
    default: return <FiFile className="text-gray-400" />;
  }
};

const Files = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [folderHistory, setFolderHistory] = useState([]); // stack of parent ids
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState(null);
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchData();
    
    // Close dropdown on outside click
    const handleClickOutside = () => setActiveMenu(null);
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [currentFolderId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      if (!token) return;

      const folderQuery = currentFolderId ? `?parentId=${currentFolderId}` : '';
      const projQuery = currentFolderId ? `?folderId=${currentFolderId}` : '';

      const [folderRes, projRes] = await Promise.all([
        apiFetch(`${BACKEND_API_URL}/api/folders${folderQuery}`, { headers: { Authorization: `Bearer ${token}` } }),
        apiFetch(`${BACKEND_API_URL}/api/projects${projQuery}`, { headers: { Authorization: `Bearer ${token}` } })
      ]);

      if (folderRes.ok && projRes.ok) {
        setFolders(await folderRes.json());
        const data = await projRes.json();
        setFiles(data.map(item => ({
          ...item,
          sizeKB: Math.max(1, Math.round(item.code.length / 1024)) + ' KB'
        })));
      }
    } catch (err) {
      console.error("Failed to fetch data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateFolder = async () => {
    const Swal = await getSwal();
    const { value: folderName } = await Swal.fire({
      title: "New Folder",
      input: "text",
      inputPlaceholder: "Enter folder name...",
      showCancelButton: true,
      inputValidator: (value) => !value && "Folder name cannot be empty!"
    });

    if (folderName) {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      const res = await apiFetch(`${BACKEND_API_URL}/api/folders`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ name: folderName, parentId: currentFolderId })
      });
      if (res.ok) fetchData();
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const Swal = await getSwal();
    
    // Attempt language detection
    let defaultLang = "javascript";
    if (file.name.endsWith(".py")) defaultLang = "python";
    if (file.name.endsWith(".cpp")) defaultLang = "cpp";
    if (file.name.endsWith(".c")) defaultLang = "c";
    if (file.name.endsWith(".java")) defaultLang = "java";
    if (file.name.endsWith(".html")) defaultLang = "html";
    if (file.name.endsWith(".css")) defaultLang = "css";

    const { value: language } = await Swal.fire({
      title: "Select Language",
      input: "select",
      inputOptions: {
        python: "Python",
        javascript: "JavaScript",
        cpp: "C++",
        c: "C",
        java: "Java",
        html: "HTML",
        css: "CSS",
        go: "Go",
        rust: "Rust",
        swift: "Swift",
        typescript: "TypeScript"
      },
      inputValue: defaultLang,
      showCancelButton: true,
    });

    if (!language) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const code = event.target.result;
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      const res = await apiFetch(`${BACKEND_API_URL}/api/projects`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          title: file.name,
          language: language,
          code: code,
          folderId: currentFolderId
        })
      });
      if (res.ok) {
        Swal.fire("Success", "File uploaded successfully", "success");
        fetchData();
      }
    };
    reader.readAsText(file);
    e.target.value = ""; // reset
  };

  const handleRename = async (id, isFolder, currentName) => {
    setActiveMenu(null);
    const Swal = await getSwal();
    const { value: newName } = await Swal.fire({
      title: `Rename ${isFolder ? 'Folder' : 'File'}`,
      input: "text",
      inputValue: currentName,
      showCancelButton: true,
      inputValidator: (value) => !value && "Name cannot be empty!"
    });

    if (newName && newName !== currentName) {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      const endpoint = isFolder ? `/api/folders/${id}` : `/api/projects/${id}`;
      const payload = isFolder ? { name: newName } : { title: newName };

      const res = await apiFetch(`${BACKEND_API_URL}${endpoint}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) fetchData();
    }
  };

  const handleDelete = async (id, isFolder) => {
    setActiveMenu(null);
    const Swal = await getSwal();
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      confirmButtonText: "Yes, delete it!"
    });

    if (result.isConfirmed) {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      const endpoint = isFolder ? `/api/folders/${id}` : `/api/projects/${id}`;
      const res = await apiFetch(`${BACKEND_API_URL}${endpoint}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        Swal.fire("Deleted!", `The ${isFolder ? 'folder' : 'file'} has been deleted.`, "success");
        fetchData();
      }
    }
  };

  const handleOpenFile = (file) => {
    sessionStorage.setItem(`__${file.language}Code__`, file.code);
    sessionStorage.setItem(`__${file.language}ProjectId__`, file._id);
    sessionStorage.setItem(`__${file.language}ProjectTitle__`, file.title);
    navigate(`/${file.language}`);
  };

  const handleOpenFolder = (folder) => {
    setFolderHistory([...folderHistory, currentFolderId]);
    setCurrentFolderId(folder._id);
  };

  const handleGoBack = () => {
    if (folderHistory.length > 0) {
      const newHistory = [...folderHistory];
      const prevFolderId = newHistory.pop();
      setFolderHistory(newHistory);
      setCurrentFolderId(prevFolderId);
    }
  };

  const filteredFolders = folders.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));
  const filteredFiles = files.filter(f => f.title.toLowerCase().includes(searchQuery.toLowerCase()));

  const toggleMenu = (e, menuId) => {
    e.stopPropagation();
    setActiveMenu(activeMenu === menuId ? null : menuId);
  };

  return (
    <div className="flex-grow flex flex-col h-[calc(100vh-100px)] max-w-6xl mx-auto p-4 w-full relative z-10 overflow-y-auto custom-scrollbar">
      <div className="absolute top-1/3 right-1/4 w-[400px] h-[400px] bg-blue-500/10 dark:bg-blue-500/5 rounded-full blur-[100px] -z-10 pointer-events-none"></div>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 px-4 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center space-x-3">
            <FiFolder className="text-blue-500" />
            <span>Files</span>
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2">Access your cloud storage and project directories.</p>
        </div>
        
        <div className="flex items-center space-x-3 w-full md:w-auto">
          <div className="relative w-full md:w-64">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search files..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white dark:bg-[#1a1f33] border border-gray-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-gray-800 dark:text-white shadow-sm"
            />
          </div>
          <button onClick={handleCreateFolder} className="p-2.5 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 text-gray-700 dark:text-gray-200 rounded-xl transition-colors shadow-sm" title="New Folder">
            <FiFolderPlus />
          </button>
          <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
          <button onClick={handleUploadClick} className="p-2.5 bg-blue-500 hover:bg-blue-600 text-white rounded-xl transition-colors shadow-sm" title="Upload File">
            <FiUploadCloud />
          </button>
        </div>
      </div>

      <div className="mb-6 mx-4 p-4 bg-white/60 dark:bg-[#1a1f33]/60 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-white/5 flex items-center justify-between shadow-sm">
        <div className="flex items-center space-x-4">
          <div className="p-3 bg-blue-100 dark:bg-blue-500/20 text-blue-500 rounded-xl">
            <FiUploadCloud className="text-xl" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-800 dark:text-white">Cloud Storage</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {files.reduce((acc, curr) => acc + (curr.code?.length || 0), 0) / 1024 < 1000 
                ? (files.reduce((acc, curr) => acc + (curr.code?.length || 0), 0) / 1024).toFixed(2) + " KB" 
                : (files.reduce((acc, curr) => acc + (curr.code?.length || 0), 0) / 1024 / 1024).toFixed(2) + " MB"} used of 1 GB
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white/60 dark:bg-[#1a1f33]/60 backdrop-blur-md rounded-3xl border border-gray-200 dark:border-white/5 shadow-sm overflow-hidden mx-4 pb-12">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-h-[300px]">
            <thead>
              <tr className="border-b border-gray-200 dark:border-white/5 bg-gray-50/50 dark:bg-black/10">
                <th className="py-4 px-6 text-sm font-semibold text-gray-600 dark:text-gray-300">Name</th>
                <th className="py-4 px-6 text-sm font-semibold text-gray-600 dark:text-gray-300">Size</th>
                <th className="py-4 px-6 text-sm font-semibold text-gray-600 dark:text-gray-300">Date Modified</th>
                <th className="py-4 px-6 text-sm font-semibold text-gray-600 dark:text-gray-300 text-right"></th>
              </tr>
            </thead>
            <tbody>
              {currentFolderId && (
                <tr className="border-b border-gray-100 dark:border-white/5 hover:bg-white dark:hover:bg-white/5 cursor-pointer" onClick={handleGoBack}>
                  <td className="py-3 px-6" colSpan="4">
                    <div className="flex items-center space-x-3 text-gray-600 dark:text-gray-300">
                      <FiArrowLeft className="text-lg" />
                      <span className="font-medium">... Go Back</span>
                    </div>
                  </td>
                </tr>
              )}

              {loading ? (
                <tr>
                  <td colSpan="4" className="py-12 text-center text-gray-500 dark:text-gray-400">Loading...</td>
                </tr>
              ) : (filteredFolders.length > 0 || filteredFiles.length > 0) ? (
                <>
                  {filteredFolders.map((folder) => (
                    <tr key={`folder-${folder._id}`} className="border-b border-gray-100 dark:border-white/5 hover:bg-white dark:hover:bg-white/5 transition-colors group cursor-pointer relative" onClick={() => handleOpenFolder(folder)}>
                      <td className="py-3 px-6">
                        <div className="flex items-center space-x-3">
                          <FiFolder className="text-xl text-blue-500 fill-blue-500/20" />
                          <span className="font-medium text-gray-700 dark:text-gray-300 group-hover:text-blue-500 transition-colors">
                            {folder.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-6"><span className="text-gray-500 text-sm">--</span></td>
                      <td className="py-3 px-6">
                        <span className="text-gray-500 text-sm">{format(new Date(folder.updatedAt), 'MMM dd, yyyy')}</span>
                      </td>
                      <td className="py-3 px-6 text-right relative">
                        <button className="p-2 text-gray-400 hover:text-gray-700 dark:hover:text-white transition-colors opacity-0 group-hover:opacity-100" onClick={(e) => toggleMenu(e, `folder-${folder._id}`)}>
                          <FiMoreVertical />
                        </button>
                        {activeMenu === `folder-${folder._id}` && (
                          <div className="absolute right-8 top-10 bg-white dark:bg-[#1a1f33] border border-gray-200 dark:border-white/10 rounded-lg shadow-lg z-50 overflow-hidden w-32 py-1">
                            <button onClick={(e) => { e.stopPropagation(); handleRename(folder._id, true, folder.name); }} className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 flex items-center"><FiEdit2 className="mr-2"/> Rename</button>
                            <button onClick={(e) => { e.stopPropagation(); handleDelete(folder._id, true); }} className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center"><FiTrash2 className="mr-2"/> Delete</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredFiles.map((file) => (
                    <tr key={`file-${file._id}`} className="border-b border-gray-100 dark:border-white/5 hover:bg-white dark:hover:bg-white/5 transition-colors group cursor-pointer relative" onClick={() => handleOpenFile(file)}>
                      <td className="py-3 px-6">
                        <div className="flex items-center space-x-3">
                          <div className="text-lg">{getLanguageIcon(file.language)}</div>
                          <span className="font-medium text-gray-700 dark:text-gray-300 group-hover:text-blue-500 transition-colors">
                            {file.title}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-6"><span className="text-gray-500 text-sm">{file.sizeKB}</span></td>
                      <td className="py-3 px-6">
                        <span className="text-gray-500 text-sm">{format(new Date(file.updatedAt), 'MMM dd, yyyy')}</span>
                      </td>
                      <td className="py-3 px-6 text-right relative">
                        <button className="p-2 text-gray-400 hover:text-gray-700 dark:hover:text-white transition-colors opacity-0 group-hover:opacity-100" onClick={(e) => toggleMenu(e, `file-${file._id}`)}>
                          <FiMoreVertical />
                        </button>
                        {activeMenu === `file-${file._id}` && (
                          <div className="absolute right-8 top-10 bg-white dark:bg-[#1a1f33] border border-gray-200 dark:border-white/10 rounded-lg shadow-lg z-50 overflow-hidden w-32 py-1">
                            <button onClick={(e) => { e.stopPropagation(); handleRename(file._id, false, file.title); }} className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 flex items-center"><FiEdit2 className="mr-2"/> Rename</button>
                            <button onClick={(e) => { e.stopPropagation(); handleDelete(file._id, false); }} className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center"><FiTrash2 className="mr-2"/> Delete</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </>
              ) : (
                <tr>
                  <td colSpan="4" className="py-12 text-center text-gray-500 dark:text-gray-400">
                    {searchQuery ? `No items found matching "${searchQuery}"` : "This folder is empty"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Files;
