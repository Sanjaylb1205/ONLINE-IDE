import { useState, useEffect } from "react";
import { BiCodeBlock } from "react-icons/bi";
import { FiSearch, FiPlay, FiShare2, FiTrash2, FiClock, FiEdit2, FiCopy, FiArchive } from "react-icons/fi";
import { SiPython, SiJavascript, SiCplusplus, SiRust, SiHtml5, SiC, SiGo, SiSwift, SiRuby, SiTypescript, SiMongodb } from "react-icons/si";
import { FaCss3Alt, FaUsers } from "react-icons/fa6";
import { FaJava } from "react-icons/fa";
import { apiFetch } from "../utils/apifetch";
import { BACKEND_API_URL, LOCAL_STORAGE_TOKEN_KEY, TEMP_SHARE_API_URL } from "../utils/constants";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { formatDistanceToNow } from "date-fns";
import { getSwal } from "../utils/swal";

const languageIcons = {
  python: <SiPython className="text-green-500" />,
  javascript: <SiJavascript className="text-yellow-400" />,
  cpp: <SiCplusplus className="text-blue-500" />,
  c: <SiC className="text-blue-400" />,
  rust: <SiRust className="text-blue-500" />,
  html: <SiHtml5 className="text-blue-500" />,
  css: <FaCss3Alt className="text-blue-500" />,
  java: <FaJava className="text-blue-600" />,
  go: <SiGo className="text-cyan-400" />,
  swift: <SiSwift className="text-blue-500" />,
  ruby: <SiRuby className="text-red-500" />,
  typescript: <SiTypescript className="text-blue-500" />,
  mongodb: <SiMongodb className="text-green-500" />,
  workspace: <BiCodeBlock className="text-indigo-500" />
};

