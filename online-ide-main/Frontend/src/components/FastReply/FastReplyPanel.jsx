import React, { useState, useRef, useEffect } from 'react';
import { FiX, FiRefreshCw, FiStopCircle } from 'react-icons/fi';
import { BsStars } from 'react-icons/bs';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import ApplyChangesWidget from './ApplyChangesWidget';
import { BACKEND_API_URL, LOCAL_STORAGE_TOKEN_KEY } from "../../utils/constants";
import Swal from 'sweetalert2';

const FastReplyPanel = ({ isOpen, onClose, code, language, output, action, onApplyCode }) => {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [aiProvider, setAiProvider] = useState(localStorage.getItem('ai_provider') || 'gemini');
  const abortControllerRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('ai_provider', aiProvider);
  }, [aiProvider]);

  useEffect(() => {
    if (isOpen && action) {
      handleAction(action.id, action.label);
    }
  }, [action]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const stopGenerating = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsLoading(false);
    }
  };

  const handleAction = async (actionId, actionLabel) => {
    if (isLoading) return;

    const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
    if (!token) {
      Swal.fire('Not Logged In', 'Please login to use AI features.', 'warning');
      return;
    }

    setMessages([{ role: 'user', content: `Quick Action: ${actionLabel}` }]);
    setIsLoading(true);

    abortControllerRef.current = new AbortController();

    try {
      const res = await fetch(`${BACKEND_API_URL}/api/chat/quick-action`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          action: actionId,
          language,
          code,
          output,
          error: output && output.toLowerCase().includes('error') ? output : null,
          provider: aiProvider
        }),
        signal: abortControllerRef.current.signal
      });

      if (!res.ok) throw new Error("Failed to fetch fast reply");

      setMessages(prev => [...prev, { role: 'model', content: '' }]);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let buffer = '';

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          
          // Parse NDJSON lines
          const lines = buffer.split('\n');
          buffer = lines.pop(); // keep incomplete line in buffer

          let newContent = '';
          for (const line of lines) {
            if (line.trim()) {
              try {
                const parsed = JSON.parse(line);
                if (parsed.type === 'chunk') {
                  newContent += parsed.data;
                } else if (parsed.type === 'error') {
                  newContent += `\n**Error:** ${parsed.data}\n`;
                }
              } catch (e) {
                console.error("Failed to parse JSON stream", e, line);
              }
            }
          }

          if (newContent) {
            setMessages(prev => {
              const copy = [...prev];
              copy[copy.length - 1].content += newContent;
              return copy;
            });
          }
        }
      }

    } catch (err) {
      if (err.name === 'AbortError') {
        console.log("Stopped");
      } else {
        console.error(err);
        setMessages(prev => {
          const copy = [...prev];
          if (copy[copy.length - 1].role === 'model') {
            copy[copy.length - 1].content += "\n\n**Connection failed.**";
          }
          return copy;
        });
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="absolute inset-y-0 right-0 w-full md:w-[450px] bg-white dark:bg-[#15192b] border-l border-gray-200 dark:border-white/10 shadow-2xl flex flex-col z-50 transform transition-transform duration-300 translate-x-0">
      
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#1a1f33]">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-500 flex items-center justify-center">
            <BsStars />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-800 dark:text-white">AI Quick Action</h3>
            <p className="text-xs text-gray-500">Context: {language}</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <select
            value={aiProvider}
            onChange={(e) => setAiProvider(e.target.value)}
            className="bg-transparent text-xs text-gray-700 dark:text-gray-300 font-medium border border-gray-300 dark:border-gray-600 rounded px-1 py-1 outline-none focus:border-indigo-500"
          >
            <option value="gemini" className="bg-white dark:bg-gray-800">Gemini</option>
            <option value="deepseek" className="bg-white dark:bg-gray-800">DeepSeek</option>
            <option value="chatgpt" className="bg-white dark:bg-gray-800">ChatGPT</option>
          </select>
          <button onClick={onClose} className="p-2 text-gray-500 hover:text-gray-800 dark:hover:text-white transition rounded-full hover:bg-gray-200 dark:hover:bg-white/10">
            <FiX className="text-lg" />
          </button>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-grow overflow-y-auto p-4 space-y-4">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`max-w-[90%] rounded-2xl p-4 text-sm shadow-sm ${
              msg.role === 'user' 
                ? 'bg-indigo-500 text-white rounded-tr-none' 
                : 'bg-white dark:bg-[#1a1f33] border border-gray-200 dark:border-white/5 text-gray-800 dark:text-gray-200 rounded-tl-none'
            }`}>
              {msg.role === 'user' ? (
                <div className="font-medium">{msg.content}</div>
              ) : (
                <ReactMarkdown 
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code({node, inline, className, children, ...props}) {
                      const match = /language-(\w+)/.exec(className || '');
                      const codeText = String(children).replace(/\n$/, '');
                      return !inline ? (
                        <ApplyChangesWidget 
                          codeText={codeText} 
                          language={match ? match[1] : language} 
                          onApply={onApplyCode}
                        />
                      ) : (
                        <code className="bg-gray-100 dark:bg-black/40 text-indigo-500 dark:text-indigo-300 rounded px-1.5 py-0.5 text-xs font-mono" {...props}>
                          {children}
                        </code>
                      )
                    }
                  }}
                >
                  {msg.content}
                </ReactMarkdown>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex space-x-2 items-center text-gray-500 dark:text-gray-400 text-sm">
            <BsStars className="animate-spin text-indigo-500" />
            <span>Analyzing code...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Footer controls */}
      {isLoading && (
        <div className="p-3 border-t border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#1a1f33] flex justify-center">
          <button 
            onClick={stopGenerating}
            className="flex items-center space-x-2 px-4 py-2 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded-full text-sm transition"
          >
            <FiStopCircle /> <span>Stop generating</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default FastReplyPanel;
