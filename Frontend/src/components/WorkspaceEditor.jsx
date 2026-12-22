import { useState, useEffect, useRef, useCallback, useContext } from "react";
import { useParams } from "react-router-dom";
import FileExplorer from "./FileExplorer";
import EditorTabs from "./EditorTabs";
import MonacoEditor from "@monaco-editor/react";
import { SettingsContext } from "../context/SettingsContext";
import { apiFetch } from "../utils/apifetch";
import {
  SESSION_STORAGE_SHARELINKS_KEY,
  LOCAL_STORAGE_TOKEN_KEY,
  LOCAL_STORAGE_USERNAME_KEY,
  GENAI_API_URL,
  TEMP_SHARE_API_URL,
  BACKEND_API_URL,
  MAX_SIZE,
  getPublicShareUrl,
  PUBLIC_APP_URL,
  isPlaceholderDomain,
} from "../utils/constants";
import { useNavigate } from "react-router-dom";
import {
  FaSpinner,
  FaPlay,
  FaDownload,
  FaCopy,
  FaWrench,
} from "react-icons/fa6";
import { FaMagic, FaTrashAlt, FaShare, FaStop, FaSave } from "react-icons/fa";
import { BiTerminal } from "react-icons/bi";
import { GiBrain } from "react-icons/gi";
import { getSwal } from "../utils/swal";
import debounce from "lodash/debounce";
import FastReplyChips from "./FastReply/FastReplyChips";
import FastReplyPanel from "./FastReply/FastReplyPanel";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";
import { cleanMarkdownFences } from "../utils/cleanCode";
import { getLanguageConfig, normalizeLanguageId, getLanguageDisplayName, getMonacoLanguageId } from "../utils/languages";
import { showShareSuccessModal } from "../utils/shareModal";
const WorkspaceEditor = ({ isDarkMode }) => {
  const { id: projectId } = useParams();
  const [project, setProject] = useState(null);
  const [files, setFiles] = useState([]);
  const [openFiles, setOpenFiles] = useState([]);
  const [activeFileId, setActiveFileId] = useState(null);

  const language = project?.language || "javascript";
  const codeStorageKey = `__project_${projectId || "default"}_Code__`;
  const outputStorageKey = `__project_${projectId || "default"}_Output__`;
  const inputStorageKey = `__project_${projectId || "default"}_Input__`;
  
  const { settings } = useContext(SettingsContext);

  const [code, setCode] = useState(
    sessionStorage.getItem(codeStorageKey) || ""
  );
  
  const [inputCode, setInputCode] = useState(
    sessionStorage.getItem(inputStorageKey) || ""
  );
  const [showInputPanel, setShowInputPanel] = useState(
    Boolean(sessionStorage.getItem(inputStorageKey))
  );

  const [isFastReplyOpen, setIsFastReplyOpen] = useState(false);
  const [selectedFastAction, setSelectedFastAction] = useState(null);
  const [codeSnapshot, setCodeSnapshot] = useState(null);
  const [showWebPreview, setShowWebPreview] = useState(false);

  const handleFastActionClick = (actionId, actionLabel) => {
    setSelectedFastAction({ id: actionId, label: actionLabel });
    setIsFastReplyOpen(true);
  };

  const handleApplyCode = (newCode) => {
    setCodeSnapshot(code);
    setCode(newCode);
    setIsFastReplyOpen(false);
  };
  const [output, setOutput] = useState(
    sessionStorage.getItem(outputStorageKey) ||
      "Run your code to see output here..."
  );
  const [deviceType, setDeviceType] = useState("pc");
  const [cpyBtnState, setCpyBtnState] = useState("Copy");
  const [timeoutId, setTimeoutId] = useState(null);
  const [loadingActionRun, setLoadingActionRun] = useState(null);
  const [loadingActionGen, setLoadingActionGen] = useState(null);
  const [loadingActionRefactor, setLoadingActionRefactor] = useState(null);
  const [loadingActionSave, setLoadingActionSave] = useState(null);
  const [isGenerateBtnPressed, setisGenerateBtnPressed] = useState(false);
  const [isRefactorBtnPressed, setisRefactorBtnPressed] = useState(false);
  const [isDownloadBtnPressed, setisDownloadBtnPressed] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isEditorReadOnly, setIsEditorReadOnly] = useState(false);

  const terminalRef = useRef(null);
  const editorRef = useRef(null);
  const abortControllerRef = useRef(null);
  const xtermRef = useRef(null);
  const xtermInstanceRef = useRef(null);
  const wsRef = useRef(null);
  const inputBufferRef = useRef("");
  const execTimeoutRef = useRef(null);
  const isRunningRef = useRef(false);

  const navigate = useNavigate();

  const fontSizeMap = {
    pc: 16,
    tablet: 14,
    mobile: 12,
  };

  const capFirst = (str) => {
    if (!str) return "";
    return str.charAt(0).toUpperCase() + str.slice(1);
  };

  useEffect(() => {
    sessionStorage.setItem(codeStorageKey, code);
  }, [code, codeStorageKey]);

  useEffect(() => {
    sessionStorage.setItem(outputStorageKey, output);
  }, [output, outputStorageKey]);

  useEffect(() => {
    const formattedTitle = title
      ? title.length > 30
        ? `${capFirst(title.slice(0, 30))}...${title.slice(-3)}`
        : capFirst(title)
      : "";

    const formattedLanguage = capFirst(language);

    const pageTitle = formattedTitle
      ? `${formattedTitle} - ${formattedLanguage}`
      : formattedLanguage;

    document.title = `${pageTitle} Editor - Online IDE`;
  }, [title, language]);

  useEffect(() => {
    if (
      !sessionStorage.getItem(codeStorageKey) &&
      typeof defaultCode === "function"
    ) {
      defaultCode().then((resolvedCode) => {
        setCode(resolvedCode);
      });
    } else if (
      typeof defaultCode === "string" &&
      !sessionStorage.getItem(codeStorageKey)
    ) {
      setCode(defaultCode);
    }
  }, [defaultCode, codeStorageKey]);

  useEffect(() => {
    const savedCode = sessionStorage.getItem(codeStorageKey);
    const savedOutput = sessionStorage.getItem(outputStorageKey);
    const savedInput = sessionStorage.getItem(inputStorageKey);

    if (savedCode) {
      setCode(savedCode);
    } else if (defaultCode) {
      setCode(typeof defaultCode === "string" ? defaultCode : "");
    } else {
      setCode("");
    }

    if (
      savedOutput &&
      savedOutput.trim().length > 0 &&
      savedOutput !== "Run your code to see output here..."
    ) {
      setOutput(savedOutput);
    } else {
      setOutput("Run your code to see output here...");
    }

    if (savedInput) {
      setInputCode(savedInput);
    } else {
      setInputCode("");
    }
    
    setShowWebPreview(false);

    const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
    if (token) {
      setIsLoggedIn(true);
    }

    const handleResize = () => {
      const width = window.innerWidth;
      if (width > 1024) {
        setDeviceType("pc");
      } else if (width <= 1024 && width > 768) {
        setDeviceType("tablet");
      } else {
        setDeviceType("mobile");
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, [language]);

  const debouncedSaveToStorage = useCallback(
    debounce((currentCode, currentOutput, currentInput, codeKey, outputKey, inputKey) => {
      if (
        currentCode !== sessionStorage.getItem(codeKey) ||
        currentCode === ""
      ) {
        sessionStorage.setItem(codeKey, currentCode);
      }
      if (
        currentOutput !== sessionStorage.getItem(outputKey) ||
        currentOutput === ""
      ) {
        sessionStorage.setItem(outputKey, currentOutput);
      }
      if (
        currentInput !== sessionStorage.getItem(inputKey) ||
        currentInput === ""
      ) {
        sessionStorage.setItem(inputKey, currentInput);
      }
    }, 500),
    []
  );

  useEffect(() => {
    debouncedSaveToStorage(code, output, inputCode, codeStorageKey, outputStorageKey, inputStorageKey);

    return () => debouncedSaveToStorage.cancel();
  }, [code, output, inputCode, codeStorageKey, outputStorageKey, inputStorageKey, debouncedSaveToStorage]);

  useEffect(() => {
    if (showWebPreview) return; // Don't init xterm for HTML/CSS

    const initTerminal = () => {
        if (!xtermRef.current) {
            // Might not be in DOM yet, retry shortly
            setTimeout(initTerminal, 50);
            return;
        }

        if (!xtermInstanceRef.current) {
            const term = new Terminal({
                cursorBlink: true,
                theme: {
                    background: '#262636',
                    foreground: '#24a944',
                },
                fontFamily: 'monospace',
                fontSize: 14
            });
            const fitAddon = new FitAddon();
            term.loadAddon(fitAddon);
            
            term.onData(data => {
                if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                    if (data === '\r' || data === '\n') {
                        term.write('\r\n');
                        const toSend = (inputBufferRef.current || "") + '\n';
                        wsRef.current.send(JSON.stringify({ type: 'stdin', data: toSend }));
                        inputBufferRef.current = "";
                    } else if (data === '\u007f' || data === '\b') { // Backspace
                        if (inputBufferRef.current.length > 0) {
                            inputBufferRef.current = inputBufferRef.current.slice(0, -1);
                            term.write('\b \b');
                        }
                    } else if (data.length > 1 && (data.includes('\r') || data.includes('\n'))) {
                        const normalized = data.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
                        term.write(data.replace(/\n/g, '\r\n'));
                        wsRef.current.send(JSON.stringify({ type: 'stdin', data: (inputBufferRef.current || "") + normalized }));
                        inputBufferRef.current = "";
                    } else {
                        inputBufferRef.current += data;
                        term.write(data);
                    }
                }
            });

            xtermInstanceRef.current = { terminal: term, fitAddon };
        }
        
        // Always attempt to open on the current ref if it changed
        const term = xtermInstanceRef.current.terminal;
        const fitAddon = xtermInstanceRef.current.fitAddon;
        
        if (term.element && term.element.parentElement === xtermRef.current) {
            // Already mounted
        } else {
            term.open(xtermRef.current);
            setTimeout(() => {
               try { fitAddon.fit(); } catch(e) {}
            }, 100);
        }
    };

    initTerminal();
  }, [showWebPreview]);

  const runCode = async () => {
    const activeCode = (editorRef.current ? editorRef.current.getValue() : code) || "";
    if (activeCode.trim().length === 0) return;
    if (loadingActionRun === "run" || isRunningRef.current) return;

    const activeInput = (inputCode !== undefined && inputCode !== null && inputCode !== "")
      ? inputCode
      : (sessionStorage.getItem(inputStorageKey) || "");

    const Swal = await getSwal();

    if (activeCode.length > MAX_SIZE) {
      return Swal.fire({
        title: "Error",
        text: `The ${
          language.charAt(0).toUpperCase() + language.slice(1)
        } code exceeds the maximum allowed size of 5 MB.`,
        icon: "error",
        confirmButtonText: "OK",
      });
    }

    if (language === "html" || language === "css") {
      setShowWebPreview(true);
      return;
    }

    isRunningRef.current = true;
    abortControllerRef.current = new AbortController();
    setIsEditorReadOnly(true);
    setLoadingActionRun("run");
    setisDownloadBtnPressed(true);
    setOutput("");

    if (execTimeoutRef.current) {
      clearTimeout(execTimeoutRef.current);
      execTimeoutRef.current = null;
    }

    if (xtermInstanceRef.current) {
      xtermInstanceRef.current.terminal.clear();
      xtermInstanceRef.current.terminal.write(`\x1b[32m$ Running ${language} code...\x1b[0m\r\n`);
      try { xtermInstanceRef.current.terminal.focus(); } catch (e) {}
    }

    const baseWsUrl = BACKEND_API_URL.replace(/^http:\/\//i, 'ws://').replace(/^https:\/\//i, 'wss://');
    const finalWsUrl = `${baseWsUrl}/execute`;

    let hasReceivedStdout = false;
    let hasReceivedStderr = false;
    let executionFinished = false;
    let fallbackStarted = false;

    const finalizeRun = () => {
      if (execTimeoutRef.current) {
        clearTimeout(execTimeoutRef.current);
        execTimeoutRef.current = null;
      }
      isRunningRef.current = false;
      setIsEditorReadOnly(false);
      setLoadingActionRun(null);
      setisDownloadBtnPressed(false);
    };

    const runHttpFallback = async () => {
      if (executionFinished || fallbackStarted) return;
      fallbackStarted = true;
      executionFinished = true;
      if (execTimeoutRef.current) {
        clearTimeout(execTimeoutRef.current);
        execTimeoutRef.current = null;
      }
      try {
        if (xtermInstanceRef.current) {
          xtermInstanceRef.current.terminal.write(`\x1b[33m[Connecting via HTTP execution fallback...]\x1b[0m\r\n`);
        }
        const res = await apiFetch(`${BACKEND_API_URL}/api/execute`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: abortControllerRef.current?.signal,
          body: JSON.stringify({
            language,
            code: activeCode,
            stdin: activeInput
          })
        });

        let data = null;
        try {
          data = await res.json();
        } catch (_) {
          data = null;
        }

        if (!res.ok) {
          const errMsg = data?.error || data?.stderr || `Server returned HTTP ${res.status}`;
          if (xtermInstanceRef.current) {
            xtermInstanceRef.current.terminal.write(`\r\n\x1b[31m[Execution error: ${errMsg}]\x1b[0m\r\n`);
          }
          setOutput(errMsg);
          return;
        }

        if (!data) {
          throw new Error("Execution service returned an invalid response.");
        }

        if (xtermInstanceRef.current) {
          const term = xtermInstanceRef.current.terminal;
          if (data.stdout) {
            term.write(`${data.stdout.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n')}`);
            if (!data.stdout.endsWith('\n')) term.write('\r\n');
          }
          if (data.stderr) {
            term.write(`\x1b[31m${data.stderr.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n')}\x1b[0m`);
            if (!data.stderr.endsWith('\n')) term.write('\r\n');
          } else if (data.compile_output) {
            term.write(`\x1b[31m${data.compile_output.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n')}\x1b[0m`);
            if (!data.compile_output.endsWith('\n')) term.write('\r\n');
          }
          const exitCode = data.exit_code !== undefined && data.exit_code !== null ? data.exit_code : (data.code !== undefined ? data.code : 0);
          if (!data.stdout && !data.stderr && !data.compile_output && exitCode === 0) {
            term.write(`\x1b[90m(Program executed successfully with no output)\x1b[0m\r\n`);
          }
          const statusText = data.status && data.status !== 'Accepted' && data.status !== 'Completed' ? ` [${data.status}]` : '';
          const timeText = data.execution_time ? ` in ${data.execution_time}s` : '';
          const memText = data.memory ? ` | Memory: ${Math.round(data.memory)}KB` : '';
          const exitColor = exitCode === 0 ? '\x1b[32m' : '\x1b[33m';
          term.write(`\r\n${exitColor}[Process exited with code ${exitCode}${statusText}${timeText}${memText}]\x1b[0m\r\n`);
        }
        setOutput(data.output || data.stdout || data.stderr || "");
        if (isLoggedIn) {
          try { await getRunCodeCount(language); } catch (_) {}
        }
      } catch (httpErr) {
        if (httpErr.name === "AbortError") return;
        if (xtermInstanceRef.current) {
          xtermInstanceRef.current.terminal.write(`\r\n\x1b[31m[Execution error: ${httpErr.message}]\x1b[0m\r\n`);
        }
        setOutput(`Execution error: ${httpErr.message}`);
      } finally {
        finalizeRun();
      }
    };

    let ws = null;
    try {
      ws = new WebSocket(finalWsUrl);
    } catch (_) {
      runHttpFallback();
      return;
    }
    wsRef.current = ws;
    inputBufferRef.current = "";

    execTimeoutRef.current = setTimeout(() => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        try { ws.send(JSON.stringify({ type: 'stop' })); } catch (_) {}
        try { ws.close(); } catch (_) {}
      }
      if (!executionFinished) {
        executionFinished = true;
        if (xtermInstanceRef.current) {
          xtermInstanceRef.current.terminal.write(`\r\n\x1b[31m[Execution timed out (40s)]\x1b[0m\r\n`);
        }
        finalizeRun();
      }
    }, 40000);

    ws.onopen = () => {
      ws.send(JSON.stringify({
        type: 'start',
        language: language,
        code: activeCode,
        stdin: activeInput
      }));
    };

    ws.onmessage = async (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch (_) {
        return;
      }
      if (!xtermInstanceRef.current) return;
      const term = xtermInstanceRef.current.terminal;

      if (msg.type === 'stdout' || msg.type === 'stderr') {
        if (msg.type === 'stdout') hasReceivedStdout = true;
        if (msg.type === 'stderr') hasReceivedStderr = true;
        let dataToFormat = String(msg.data || '').replace(/\r\n/g, '\n').replace(/\n/g, '\r\n');

        if (msg.type === 'stderr') {
          dataToFormat = `\x1b[31m${dataToFormat}\x1b[0m`;
        }

        term.write(dataToFormat);
        setOutput(prev => prev + msg.data);
      } else if (msg.type === 'exit') {
        executionFinished = true;
        if (execTimeoutRef.current) {
          clearTimeout(execTimeoutRef.current);
          execTimeoutRef.current = null;
        }

        const exitCode = msg.code !== undefined && msg.code !== null ? msg.code : 0;
        if (exitCode === 0 && !hasReceivedStdout && !hasReceivedStderr) {
          term.write(`\x1b[90m(Program executed successfully with no output)\x1b[0m\r\n`);
        }

        const statusText = msg.status && msg.status !== 'Accepted' && msg.status !== 'Completed' ? ` [${msg.status}]` : '';
        const timeText = msg.time ? ` in ${msg.time}s` : '';
        const memText = msg.memory ? ` | Memory: ${Math.round(msg.memory)}KB` : '';
        const exitColor = exitCode === 0 ? '\x1b[32m' : '\x1b[33m';
        term.write(`\r\n${exitColor}[Process exited with code ${exitCode}${statusText}${timeText}${memText}]\x1b[0m\r\n`);

        finalizeRun();

        if (isLoggedIn) {
          try { await getRunCodeCount(language); } catch (_) {}
        }
      }
    };

    ws.onerror = () => {
      if (!executionFinished && !hasReceivedStdout && !hasReceivedStderr) {
        runHttpFallback();
      }
    };

    ws.onclose = () => {
      if (!executionFinished && !fallbackStarted && !hasReceivedStdout && !hasReceivedStderr) {
        runHttpFallback();
        return;
      }
      if (!executionFinished) {
        executionFinished = true;
        finalizeRun();
      }
    };
  };

  const clearAll = async () => {
    const currentCode = (editorRef.current ? editorRef.current.getValue() : code) || "";
    if (currentCode.trim().length > 0 || (output && output !== "Run your code to see output here...")) {
      const Swal = await getSwal();
      const result = await Swal.fire({
        title: "Are you sure?",
        text: "This will clear all your code and output.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#ef4444",
        cancelButtonColor: "#3b82f6",
        confirmButtonText: "Yes, clear it!"
      });
      if (!result.isConfirmed) return;
    }
    setCode("");
    if (editorRef.current) {
      editorRef.current.setValue("");
    }
    if (xtermInstanceRef.current && xtermInstanceRef.current.terminal) {
      xtermInstanceRef.current.terminal.clear();
      xtermInstanceRef.current.terminal.write("\x1b[33m[Cleared]\x1b[0m\r\n");
    }
    setOutput("Run your code to see output here...");
    sessionStorage.removeItem(codeStorageKey);
    sessionStorage.removeItem(outputStorageKey);
  };

  const stopExecution = () => {
    if (execTimeoutRef.current) {
      clearTimeout(execTimeoutRef.current);
      execTimeoutRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'stop' }));
        }
        wsRef.current.close();
      } catch (e) {
        console.error("Error closing WebSocket:", e);
      }
    }
    if (xtermInstanceRef.current && xtermInstanceRef.current.terminal) {
      xtermInstanceRef.current.terminal.write("\r\n\x1b[31m[Execution stopped by user]\x1b[0m\r\n");
    }
    isRunningRef.current = false;
    setLoadingActionRun(null);
    setisDownloadBtnPressed(false);
    setIsEditorReadOnly(false);
  };

  const handleCopy = async () => {
    const content = (editorRef.current ? editorRef.current.getValue() : code) || sessionStorage.getItem(codeStorageKey) || "";

    if (!content || content.trim().length === 0) return;

    try {
      let copied = false;
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(content);
          copied = true;
        } catch (_) {}
      }
      if (!copied) {
        const textArea = document.createElement("textarea");
        textArea.value = content;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        textArea.remove();
        copied = true;
      }

      if (editorRef.current && editorRef.current.getModel()) {
        const lastLineNumber = editorRef.current.getModel().getLineCount();
        editorRef.current.revealLine(lastLineNumber);
        editorRef.current.setSelection({
          startLineNumber: 1,
          startColumn: 1,
          endLineNumber: lastLineNumber,
          endColumn: editorRef.current
            .getModel()
            .getLineMaxColumn(lastLineNumber),
        });
      }

      setCpyBtnState("Copied!");
    } catch (err) {
      console.error(err);
      const Swal = await getSwal();

      Swal.fire({
        title: "Failed to copy",
        text: `Could not copy the ${language} code to clipboard.`,
        icon: "error",
      });
    }

    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    const newTimeoutId = setTimeout(() => {
      setCpyBtnState("Copy");
    }, 1500);

    setTimeoutId(newTimeoutId);
  };

  const generateCodeMain = async () => {
    if (!isLoggedIn) {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      if (!token) {
        navigate("/login");
        return;
      }
    }

    if (!language) return;
    const targetLangId = normalizeLanguageId(language);
    const targetLangName = getLanguageDisplayName(language);

    const activeCode = (editorRef.current ? editorRef.current.getValue() : code) || "";

    const Swal = await getSwal();

    const { value: result } = await Swal.fire({
      title: "Generate Code",
      html: `
      <textarea id="swal-input1" class="swal2-textarea !w-[82%]" placeholder="e.g., simple calculator"></textarea>
      <label class="flex justify-center mt-3 cursor-pointer select-none">
        <input type="checkbox" id="improvePrompt" class="mr-2"> Improve Prompt
      </label>
    `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "Generate",
      cancelButtonText: "Cancel",
      preConfirm: () => {
        const promptInput = document.getElementById("swal-input1");
        const prompt = promptInput ? promptInput.value.trim() : "";
        const improve = document.getElementById("improvePrompt")?.checked || false;
        if (!prompt) {
          Swal.showValidationMessage(
            "This field is mandatory! Please enter a prompt."
          );
          return;
        }
        return { prompt, improve };
      },
      didOpen: () => {
        const modal = Swal.getPopup();
        const checkbox = modal.querySelector("#improvePrompt");
        const confirmBtn = modal.querySelector(".swal2-confirm");

        if (checkbox && confirmBtn) {
          checkbox.addEventListener("change", () => {
            confirmBtn.textContent = checkbox.checked ? "Improve" : "Generate";
          });
        }

        modal.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && e.ctrlKey) {
            e.preventDefault();
            Swal.clickConfirm();
          }
        });
      },
      allowOutsideClick: false,
    });

    if (!result) return;

    // Step 16: Existing Code Protection
    if (activeCode.trim().length > 0) {
      const confirmResult = await Swal.fire({
        title: "Replace existing code?",
        text: "The generated code will replace the current editor content.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Replace",
        cancelButtonText: "Cancel",
        confirmButtonColor: "#3085d6",
        cancelButtonColor: "#d33",
      });
      if (!confirmResult.isConfirmed) {
        return;
      }
    }

    let finalPrompt = result.prompt;

    // Step 13: Optional Improve Prompt
    if (result.improve) {
      Swal.fire({
        title: "Improving Prompt...",
        html: `Generating suggestions for ${targetLangName}...`,
        allowOutsideClick: false,
        didOpen: () => {
          Swal.showLoading();
        },
      });

      try {
        const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
        const headers = {
          "Content-Type": "application/json",
        };
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }

        const response = await apiFetch(`${GENAI_API_URL}/improve-prompt`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            topic: finalPrompt,
            language: targetLangId,
          }),
        });

        if (response.ok) {
          const json = await response.json();
          if (json.prompts && Object.keys(json.prompts).length > 0) {
            const prompts = Object.values(json.prompts);
            const selectedPrompt = await new Promise((resolve) => {
              const promptsHtml = prompts
                .map(
                  (prompt, index) => `
                <div class="flex items-center justify-between border border-gray-200 dark:border-gray-700 p-[10px] rounded-md mb-[10px]">
                  <p class="flex-grow select-text text-left m-0">${prompt}</p>
                  <button class="swal2-confirm swal2-styled select-prompt-btn ml-[15px] py-[10px] px-[12px]" data-index="${index}" title="Select this prompt">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  </button>
                </div>
              `
                )
                .join("");

              Swal.fire({
                title: `Select an Improved ${targetLangName} Prompt`,
                html: `<div>${promptsHtml}</div>`,
                showConfirmButton: false,
                showCancelButton: true,
                allowOutsideClick: false,
                cancelButtonText: "Cancel",
                didOpen: () => {
                  const promptButtons =
                    document.querySelectorAll(".select-prompt-btn");
                  promptButtons.forEach((button) => {
                    button.addEventListener("click", () => {
                      const index = button.getAttribute("data-index");
                      if (index !== null) {
                        resolve(prompts[parseInt(index, 10)]);
                        Swal.close();
                      }
                    });
                  });
                },
              }).then((res) => {
                if (res.dismiss) {
                  resolve(null);
                }
              });
            });

            if (selectedPrompt) {
              finalPrompt = selectedPrompt;
            }
          }
        }
      } catch (err) {
        console.warn("Improve prompt failed, falling back to original prompt:", err);
      }
    }

    setLoadingActionGen("thinking");
    setIsEditorReadOnly(true);
    setisGenerateBtnPressed(true);

    try {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      const headers = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      if (activeCode.trim().length > 0) {
        setCodeSnapshot(activeCode);
      }

      const langConfig = getLanguageConfig(targetLangId || language);

      const requestPayload = {
        prompt: finalPrompt,
        problem_description: finalPrompt,
        language: langConfig.id,
        selectedLanguage: langConfig.name,
        languageId: langConfig.id,
        monacoId: langConfig.monacoId,
        fileExtension: langConfig.extension,
        executionProvider: langConfig.executionProvider,
        runtime: langConfig.runtime,
        compilerInfo: langConfig.compilerInfo,
        inputRequirements: langConfig.stdinSupported,
        currentCode: activeCode.trim() ? activeCode : undefined,
        code: activeCode.trim() ? activeCode : undefined,
        improvePrompt: Boolean(result.improve),
        validateAndRepair: true,
        stream: false,
      };

      const response = await apiFetch(`${GENAI_API_URL}/generate_code`, {
        method: "POST",
        headers: {
          ...headers,
          Accept: "application/json",
        },
        body: JSON.stringify(requestPayload),
      });

      if (!response.ok) {
        let errMessage = "Failed to generate code.";
        try {
          const errJson = await response.json();
          if (errJson?.error) errMessage = errJson.error;
        } catch (_) {}
        throw new Error(errMessage);
      }

      const contentType = response.headers.get("content-type") || "";
      let finalGeneratedCode = "";
      let isRepaired = false;
      let isValidated = false;

      if (contentType.includes("application/json")) {
        const json = await response.json();
        if (!json.success && json.error) {
          throw new Error(json.error);
        }
        finalGeneratedCode = cleanMarkdownFences(json.code || "").trim();
        isRepaired = Boolean(json.repaired);
        isValidated = Boolean(json.validated);
      } else {
        const text = await response.text();
        finalGeneratedCode = cleanMarkdownFences(text).trim();
      }

      if (!finalGeneratedCode) {
        Swal.fire({
          icon: "warning",
          text: "No code was generated. Please try again.",
          timer: 5000,
        });
      } else {
        setCode(finalGeneratedCode);
        if (editorRef.current) {
          editorRef.current.setValue(finalGeneratedCode);
          const model = editorRef.current.getModel();
          const lineCount = model?.getLineCount?.();
          if (lineCount) {
            editorRef.current.revealLineInCenter(lineCount);
          }
        }

        if (isRepaired) {
          Swal.fire({
            icon: "info",
            title: "Code Generated & Auto-Repaired",
            text: `Initial compiler error was detected and automatically resolved for ${langConfig.name}.`,
            timer: 3500,
          });
        } else if (isValidated) {
          Swal.fire({
            icon: "success",
            title: "Code Generated & Validated",
            text: `Successfully validated ${langConfig.name} code with ${langConfig.runtime} execution engine.`,
            timer: 2000,
          });
        }
      }

      if (isLoggedIn) {
        await getGenerateCodeCount();
      }
    } catch (error) {
      Swal.fire("Error", error.message || "Failed to generate code.", "error");
    } finally {
      setLoadingActionGen(null);
      setIsEditorReadOnly(false);
      setisGenerateBtnPressed(false);
    }
  };

  const refactorCode = async () => {
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }

    if (code.trim().length === 0 || !language) return;

    const Swal = await getSwal();

    if (code.trim().length > MAX_SIZE) {
      return Swal.fire({
        title: "Error",
        text: `The ${
          language.charAt(0).toUpperCase() + language.slice(1)
        } code exceeds the maximum allowed size of 500 KB.`,
        icon: "error",
        confirmButtonText: "OK",
      });
    }

    const { value: prompt, isConfirmed } = await Swal.fire({
      title: "Refactor Code",
      input: "textarea",
      inputLabel: "Suggestions to improve the code (optional)",
      inputPlaceholder: "e.g., remove comments, optimize loop, etc.",
      confirmButtonText: "Refactor",
      showCancelButton: true,
      allowOutsideClick: false,
      footer:
        '<p class="text-center text-sm text-red-500 dark:text-red-300">Suggestions help improve results, <span class="font-bold">but are optional</span>.</p>',
      didOpen: () => {
        const modal = Swal.getPopup();
        modal.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && e.ctrlKey) {
            e.preventDefault();
            Swal.clickConfirm();
          }
        });
      },
    });

    if (!isConfirmed) {
      return;
    }

    setLoadingActionRefactor("thinking");

    try {
      setIsEditorReadOnly(true);
      setisRefactorBtnPressed(true);

      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);

      if (!token) {
        return;
      }

      const response = await apiFetch(`${GENAI_API_URL}/refactor_code`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          problem_description: prompt.trim() || null,
          language,
          code,
          output,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error("Failed to refactor code.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let refactorCode = "";
      let isPrevCode = false;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        if (!isPrevCode) {
          setCode("");
          setLoadingActionRefactor("refactor");
          isPrevCode = true;
        }

        let chunk = decoder.decode(value, { stream: true });
        
        // Strip markdown backticks to prevent AI hallucinations polluting the editor
        chunk = chunk.replace(/```([a-z0-9+#]*\n)?/gi, "").replace(/```/g, "");

        refactorCode += chunk;

        setCode((prev) => {
          const updatedCode = prev + chunk;

          setTimeout(() => {
            const editor = editorRef.current;
            const model = editor?.getModel();
            const lineCount = model?.getLineCount?.();

            if (lineCount) {
              editor.revealLineInCenter(lineCount);
            }
          }, 0);

          return updatedCode;
        });
      }

      if (!refactorCode.trim()) {
        Swal.fire({
          icon: "warning",
          text: "No code was refactored. Please try again.",
          timer: 5000,
        });
      }
      if (isLoggedIn) {
        await getRefactorCodeCount();
      }
    } catch (error) {
      Swal.fire("Error", "Failed to refactor code.", "error");
    } finally {
      setLoadingActionRefactor(null);
      setIsEditorReadOnly(false);
      setisRefactorBtnPressed(false);
    }
  };

  const shareLink = async () => {
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }

    const Swal = await getSwal();
    const { default: ShareLinkModal } = await import(
      "../utils/ShareLinkModal.js"
    );

    if (!code || !language) {
      Swal.fire({
        icon: "error",
        title: "Missing Information",
        text: "Please provide both code and language before uploading.",
      });
      return;
    }

    if (code.trim().length > MAX_SIZE) {
      return Swal.fire({
        title: "Error",
        text: `The ${
          language.charAt(0).toUpperCase() + language.slice(1)
        } code exceeds the maximum allowed size of 500 KB.`,
        icon: "error",
        confirmButtonText: "OK",
      });
    }

    const defaultTitle = `${language}-untitled-${Math.random()
      .toString(36)
      .substring(2, 7)}`;

    const { isDismissed } = await Swal.fire({
      title: "Create Share link",
      html: ShareLinkModal(
        defaultTitle.charAt(0).toUpperCase() + defaultTitle.slice(1)
      ),
      showCancelButton: true,
      allowOutsideClick: false,
      footer: `<p class="text-center text-sm text-red-500 dark:text-red-300">You can delete shared links at any time from <span class="font-bold">Homepage</span>.</p>`,
      didOpen: () => {
        const modal = Swal.getPopup();
        modal.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            Swal.clickConfirm();
          }
        });
      },
    });

    if (isDismissed) {
      return;
    }

    const title = document.getElementById("titleInput").value;
    const expiryTime =
      parseInt(
        document.querySelector('input[name="expiryTime"]:checked').value
      ) || 10;

    const finalTitle =
      title.slice(0, 60) ||
      defaultTitle.charAt(0).toUpperCase() + defaultTitle.slice(1);

    Swal.fire({
      title: "Generating...",
      text: "Please wait while your share link is being generated.",
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    try {
      const currentCode = (editorRef.current ? editorRef.current.getValue() : code) || "";
      const normalizedLang = normalizeLanguageId(language);
      const load = JSON.stringify({
        language: normalizedLang,
        code: currentCode,
        title: finalTitle.trim(),
        expiryTime,
      });

      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);

      if (!token) {
        Swal.fire({
          icon: "error",
          title: "Not Logged In",
          text: "Please log in to share code.",
        });
        return;
      }

      const response = await apiFetch(
        `${TEMP_SHARE_API_URL}/temp-file-upload`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: load,
        }
      );

      if (!response.ok) {
        let errText = "Failed to upload the code";
        try {
          const errData = await response.json();
          errText = errData.error || errData.message || errText;
        } catch (_) {}
        throw new Error(errText);
      }

      const data = await response.json();

      if (response.ok && (data?.fileUrl || data?.shareId)) {
        const shareId = data?.shareId || (data.fileUrl || "").split("/").filter(Boolean).pop();
        const returnedUrl = data?.shareUrl;
        const shareableLink =
          (PUBLIC_APP_URL && !isPlaceholderDomain(PUBLIC_APP_URL))
            ? getPublicShareUrl(shareId)
            : (returnedUrl && !returnedUrl.toLowerCase().includes("your-production-domain") && !returnedUrl.includes("localhost")
                ? returnedUrl
                : getPublicShareUrl(shareId));

        if (isLoggedIn) {
          try {
            await saveSharedLinkCount(shareId, finalTitle, expiryTime);
          } catch (err) {
            console.error(err);
          }
        }

        Swal.close();

        await showShareSuccessModal({
          swal: Swal,
          shareableLink,
          expiryTime,
          finalTitle,
        });
      } else {
        throw new Error(data?.error || "Failed to generate share link");
      }
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: "error",
        title: "Share Failed",
        text: err.message || "Failed to create share link. Please try again.",
      });
    }
  };

  const getRunCodeCount = async (language) => {
    const username = localStorage.getItem(LOCAL_STORAGE_USERNAME_KEY);

    if (!username) {
      return;
    }

    const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);

    if (!token) {
      return;
    }

    const response = await apiFetch(`${BACKEND_API_URL}/api/runCode/count`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ username, language }),
    });

    if (!response.ok) {
      console.error("Failed to fetch run count");
    }
  };

  const getGenerateCodeCount = async () => {
    const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);

    if (!token) {
      return;
    }

    const response = await apiFetch(
      `${BACKEND_API_URL}/api/generateCode/count`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          language: language,
        }),
      }
    );

    if (!response.ok) {
      console.error("Failed to send request");
    }
  };

  const getRefactorCodeCount = async () => {
    const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);

    if (!token) {
      return;
    }

    const response = await apiFetch(
      `${BACKEND_API_URL}/api/refactorCode/count`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          language: language,
        }),
      }
    );

    if (!response.ok) {
      throw new Error("Failed to send request");
    }
  };

  const saveSharedLinkCount = async (shareId, title, expiryTime) => {
    try {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);

      if (!token) {
        return;
      }

      const countResponse = await apiFetch(
        `${BACKEND_API_URL}/api/sharedLink/count`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            shareId,
            title,
            expiryTime,
          }),
        }
      );

      if (!countResponse.ok) {
        const errorResponse = await countResponse.json();
        throw new Error(
          `Failed to save shared link count: ${
            errorResponse.msg || countResponse.statusText
          }`
        );
      }
    } catch (err) {
      throw err;
    }
  };

  const saveProject = async () => {
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }

    const Swal = await getSwal();
    const projectId = sessionStorage.getItem(`__${language}ProjectId__`);
    let title = sessionStorage.getItem(`__${language}ProjectTitle__`);

    if (!projectId) {
      const { value: formTitle } = await Swal.fire({
        title: "Save Project",
        input: "text",
        inputLabel: "Project Title",
        inputPlaceholder: `e.g., My Awesome ${language.charAt(0).toUpperCase() + language.slice(1)} Project`,
        showCancelButton: true,
        inputValidator: (value) => {
          if (!value) {
            return "Title is required!";
          }
        },
      });
      if (!formTitle) return;
      title = formTitle;
    }

    setLoadingActionSave("saving");
    try {
      const currentCode = (editorRef.current ? editorRef.current.getValue() : code) || "";
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      const url = projectId
        ? `${BACKEND_API_URL}/api/projects/${projectId}`
        : `${BACKEND_API_URL}/api/projects`;
      const method = projectId ? "PUT" : "POST";

      let response = await apiFetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          language: language,
          code: currentCode,
        }),
      });

      if (response.status === 404 && projectId) {
        sessionStorage.removeItem(`__${language}ProjectId__`);
        response = await apiFetch(`${BACKEND_API_URL}/api/projects`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title,
            language: language,
            code: currentCode,
          }),
        });
      }

      if (response.ok) {
        const data = await response.json();
        sessionStorage.setItem(`__${language}ProjectId__`, data._id);
        sessionStorage.setItem(`__${language}ProjectTitle__`, data.title);
        
        Swal.fire({
          icon: "success",
          title: "Saved!",
          text: `"${data.title}" saved successfully.`,
          timer: 1500,
          showConfirmButton: false,
        });
      } else {
        let errMsg = "Failed to save project";
        try {
          const data = await response.json();
          errMsg = data.msg || data.details || errMsg;
        } catch (_) {
          errMsg = response.statusText || errMsg;
        }
        Swal.fire({
          icon: "error",
          title: "Save Failed",
          text: errMsg,
        });
      }
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: "error",
        title: "Connection Error",
        text: "Failed to connect to the server. Please check your connection and try again.",
      });
    } finally {
      setLoadingActionSave(null);
    }
  };

  const downloadFile = (content, filename, language) => {
    if (!content || content.trim().length === 0) {
      return;
    }

    let mimeType;
    let fileExtension;

    switch (language) {
      case "python":
        mimeType = "text/x-python";
        fileExtension = "py";
        break;
      case "javascript":
        mimeType = "application/javascript";
        fileExtension = "js";
        break;
      case "c":
        mimeType = "text/x-c";
        fileExtension = "c";
        break;
      case "cpp":
        mimeType = "text/x-c++src";
        fileExtension = "cpp";
        break;
      case "java":
        mimeType = "text/x-java";
        fileExtension = "java";
        break;
      case "csharp":
        mimeType = "application/x-csharp";
        fileExtension = "cs";
        break;
      case "go":
        mimeType = "text/x-go";
        fileExtension = "go";
        break;
      case "rust":
        mimeType = "text/x-rust";
        fileExtension = "rs";
        break;
      case "verilog":
        mimeType = "text/x-verilog";
        fileExtension = "v";
        break;
      case "sql":
        mimeType = "application/sql";
        fileExtension = "sql";
        break;
      case "mongodb":
        mimeType = "application/javascript";
        fileExtension = "js";
        break;
      case "swift":
        mimeType = "application/x-swift";
        fileExtension = "swift";
        break;
      case "ruby":
        mimeType = "text/x-ruby";
        fileExtension = "rb";
        break;
      case "typescript":
        mimeType = "application/typescript";
        fileExtension = "ts";
        break;
      case "dart":
        mimeType = "application/dart";
        fileExtension = "dart";
        break;
      case "kotlin":
        mimeType = "application/x-java";
        fileExtension = "kt";
        break;
      case "perl":
        mimeType = "application/x-perl";
        fileExtension = "pl";
        break;
      case "scala":
        mimeType = "application/scala";
        fileExtension = "scala";
        break;
      case "julia":
        mimeType = "application/x-julia";
        fileExtension = "jl";
        break;
      default:
        mimeType = "application/octet-stream";
        fileExtension = "txt";
        break;
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename}.${fileExtension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCtrlS = (event) => {
    if (
      (event.ctrlKey || event.metaKey) &&
      event.key === "s" &&
      code.trim().length !== 0
    ) {
      event.preventDefault();
      saveProject();
    }
  };

  useEffect(() => {
    document.addEventListener("keydown", handleCtrlS);
    return () => {
      document.removeEventListener("keydown", handleCtrlS);
    };
  }, [code, language]);

  const buttonsConfig = [
    {
      action: saveProject,
      bgColor: "bg-emerald-500",
      icon: loadingActionSave === "saving" ? (
        <FaSpinner className="mr-2 mt-1 animate-spin" />
      ) : (
        <FaSave className="mr-2 mt-1" />
      ),
      text: loadingActionSave === "saving" ? "Saving..." : "Save",
      disabled: code.trim().length === 0 || loadingActionSave === "saving",
    },
    {
      action: runCode,
      bgColor: "bg-blue-500",
      icon:
        loadingActionRun === "run" ? (
          <FaSpinner className="mr-2 mt-1 animate-spin" />
        ) : (
          <FaPlay className="mr-2 mt-1" />
        ),
      text: loadingActionRun === "run" ? "Running..." : "Run",
      disabled:
        loadingActionRun === "run" ||
        code.trim().length === 0 ||
        isGenerateBtnPressed ||
        isRefactorBtnPressed ||
        code.trim().length === 0,
    },
    {
      action: stopExecution,
      bgColor: "bg-red-500",
      icon: <FaStop className="mr-2 mt-1" />,
      text: "Stop",
      disabled: loadingActionRun !== "run",
      hidden: loadingActionRun !== "run",
    },
    {
      action: clearAll,
      bgColor: "bg-red-500",
      icon: <FaTrashAlt className="mr-2 mt-1" />,
      text: "Clear All",
      disabled:
        code.trim().length === 0 ||
        isGenerateBtnPressed ||
        isRefactorBtnPressed ||
        loadingActionRun === "run",
    },
    {
      action: handleCopy,
      bgColor: "bg-blue-500",
      icon: <FaCopy className="mr-2 mt-1" />,
      text: cpyBtnState,
      disabled: code.trim().length === 0,
    },
    {
      action: () => {
        const activeCode = (editorRef.current ? editorRef.current.getValue() : code) || "";
        const savedTitle = sessionStorage.getItem(`__${language}ProjectTitle__`);
        const filename = savedTitle ? savedTitle.trim().replace(/[^a-zA-Z0-9_-]/g, "_") : `main_${language}`;
        downloadFile(activeCode, filename, language);
      },
      bgColor: "bg-blue-500",
      icon: <FaDownload className="mr-2 mt-1" />,
      text: "Download",
      disabled: code.trim().length === 0,
    },
    {
      action: generateCodeMain,
      bgColor: "bg-green-500",
      icon:
        loadingActionGen === "thinking" ? (
          <GiBrain className="mr-2 mt-1 animate-bounce" />
        ) : loadingActionGen === "generate" ? (
          <FaSpinner className="mr-2 mt-1 animate-spin" />
        ) : (
          <FaMagic className="mr-2 mt-1" />
        ),
      text:
        loadingActionGen === "thinking"
          ? "Thinking..."
          : loadingActionGen === "generate"
          ? "Generating..."
          : "Generate",
      disabled:
        isDownloadBtnPressed || isRefactorBtnPressed || isGenerateBtnPressed,
      hidden: settings ? (settings.aiEnabled === false || settings.aiCodeGeneration === false) : false,
    },
    {
      action: refactorCode,
      bgColor: "bg-yellow-500",
      icon:
        loadingActionRefactor === "thinking" ? (
          <GiBrain className="mr-2 mt-1 animate-bounce" />
        ) : loadingActionRefactor === "refactor" ? (
          <FaSpinner className="mr-2 mt-1 animate-spin" />
        ) : (
          <FaWrench className="mr-2 mt-1" />
        ),
      text:
        loadingActionRefactor === "thinking"
          ? "Thinking..."
          : loadingActionRefactor === "refactor"
          ? "Refactoring..."
          : "Refactor",
      disabled:
        code.trim().length === 0 ||
        isDownloadBtnPressed ||
        isGenerateBtnPressed ||
        isRefactorBtnPressed,
      hidden: settings ? (settings.aiEnabled === false || settings.aiRefactorCode === false) : false,
    },
    {
      action: shareLink,
      bgColor: "bg-cyan-500",
      icon: <FaShare className="mr-2 mt-1" />,
      text: "Share",
      disabled:
        code.trim().length === 0 ||
        loadingActionRun === "run" ||
        isRefactorBtnPressed ||
        isGenerateBtnPressed,
    },
  ];

  const RenderIO = () => (
    <div className="mt-4 flex flex-col h-full min-h-[300px]">
      <div className="dark:bg-gray-800 dark:border-gray-700 bg-gray-300 rounded-t-lg p-2 flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <BiTerminal className="ml-2 text-2xl" />
          <h2 className="text-xl font-semibold">Terminal</h2>
        </div>
        <div className="flex space-x-2 mr-2">
          <FastReplyChips 
            onActionClick={handleFastActionClick}
            hasError={output && (output.toLowerCase().includes('error') || output.toLowerCase().includes('exception') || output.toLowerCase().includes('traceback'))}
            isCodeEmpty={code.trim().length === 0}
            settings={settings}
          />
        </div>
      </div>
      
      {showWebPreview ? (
        <iframe
          srcDoc={language === "html" ? code : `<style>${code}</style><div style="padding: 10px; font-family: sans-serif;"><h2>CSS Preview</h2><p>Your styles are applied to this document.</p><button style="padding: 5px 10px; cursor: pointer;">A button to style</button></div>`}
          className="flex-grow w-full bg-white min-h-[300px] border-x border-b border-gray-300 dark:border-gray-700 rounded-b-lg"
          title="Web Preview"
          sandbox="allow-scripts"
        />
      ) : (
        <div className="flex flex-col w-full border-x border-b border-gray-300 dark:border-gray-700 rounded-b-lg overflow-hidden bg-[#262636]">
          <div className="w-full p-2 flex flex-col min-h-[300px]">
             <div 
               ref={xtermRef} 
               className="flex-grow w-full h-full"
             />
          </div>
        </div>
      )}
      <p className="mt-1 ml-1 text-xs text-gray-500 italic">
        Output may not be accurate.
      </p>
    </div>
  );

  return (
    <div className="mx-auto p-4 relative overflow-hidden">
      <FastReplyPanel
        isOpen={isFastReplyOpen}
        onClose={() => setIsFastReplyOpen(false)}
        code={code}
        language={language}
        output={output}
        action={selectedFastAction}
        onApplyCode={handleApplyCode}
      />
      
      {/* Undo Toast */}
      {codeSnapshot && (
        <div className="absolute top-4 right-4 z-50 bg-gray-900 text-white px-4 py-2 rounded-lg shadow-xl flex items-center space-x-3 animate-in fade-in slide-in-from-top-4">
          <span className="text-sm">AI Changes Applied</span>
          <button 
            onClick={() => { setCode(codeSnapshot); setCodeSnapshot(null); }}
            className="text-xs bg-gray-700 hover:bg-gray-600 px-2 py-1 rounded transition"
          >
            Undo
          </button>
          <button onClick={() => setCodeSnapshot(null)} className="text-gray-400 hover:text-white transition">✕</button>
        </div>
      )}

      <div className="dark:bg-gray-800 dark:border-gray-700 bg-gray-300 rounded-lg">
        <div className="flex items-center my-2 ml-3 pt-2">
          {reactIcon &&
            (() => {
              const Icon = reactIcon;
              return <Icon className="text-xl mr-2" />;
            })()}
          <h2 className="text-xl">
            {language.charAt(0).toUpperCase() + language.slice(1)} Editor
          </h2>
        </div>
        <MonacoEditor
          language={getMonacoLanguageId(language)}
          value={code}
          onChange={(newValue) => setCode(newValue)}
          onMount={(editor) => {
            editorRef.current = editor;
            editor.focus();
          }}
          loading={`Loading ${capFirst(language)} Editor...`}
          height="350px"
          theme={isDarkMode ? "vs-dark" : "vs-light"}
          options={{
            minimap: { enabled: settings ? settings.minimap : false },
            matchBrackets: "always",
            fontFamily: settings ? settings.fontFamily : "Source Code Pro",
            renderValidationDecorations: "on",
            scrollbar: { vertical: "visible", horizontal: "visible" },
            fontWeight: "bold",
            formatOnPaste: settings ? settings.formatOnSave : true,
            semanticHighlighting: true,
            folding: settings ? settings.codeFolding : !deviceType.includes("mobile"),
            cursorBlinking: settings ? (settings.cursorBlinking ? "blink" : "solid") : "smooth",
            cursorSmoothCaretAnimation: true,
            cursorStyle: settings ? settings.cursorStyle.toLowerCase() : "line",
            fontSize: settings ? parseInt(settings.fontSize) : parseInt(localStorage.getItem('editor_fontSize')) || fontSizeMap[deviceType],
            tabSize: settings ? parseInt(settings.tabSize) : parseInt(localStorage.getItem('editor_tabSize')) || 2,
            lineNumbers: settings ? (settings.lineNumbers ? 'on' : 'off') : localStorage.getItem('editor_lineNumbers') === 'false' ? 'off' : 'on',
            wordWrap: settings ? (settings.wordWrap ? 'on' : 'off') : 'off',
            autoIndent: settings ? (settings.autoIndentation ? "advanced" : "none") : "advanced",
            autoClosingBrackets: settings ? (settings.autoClosingBrackets ? "always" : "never") : "always",
            autoClosingQuotes: settings ? (settings.autoClosingQuotes ? "always" : "never") : "always",
            readOnly: isEditorReadOnly,
            scrollBeyondLastLine: true,
          }}
        />
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-4">
        {buttonsConfig.filter(btn => !btn.hidden).map(
          ({ action, bgColor, icon, text, disabled }, index) => (
            <button
              key={index}
              onClick={action}
              className={`px-6 py-2 ${bgColor} text-white inline-flex place-content-center rounded-md w-full cursor-pointer transition-transform duration-200 sm:w-auto md:hover:scale-105 focus:outline-none disabled:opacity-75 disabled:cursor-not-allowed`}
              disabled={disabled}
            >
              {icon}
              {text}
            </button>
          )
        )}
      </div>
      {RenderIO()}
    </div>
  );
};

export default WorkspaceEditor;