const MyCodes = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("ACTIVE");
  const [codes, setCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchCodes();
  }, []);

  const fetchCodes = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      if (!token) return;
      const response = await apiFetch(`${BACKEND_API_URL}/api/projects`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setCodes(data);
      }
    } catch (err) {
      console.error("Failed to fetch codes:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCode = (code) => {
    if (code.isWorkspace) {
        navigate(`/project/${code._id}`);
    } else {
        sessionStorage.setItem(`__${code.language}Code__`, code.code);
        sessionStorage.setItem(`__${code.language}ProjectId__`, code._id);
        sessionStorage.setItem(`__${code.language}ProjectTitle__`, code.title);
        navigate(`/${code.language}`);
    }
  };

  const handleRename = async (code) => {
    const swal = await getSwal();
    const { value: newTitle } = await swal.fire({
      title: 'Rename Project',
      input: 'text',
      inputValue: code.title,
      showCancelButton: true,
      inputValidator: (value) => !value && "Title cannot be empty!"
    });

    if (newTitle && newTitle !== code.title) {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      const response = await apiFetch(`${BACKEND_API_URL}/api/projects/${code._id}`, {
        method: "PUT",
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ title: newTitle })
      });
      if (response.ok) {
        fetchCodes();
      }
    }
  };

  const handleDuplicate = async (code) => {
    const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
    const response = await apiFetch(`${BACKEND_API_URL}/api/projects/${code._id}/duplicate`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` }
    });
    if (response.ok) {
      Swal.fire("Success", "Project duplicated successfully.", "success");
      fetchCodes();
    }
  };

  const handleArchive = async (code) => {
    const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
    const response = await apiFetch(`${BACKEND_API_URL}/api/projects/${code._id}/archive`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` }
    });
    if (response.ok) {
      Swal.fire("Success", `Project ${code.status === 'ARCHIVED' ? 'unarchived' : 'archived'} successfully.`, "success");
      fetchCodes();
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete it!"
    });

    if (result.isConfirmed) {
      try {
        const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
        const response = await apiFetch(`${BACKEND_API_URL}/api/projects/${id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` }
        });
        if (response.ok) {
          Swal.fire("Deleted!", "Your code has been deleted.", "success");
          fetchCodes();
        }
      } catch (err) {
        console.error("Failed to delete code:", err);
        Swal.fire("Error", "Failed to delete code.", "error");
      }
    }
  };

  const handleShare = async (code) => {
    if (code.isWorkspace) {
        Swal.fire("Notice", "Sharing full workspaces is not supported yet.", "info");
        return;
    }
    const swal = await getSwal();
    const { default: ShareLinkModal } = await import("../utils/ShareLinkModal.js");

    const defaultTitle = `${code.language}-untitled-${Math.random().toString(36).substring(2, 7)}`;
    
    const { isDismissed } = await swal.fire({
      title: "Create Share link",
      html: ShareLinkModal(code.title || defaultTitle),
      showCancelButton: true,
      allowOutsideClick: false,
      footer: `<p class="text-center text-sm text-red-500 dark:text-red-300">You can delete shared links at any time from <span class="font-bold">Homepage</span>.</p>`,
      didOpen: () => {
        const modal = swal.getPopup();
        modal.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            swal.clickConfirm();
          }
        });
      },
    });

    if (isDismissed) return;

    const titleInput = document.getElementById("titleInput")?.value || code.title;
    const expiryElement = document.querySelector('input[name="expiryTime"]:checked');
    const expiryTime = expiryElement ? parseInt(expiryElement.value) : 10;
    const finalTitle = titleInput.slice(0, 60);

    swal.fire({
      title: "Generating...",
      text: "Please wait while your share link is being generated.",
      allowOutsideClick: false,
      didOpen: () => { swal.showLoading(); }
    });

    try {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      const load = JSON.stringify({
        language: code.language,
        code: code.code,
        title: finalTitle.trim(),
        expiryTime,
      });

      const response = await apiFetch(`${TEMP_SHARE_API_URL}/temp-file-upload`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: load,
      });

      if (!response.ok) throw new Error("Upload failed");
      const data = await response.json();

      if (data?.fileUrl) {
        const url = new URL(data.fileUrl);
        const shareId = url.pathname.split("/").pop();
        const shareableLink = `${window.location.origin}/${shareId}`;

        // Save share count to backend
        try {
          await apiFetch(`${BACKEND_API_URL}/api/sharedLink/count`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ shareId, title: finalTitle, expiryTime })
          });
        } catch (e) { console.error("Failed to save share count", e); }

        swal.close();

        swal.fire({
          icon: "success",
          title: "Share Link is generated",
          html: `<p class="mb-2">Your code is accessible at:</p><pre class="bg-gray-100 dark:bg-neutral-800 text-neutral-800 dark:text-white p-2 rounded text-sm overflow-x-auto select-text whitespace-pre-wrap break-words">${shareableLink}</pre>`,
          confirmButtonText: "Copy",
          showCancelButton: true,
          cancelButtonText: "Close",
          allowOutsideClick: false,
          footer: `<p class="text-center text-sm text-red-500 dark:text-red-300">You can delete shared links at any time from <span class="font-bold">Homepage</span>.</p>`,
        }).then(async (result) => {
          if (result.isConfirmed) {
            try {
              await navigator.clipboard.writeText(shareableLink.toString());
              swal.fire({ title: "URL Copied!", text: "", icon: "success", timer: 2000 });
            } catch (err) {
              swal.fire({ title: "Failed to copy", text: "Could not copy the URL to clipboard.", icon: "error" });
            }
          }
        });
      }
    } catch (err) {
      console.error(err);
      swal.fire({ icon: "error", title: "Failed!!", text: "Please try again.", timer: 5000 });
    }
  };

  const filteredCodes = codes.filter(code => 
    (code.status || 'ACTIVE') === filterStatus &&
    (code.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (code.language || '').toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="flex-grow flex flex-col h-[calc(100vh-100px)] max-w-6xl mx-auto p-4 w-full relative z-10 overflow-y-auto custom-scrollbar">
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-blue-500/10 dark:bg-blue-500/5 rounded-full blur-[100px] -z-10 pointer-events-none"></div>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 px-4 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center space-x-3">
            <BiCodeBlock className="text-blue-500" />
            <span>My Projects</span>
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2">Manage your saved workspaces and code snippets.</p>
        </div>
        
        <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto">
            <div className="flex bg-gray-100 dark:bg-[#001124] p-1 rounded-xl">
                <button 
                    onClick={() => setFilterStatus("ACTIVE")}
                    className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${filterStatus === 'ACTIVE' ? 'bg-white dark:bg-blue-600 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
                >
                    Active
                </button>
                <button 
                    onClick={() => setFilterStatus("ARCHIVED")}
                    className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${filterStatus === 'ARCHIVED' ? 'bg-white dark:bg-blue-600 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
                >
                    Archived
                </button>
            </div>
            <div className="relative w-full md:w-64">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                    type="text" 
                    placeholder="Search projects..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-white dark:bg-[#001124] border border-gray-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-gray-800 dark:text-white shadow-sm"
                />
            </div>
        </div>
      </div>

      <div className="bg-white/60 dark:bg-[#001124]/60 backdrop-blur-md rounded-3xl border border-gray-200 dark:border-white/5 shadow-sm overflow-hidden mx-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 dark:border-white/5 bg-gray-50/50 dark:bg-black/10">
                <th className="py-4 px-6 text-sm font-semibold text-gray-600 dark:text-gray-300">Name</th>
                <th className="py-4 px-6 text-sm font-semibold text-gray-600 dark:text-gray-300">Type</th>
                <th className="py-4 px-6 text-sm font-semibold text-gray-600 dark:text-gray-300">Members</th>
                <th className="py-4 px-6 text-sm font-semibold text-gray-600 dark:text-gray-300">Last Modified</th>
                <th className="py-4 px-6 text-sm font-semibold text-gray-600 dark:text-gray-300 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-gray-500 dark:text-gray-400">Loading...</td>
                </tr>
              ) : filteredCodes.length > 0 ? (
                filteredCodes.map((code) => (
                  <tr key={code._id} className="border-b border-gray-100 dark:border-white/5 hover:bg-white dark:hover:bg-white/5 transition-colors group">
                    <td className="py-4 px-6">
                      <div className="font-medium text-gray-900 dark:text-white group-hover:text-blue-500 transition-colors cursor-pointer" onClick={() => handleOpenCode(code)}>
                        {code.title}
                        {code.description && <p className="text-xs text-gray-500 mt-1 font-normal">{code.description}</p>}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-2 text-gray-600 dark:text-gray-300 text-sm capitalize">
                        {code.isWorkspace ? languageIcons.workspace : (languageIcons[code.language] || <BiCodeBlock />)}
                        <span>{code.isWorkspace ? "Workspace" : code.language}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-2 text-gray-600 dark:text-gray-300 text-sm">
                        <FaUsers />
                        <span>{code.members?.length || 1}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-2 text-gray-500 dark:text-gray-400 text-sm">
                        <FiClock />
                        <span>{formatDistanceToNow(new Date(code.updatedAt), { addSuffix: true })}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end space-x-3 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => handleOpenCode(code)} className="p-2 text-gray-400 hover:text-blue-500 transition-colors" title="Open"><FiPlay /></button>
                        <button onClick={() => handleRename(code)} className="p-2 text-gray-400 hover:text-blue-500 transition-colors" title="Rename"><FiEdit2 /></button>
                        <button onClick={() => handleDuplicate(code)} className="p-2 text-gray-400 hover:text-blue-500 transition-colors" title="Duplicate"><FiCopy /></button>
                        {!code.isWorkspace && <button onClick={() => handleShare(code)} className="p-2 text-gray-400 hover:text-blue-500 transition-colors" title="Share"><FiShare2 /></button>}
                        <button onClick={() => handleArchive(code)} className="p-2 text-gray-400 hover:text-yellow-500 transition-colors" title={code.status === 'ARCHIVED' ? 'Unarchive' : 'Archive'}><FiArchive /></button>
                        <button onClick={() => handleDelete(code._id)} className="p-2 text-gray-400 hover:text-red-500 transition-colors" title="Delete"><FiTrash2 /></button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-gray-500 dark:text-gray-400">
                    {searchQuery ? `No projects found matching "${searchQuery}"` : "No saved projects yet."}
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

export default MyCodes;
