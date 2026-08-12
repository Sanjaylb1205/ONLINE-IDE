import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { 
  FiSend, FiUser, FiPlus, FiMessageSquare, FiTrash2, 
  FiMenu, FiX, FiEdit2, FiCopy, FiRefreshCw, FiSearch, FiStopCircle, FiMinimize2
} from "react-icons/fi";
import { BsStars } from "react-icons/bs";
import { BACKEND_API_URL, LOCAL_STORAGE_TOKEN_KEY } from "../utils/constants";
import Swal from "sweetalert2";

const SUGGESTED_PROMPTS = [
  "Explain this code",
  "Debug this error",
  "Optimize this code",
  "Write a function"
];

const FloatingAIAssistant = ({ isOpen, onClose }) => {
  const [conversations, setConversations] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentConvId, setCurrentConvId] = useState(null);
  
  const [aiProvider, setAiProvider] = useState(localStorage.getItem('ai_provider') || 'gemini');

  useEffect(() => {
    localStorage.setItem('ai_provider', aiProvider);
  }, [aiProvider]);

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  const messagesEndRef = useRef(null);
  const abortControllerRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isLoading, isOpen]);

  const getToken = () => localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);

  useEffect(() => {
    fetchConversations();
    // Cleanup abort controller on unmount
    return () => stopGenerating();
  }, []);

  useEffect(() => {
    if (currentConvId) {
      fetchMessages(currentConvId);
    } else {
      setMessages([]);
    }
  }, [currentConvId]);

  const fetchConversations = async () => {
    try {
      const token = getToken();
      if (!token) return;
      const res = await fetch(`${BACKEND_API_URL}/api/chat/conversations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
        if (data.length > 0 && !currentConvId) {
           setCurrentConvId(data[0]._id);
        }
      }
    } catch (err) {
      console.error("Failed to fetch conversations", err);
    }
  };

  const fetchMessages = async (convId) => {
    try {
      const token = getToken();
      if (!token) return;
      const res = await fetch(`${BACKEND_API_URL}/api/chat/conversations/${convId}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (err) {
      console.error("Failed to fetch messages", err);
    }
  };

  const handleNewChat = () => {
    stopGenerating();
    setCurrentConvId(null);
    setSidebarOpen(false);
  };

  const handleDeleteChat = async (e, convId) => {
    e.stopPropagation();
    try {
      const token = getToken();
      await fetch(`${BACKEND_API_URL}/api/chat/conversations/${convId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (currentConvId === convId) {
        setCurrentConvId(null);
      }
      fetchConversations();
    } catch (err) {
      console.error("Failed to delete", err);
    }
  };

  const handleRenameChat = async (e, convId, oldTitle) => {
    e.stopPropagation();
    const { value: newTitle } = await Swal.fire({
      title: 'Rename Conversation',
      input: 'text',
      inputValue: oldTitle,
      showCancelButton: true,
      inputValidator: (value) => {
        if (!value) return 'Title cannot be empty!';
      }
    });

    if (newTitle && newTitle !== oldTitle) {
      try {
        const token = getToken();
        await fetch(`${BACKEND_API_URL}/api/chat/conversations/${convId}`, {
          method: "PUT",
          headers: { 
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ title: newTitle })
        });
        fetchConversations();
      } catch (err) {
        console.error("Failed to rename", err);
      }
    }
  };

  const stopGenerating = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsLoading(false);
    }
  };

  const handleFastAction = (actionId, actionLabel) => {
    const langs = ["python", "javascript", "c", "cpp", "java", "csharp", "rust", "go", "typescript", "ruby", "swift", "mongodb", "sql", "dart", "kotlin", "verilog", "perl", "scala", "julia"];
    let lastLang = "";
    let lastCode = "";
    let lastOut = "";
    for (const lang of langs) {
       const code = sessionStorage.getItem(`__${lang}Code__`);
       if (code && code.trim().length > 0) {
         lastLang = lang;
         lastCode = code;
         lastOut = sessionStorage.getItem(`__${lang}Output__`) || "";
         break;
       }
    }
    
    let promptText = `Quick Action: ${actionLabel}\n\n`;
    if (lastLang && lastCode) {
       promptText += `Context from my editor (${lastLang}):\n\`\`\`${lastLang}\n${lastCode}\n\`\`\`\n\n`;
    }
    if (lastOut) {
       promptText += `Output:\n\`\`\`\n${lastOut}\n\`\`\`\n\n`;
    }
    promptText += `Please perform the ${actionLabel} action based on this context.`;
    handleSend(promptText);
  };

  const handleSend = async (customText = null) => {
    const textToSend = customText || input.trim();
    if (!textToSend || isLoading) return;

    const token = getToken();
    if (!token) {
       Swal.fire({ title: 'Not Logged In', text: 'You must be logged in to use the AI Assistant.', icon: 'error' });
       return;
    }

    const userMessage = { role: "user", content: textToSend, createdAt: new Date().toISOString() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    if (!customText) setInput("");
    setIsLoading(true);

    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch(`${BACKEND_API_URL}/api/chat/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ 
           conversationId: currentConvId,
           content: textToSend,
           provider: aiProvider
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        throw new Error("Network response was not ok");
      }

      setMessages(prev => [...prev, { role: "model", content: "", createdAt: new Date().toISOString() }]);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let streamedContent = "";

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          streamedContent += chunk;
          
          setMessages(prev => {
            const copy = [...prev];
            copy[copy.length - 1] = { ...copy[copy.length - 1], content: streamedContent };
            return copy;
          });
        }
      }

      if (!currentConvId) {
         fetchConversations();
      }

    } catch (error) {
      if (error.name === 'AbortError') {
        console.log('Generation stopped by user');
      } else {
        console.error("Chat error:", error);
        setMessages(prev => [...prev, { role: "model", content: "**Error:** Failed to connect to the AI Assistant. Please check your connection." }]);
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleRegenerate = () => {
    if (messages.length < 2 || isLoading) return;
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
    if (lastUserMsg) {
      const lastUserIndex = messages.lastIndexOf(lastUserMsg);
      setMessages(messages.slice(0, lastUserIndex));
      handleSend(lastUserMsg.content);
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const filteredConversations = conversations.filter(c => 
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-24 right-6 w-[calc(100%-48px)] md:w-full max-w-[420px] h-[calc(100vh-140px)] max-h-[800px] bg-white dark:bg-[#1a1f33] rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.3)] border border-gray-200 dark:border-white/10 z-50 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-300">
      
      {/* Sidebar Overlay inside widget */}
      {sidebarOpen && (
        <div className="absolute inset-0 z-20 flex bg-white dark:bg-[#1a1f33]">
          <div className="w-full flex flex-col">
            <div className="p-4 border-b border-gray-200 dark:border-white/5 flex flex-col space-y-3">
              <div className="flex justify-between items-center">
                <button 
                  onClick={handleNewChat}
                  className="flex-grow flex items-center justify-center space-x-2 bg-indigo-500 hover:bg-indigo-600 text-white p-2.5 rounded-xl transition shadow-sm font-medium"
                >
                  <FiPlus /> <span>New Chat</span>
                </button>
                <button onClick={() => setSidebarOpen(false)} className="ml-3 p-2 text-gray-500 hover:text-gray-800 dark:hover:text-white">
                  <FiX className="text-xl" />
                </button>
              </div>
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="text" 
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-gray-100 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 text-gray-800 dark:text-gray-200"
                />
              </div>
            </div>
            <div className="flex-grow overflow-y-auto p-3 space-y-1">
              {filteredConversations.length === 0 && (
                <p className="text-sm text-gray-500 text-center mt-4">
                  {searchQuery ? "No matches found" : "No recent chats"}
                </p>
              )}
              {filteredConversations.map(conv => (
                <div 
                  key={conv._id}
                  onClick={() => { setCurrentConvId(conv._id); setSidebarOpen(false); }}
                  className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer transition ${currentConvId === conv._id ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' : 'hover:bg-gray-100 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300'}`}
                >
                  <div className="flex items-center space-x-3 overflow-hidden">
                    <FiMessageSquare className="flex-shrink-0" />
                    <span className="truncate text-sm font-medium">{conv.title}</span>
                  </div>
                  <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={(e) => handleRenameChat(e, conv._id, conv.title)} className="p-1 text-gray-400 hover:text-indigo-500 transition">
                      <FiEdit2 className="text-xs" />
                    </button>
                    <button onClick={(e) => handleDeleteChat(e, conv._id)} className="p-1 text-gray-400 hover:text-red-500 transition">
                      <FiTrash2 className="text-xs" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-white/5 bg-white/60 dark:bg-[#1a1f33]/60 backdrop-blur-md z-10">
        <div className="flex items-center space-x-2">
          <button onClick={() => setSidebarOpen(true)} className="p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10 rounded-md transition">
            <FiMenu className="text-lg" />
          </button>
          <div className="flex items-center space-x-2">
            <BsStars className="text-indigo-500 text-xl" />
            <div>
              <h1 className="text-sm font-bold text-gray-900 dark:text-white leading-tight">AI Assistant</h1>
              <div className="flex items-center space-x-1">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                <span className="text-[10px] text-gray-500 dark:text-gray-400">Online</span>
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-1">
          <button onClick={handleNewChat} className="p-1.5 text-gray-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-md transition" title="New Chat">
            <FiRefreshCw className="text-sm" />
          </button>
          <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 rounded-md transition" title="Minimize">
            <FiX className="text-lg" />
          </button>
        </div>
      </div>

      {/* Chat History */}
      <div className="flex-grow overflow-y-auto p-4 space-y-5 bg-gray-50/50 dark:bg-black/10">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-4 animate-in fade-in duration-500 px-2">
            <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-500/20 rounded-full flex items-center justify-center text-indigo-500 mb-2">
              <BsStars className="text-3xl" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">Hi there! 👋</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">I'm your AI coding assistant.<br/>I can help you write, explain, debug, and optimize code in any language.</p>
            </div>
            
            <div className="grid grid-cols-2 gap-2 w-full mt-4">
              {SUGGESTED_PROMPTS.map((prompt, i) => (
                <button 
                  key={i}
                  onClick={() => handleSend(prompt)}
                  className="p-3 bg-white dark:bg-[#1a1f33] border border-gray-200 dark:border-white/5 hover:border-indigo-300 dark:hover:border-indigo-500/50 rounded-xl text-left text-xs font-medium text-indigo-600 dark:text-indigo-400 transition-all hover:shadow-sm flex flex-col space-y-1.5"
                >
                  <div className="flex items-center text-indigo-500 space-x-1">
                    {i === 0 && <FiMessageSquare className="shrink-0" />}
                    {i === 1 && <FiTrash2 className="shrink-0" />}
                    {i === 2 && <FiRefreshCw className="shrink-0" />}
                    {i === 3 && <FiEdit2 className="shrink-0" />}
                  </div>
                  <span>{prompt}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, index) => (
          <div key={index} className={`flex space-x-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            {msg.role === "model" && (
              <div className="flex-shrink-0 w-7 h-7 rounded-full bg-indigo-50 dark:bg-indigo-500/20 border border-indigo-100 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mt-1">
                <BsStars className="text-xs" />
              </div>
            )}
            
            <div className="flex flex-col space-y-1 max-w-[85%]">
              <div 
                className={`rounded-2xl p-3 shadow-sm text-sm ${
                  msg.role === "user" 
                    ? "bg-indigo-600 text-white rounded-tr-sm" 
                    : "bg-white dark:bg-[#252b43] text-gray-800 dark:text-gray-200 rounded-tl-sm border border-gray-100 dark:border-white/5"
                }`}
              >
                {msg.role === "user" ? (
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                ) : (
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <ReactMarkdown 
                      remarkPlugins={[remarkGfm]}
                      components={{
                        code({node, inline, className, children, ...props}) {
                          const match = /language-(\w+)/.exec(className || '');
                          const codeText = String(children).replace(/\n$/, '');
                          return !inline ? (
                            <div className="relative group bg-[#0f1222] rounded-xl my-2 overflow-hidden border border-white/10">
                              <div className="flex justify-between items-center px-3 py-1 bg-black/40 text-gray-400 text-[10px] border-b border-white/5">
                                <span>{match ? match[1] : 'code'}</span>
                                <button onClick={() => handleCopy(codeText)} className="hover:text-white transition flex items-center space-x-1">
                                  <FiCopy /> <span>Copy</span>
                                </button>
                              </div>
                              <div className="p-3 overflow-x-auto text-xs text-gray-300 font-mono">
                                <code className={className} {...props}>{children}</code>
                              </div>
                            </div>
                          ) : (
                            <code className="bg-[#0f1222] text-indigo-300 rounded px-1.5 py-0.5 text-xs font-mono" {...props}>
                              {children}
                            </code>
                          )
                        }
                      }}
                    >
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
              
              <div className={`flex items-center space-x-2 text-[10px] text-gray-400 px-1 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                {msg.createdAt && <span>{new Date(msg.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>}
                {msg.role === "user" && <span className="text-indigo-400 ml-1">✓✓</span>}
                
                {msg.role === "model" && !isLoading && (
                  <>
                    <button onClick={() => handleCopy(msg.content)} className="hover:text-indigo-500 transition ml-2" title="Copy answer">
                      <FiCopy />
                    </button>
                    {index === messages.length - 1 && (
                      <button onClick={handleRegenerate} className="hover:text-indigo-500 transition" title="Regenerate response">
                        <FiRefreshCw />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        ))}

        {isLoading && (!messages.length || messages[messages.length - 1].role === "user") && (
           <div className="flex space-x-3 justify-start">
             <div className="flex-shrink-0 w-7 h-7 rounded-full bg-indigo-50 dark:bg-indigo-500/20 border border-indigo-100 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mt-1">
               <BsStars className="text-xs" />
             </div>
             <div className="bg-white dark:bg-[#252b43] rounded-2xl rounded-tl-sm p-3 flex items-center space-x-1.5 border border-gray-100 dark:border-white/5 shadow-sm h-10">
               <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></div>
               <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
               <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: "0.4s" }}></div>
             </div>
           </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-3 bg-white dark:bg-[#1a1f33] border-t border-gray-200 dark:border-white/5 flex flex-col items-center z-10">
        
        {isLoading && (
          <button 
            onClick={stopGenerating}
            className="mb-2 flex items-center space-x-1 bg-white dark:bg-black/40 border border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-300 px-3 py-1 rounded-full text-xs hover:bg-gray-50 dark:hover:bg-white/5 transition shadow-sm"
          >
            <FiStopCircle /> <span>Stop generating</span>
          </button>
        )}

        <div className="relative flex items-center w-full">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask me anything about your code..."
            className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl pl-4 pr-12 py-3 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-gray-800 dark:text-white resize-none min-h-[44px] max-h-[120px] shadow-inner transition-all text-sm"
            rows="1"
          />
          <button
            onClick={() => handleSend(null)}
            disabled={!input.trim() || isLoading}
            className="absolute right-2 bottom-2 p-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 text-white rounded-lg transition-colors shadow-sm"
          >
            <FiSend className="text-sm" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default FloatingAIAssistant;
