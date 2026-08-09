const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'Frontend', 'src', 'components', 'CodeEditor.jsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Add imports
content = content.replace(
    'import { useGoogleReCaptcha } from "react-google-recaptcha-v3";',
    'import { useGoogleReCaptcha } from "react-google-recaptcha-v3";\nimport { Terminal } from "@xterm/xterm";\nimport { FitAddon } from "@xterm/addon-fit";\nimport "@xterm/xterm/css/xterm.css";'
);

// 2. Add new refs & states
content = content.replace(
    '  const abortControllerRef = useRef(null);',
    '  const abortControllerRef = useRef(null);\n  const xtermRef = useRef(null);\n  const xtermInstanceRef = useRef(null);\n  const wsRef = useRef(null);\n  const inputBufferRef = useRef("");'
);

// 3. Add Terminal initialization useEffect
content = content.replace(
    '  useEffect(() => {\n    sessionStorage.setItem(`__${language}Code__`, code);\n  }, [code, language]);',
    `  useEffect(() => {
    if (!xtermRef.current || xtermInstanceRef.current || showWebPreview) return;
    
    const terminal = new Terminal({
      theme: {
        background: isDarkMode ? '#262636' : '#eaeaea',
        foreground: isDarkMode ? '#24a944' : '#292929',
      },
      fontFamily: 'monospace',
      fontSize: 14,
      cursorBlink: true,
    });
    
    const fitAddon = new FitAddon();
    terminal.loadAddon(fitAddon);
    
    terminal.open(xtermRef.current);
    
    // Slight delay to allow DOM to settle before fitting
    setTimeout(() => {
       try { fitAddon.fit(); } catch(e) {}
    }, 100);
    
    xtermInstanceRef.current = { terminal, fitAddon };
    
    terminal.onData((data) => {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
      
      if (data === '\\r') { // Enter
        terminal.write('\\r\\n');
        wsRef.current.send(JSON.stringify({ type: 'stdin', data: inputBufferRef.current + '\\n' }));
        inputBufferRef.current = "";
      } else if (data === '\\x7F') { // Backspace
        if (inputBufferRef.current.length > 0) {
          inputBufferRef.current = inputBufferRef.current.slice(0, -1);
          terminal.write('\\b \\b');
        }
      } else { // Normal typing or paste
        inputBufferRef.current += data;
        terminal.write(data);
      }
    });

    const handleResize = () => {
      try { fitAddon.fit(); } catch(e) {}
    };
    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('resize', handleResize);
      terminal.dispose();
      xtermInstanceRef.current = null;
    };
  }, [showWebPreview, isDarkMode]);

  useEffect(() => {
    sessionStorage.setItem(\`__\${language}Code__\`, code);
  }, [code, language]);`
);

// 4. Refactor runCode
const runCodeStart = content.indexOf('const runCode = async () => {');
const clearAllStart = content.indexOf('  const clearAll = async () => {');
if (runCodeStart !== -1 && clearAllStart !== -1) {
    const newRunCode = `  const runCode = async () => {
    if (code.trim().length === 0) return;

    abortControllerRef.current = new AbortController();

    const Swal = await getSwal();

    if (code.trim().length > MAX_SIZE) {
      return Swal.fire({
        title: "Error",
        text: \`The \${
          language.charAt(0).toUpperCase() + language.slice(1)
        } code exceeds the maximum allowed size of 500 KB.\`,
        icon: "error",
        confirmButtonText: "OK",
      });
    }

    if (language === "html" || language === "css") {
      setShowWebPreview(true);
      return;
    }

    setIsEditorReadOnly(true);
    setLoadingActionRun("run");
    setisDownloadBtnPressed(true);

    if (xtermInstanceRef.current) {
        xtermInstanceRef.current.terminal.clear();
        xtermInstanceRef.current.terminal.write(\`\\x1b[32m$ Running \${language} code...\\x1b[0m\\r\\n\`);
    }

    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsHost = BACKEND_API_URL.replace(/^http(s)?:\\/\\//, '');
    const wsUrl = \`\${wsProtocol}//\${wsHost}/api/execute\`.replace('/api/api/', '/api/'); // Quick fix for trailing slashes if any
    
    // We actually mapped the WS in backend to /execute directly, let's use a cleaner replacement:
    const baseWsUrl = BACKEND_API_URL.replace('http://', 'ws://').replace('https://', 'wss://');
    const finalWsUrl = \`\${baseWsUrl}/execute\`;
    
    const ws = new WebSocket(finalWsUrl);
    wsRef.current = ws;
    inputBufferRef.current = "";
    setOutput(""); // clear legacy output

    ws.onopen = () => {
        ws.send(JSON.stringify({
            type: 'start',
            language: language,
            code: code
        }));
    };

    ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (!xtermInstanceRef.current) return;
        const term = xtermInstanceRef.current.terminal;

        if (msg.type === 'stdout' || msg.type === 'stderr') {
            const lines = msg.data.split('\\n');
            const dataToFormat = lines.join('\\r\\n').replace(/\\r\\r\\n/g, '\\r\\n');
            term.write(dataToFormat);
            
            // Also append to legacy output state to keep FastReplyChips working if there's an error
            setOutput(prev => prev + msg.data);
        } else if (msg.type === 'exit') {
            term.write(\`\\r\\n\\x1b[33m[Process exited with code \${msg.code}]\\x1b[0m\\r\\n\`);
            setIsEditorReadOnly(false);
            setLoadingActionRun(null);
            setisDownloadBtnPressed(false);
            
            // if (isLoggedIn) {
            //   await getRunCodeCount(language); // Legacy
            // }
        }
    };

    ws.onerror = (error) => {
        if (xtermInstanceRef.current) {
            xtermInstanceRef.current.terminal.write(\`\\r\\n\\x1b[31m[WebSocket connection failed. Ensure backend is running and WS is configured correctly.]\\x1b[0m\\r\\n\`);
        }
        setIsEditorReadOnly(false);
        setLoadingActionRun(null);
        setisDownloadBtnPressed(false);
    };

    ws.onclose = () => {
        setIsEditorReadOnly(false);
        setLoadingActionRun(null);
        setisDownloadBtnPressed(false);
    };
  };

`;
    content = content.substring(0, runCodeStart) + newRunCode + content.substring(clearAllStart);
}

// 5. Refactor stopExecution
content = content.replace(
    '  const stopExecution = () => {\n    if (abortControllerRef.current) {\n      abortControllerRef.current.abort();\n    }\n    setLoadingActionRun(null);\n    setisDownloadBtnPressed(false);\n    setIsEditorReadOnly(false);\n  };',
    `  const stopExecution = () => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'stop' }));
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setLoadingActionRun(null);
    setisDownloadBtnPressed(false);
    setIsEditorReadOnly(false);
  };`
);

// 6. Refactor clearAll
content = content.replace(
    '  const clearAll = async () => {\n    if (code.trim().length > 0) {\n      const Swal = await getSwal();\n      const result = await Swal.fire({\n        title: "Are you sure?",\n        text: "This will clear all your code and output.",\n        icon: "warning",\n        showCancelButton: true,\n        confirmButtonColor: "#d33",\n        cancelButtonColor: "#3085d6",\n        confirmButtonText: "Yes, clear it!"\n      });\n      if (!result.isConfirmed) return;\n    }\n    setCode("");\n    setOutput("Run your code to see output here...");\n  };',
    `  const clearAll = async () => {
    if (code.trim().length > 0) {
      const Swal = await getSwal();
      const result = await Swal.fire({
        title: "Are you sure?",
        text: "This will clear all your code and output.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#d33",
        cancelButtonColor: "#3085d6",
        confirmButtonText: "Yes, clear it!"
      });
      if (!result.isConfirmed) return;
    }
    setCode("");
    setOutput("Run your code to see output here...");
    if (xtermInstanceRef.current) xtermInstanceRef.current.terminal.clear();
  };`
);


// 7. Refactor RenderIO
const renderIoRegex = /const RenderIO = \(\) => \([\s\S]*?(?=\s*return \(\n\s*<div className="mx-auto)/;
const newRenderIo = `const RenderIO = () => (
    <div className="mt-4 flex flex-col h-full w-full">
      <div className="dark:bg-gray-800 dark:border-gray-700 bg-gray-300 rounded-t-lg p-2">
        <div className="flex items-center space-x-2">
          <BiTerminal className="ml-2 text-2xl" />
          <h2 className="text-xl">Terminal</h2>
        </div>
      </div>
      
      <div className="bg-white dark:bg-[#1a1f33] border-x border-gray-300 dark:border-gray-700">
        <FastReplyChips 
          onActionClick={handleFastActionClick}
          hasError={output && (output.toLowerCase().includes('error') || output.toLowerCase().includes('exception') || output.toLowerCase().includes('traceback'))}
          isCodeEmpty={code.trim().length === 0}
        />
      </div>

      {showWebPreview ? (
        <iframe
          srcDoc={language === "html" ? code : \`<style>\${code}</style><div style="padding: 10px; font-family: sans-serif;"><h2>CSS Preview</h2><p>Your styles are applied to this document.</p><button style="padding: 5px 10px; cursor: pointer;">A button to style</button></div>\`}
          className="flex-grow w-full bg-white min-h-[300px] border-x border-b border-gray-300 dark:border-gray-700 rounded-b-lg"
          title="Web Preview"
          sandbox="allow-scripts"
        />
      ) : (
        <div 
          ref={xtermRef}
          className="flex-grow w-full border-x border-b border-gray-300 dark:border-gray-700 rounded-b-lg overflow-hidden h-[300px] lg:h-[400px]"
          style={{ padding: '10px', backgroundColor: isDarkMode ? '#262636' : '#eaeaea' }}
        ></div>
      )}
    </div>
  );

  `;
content = content.replace(renderIoRegex, newRenderIo);

fs.writeFileSync(filePath, content);
console.log("Refactored CodeEditor.jsx");
