const WebSocket = require('ws');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const treeKill = require('tree-kill');

const LANGUAGE_CONFIG = {
    "python": { extension: "py", command: "python", args: (file) => [file] },
    "javascript": { extension: "js", command: "node", args: (file) => [file] },
    "typescript": { extension: "ts", command: "npx", args: (file) => ["ts-node", file] },
    "c": { 
        extension: "c", 
        buildCmd: "gcc", 
        buildArgs: (file, out) => [file, "-o", out], 
        executeCmd: (out) => out, 
        executeArgs: () => [] 
    },
    "cpp": { 
        extension: "cpp", 
        buildCmd: "g++", 
        buildArgs: (file, out) => [file, "-o", out], 
        executeCmd: (out) => out, 
        executeArgs: () => [] 
    },
    "java": { 
        extension: "java", 
        buildCmd: "javac", 
        buildArgs: (file) => [file], 
        executeCmd: "java", 
        executeArgs: (out, file) => ["-cp", path.dirname(file), "Main"] 
    },
    "csharp": { 
        extension: "cs", 
        buildCmd: "csc", // Using csc for windows C# by default if mono isn't present
        buildArgs: (file, out) => [file, "-out:" + out], 
        executeCmd: (out) => out, 
        executeArgs: () => [] 
    },
    "rust": { 
        extension: "rs", 
        buildCmd: "rustc", 
        buildArgs: (file, out) => [file, "-o", out], 
        executeCmd: (out) => out, 
        executeArgs: () => [] 
    },
    "go": { extension: "go", command: "go", args: (file) => ["run", file] },
    "ruby": { extension: "rb", command: "ruby", args: (file) => [file] },
    "kotlin": { 
        extension: "kt", 
        buildCmd: "kotlinc", 
        buildArgs: (file, out) => [file, "-include-runtime", "-d", out + ".jar"], 
        executeCmd: "java", 
        executeArgs: (out) => ["-jar", out + ".jar"] 
    },
    "php": { extension: "php", command: "php", args: (file) => [file] },
};

function setupWebSocketServer(server) {
    const wss = new WebSocket.Server({ server, path: '/execute' });

    wss.on('connection', (ws) => {
        let currentProcess = null;
        let tempDir = null;

        const cleanup = () => {
            if (currentProcess && currentProcess.pid) {
                treeKill(currentProcess.pid, 'SIGKILL');
                currentProcess = null;
            }
            if (tempDir && fs.existsSync(tempDir)) {
                try {
                    fs.rmSync(tempDir, { recursive: true, force: true });
                } catch (e) {
                    console.error("Cleanup error:", e);
                }
                tempDir = null;
            }
        };

        ws.on('message', (message) => {
            let data;
            try {
                data = JSON.parse(message);
            } catch (e) {
                return;
            }

            if (data.type === 'start') {
                cleanup(); 

                const { language, code } = data;
                const config = LANGUAGE_CONFIG[language];

                if (!config) {
                    ws.send(JSON.stringify({ type: 'stderr', data: `Language ${language} not supported or configured locally.\r\n` }));
                    ws.send(JSON.stringify({ type: 'exit', code: 1 }));
                    return;
                }

                tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ide-'));
                const filename = language === 'java' ? 'Main.java' : `Main.${config.extension}`;
                const filepath = path.join(tempDir, filename);
                const outpath = path.join(tempDir, process.platform === 'win32' ? 'Main.exe' : 'Main');

                fs.writeFileSync(filepath, code);

                ws.send(JSON.stringify({ type: 'started' }));

                const runProcess = (cmd, args) => {
                    // Use shell to handle PATH resolving nicely
                    currentProcess = spawn(cmd, args, { cwd: tempDir, shell: true });

                    const timeout = setTimeout(() => {
                        ws.send(JSON.stringify({ type: 'stderr', data: '\r\n[Execution timed out]\r\n' }));
                        cleanup();
                    }, 15000); // 15s timeout

                    currentProcess.stdout.on('data', (d) => {
                        ws.send(JSON.stringify({ type: 'stdout', data: d.toString() }));
                    });

                    currentProcess.stderr.on('data', (d) => {
                        ws.send(JSON.stringify({ type: 'stderr', data: d.toString() }));
                    });

                    currentProcess.on('close', (code) => {
                        clearTimeout(timeout);
                        ws.send(JSON.stringify({ type: 'exit', code }));
                        currentProcess = null;
                        cleanup();
                    });
                    
                    currentProcess.on('error', (err) => {
                        clearTimeout(timeout);
                        ws.send(JSON.stringify({ type: 'stderr', data: `\r\nFailed to start process: ${err.message}\r\n` }));
                        ws.send(JSON.stringify({ type: 'exit', code: 1 }));
                        cleanup();
                    });
                };

                if (config.buildCmd) {
                    const buildProcess = spawn(config.buildCmd, config.buildArgs(filepath, outpath), { cwd: tempDir, shell: true });
                    
                    let compileErr = '';
                    let compileOut = '';
                    buildProcess.stderr.on('data', (d) => { compileErr += d.toString(); });
                    buildProcess.stdout.on('data', (d) => { compileOut += d.toString(); });
                    
                    buildProcess.on('close', (code) => {
                        if (code !== 0) {
                            ws.send(JSON.stringify({ type: 'stderr', data: compileOut + compileErr }));
                            ws.send(JSON.stringify({ type: 'exit', code }));
                            cleanup();
                        } else {
                            const execCmd = typeof config.executeCmd === 'function' ? config.executeCmd(outpath) : config.executeCmd;
                            const execArgs = config.executeArgs(outpath, filepath);
                            runProcess(execCmd, execArgs);
                        }
                    });
                    buildProcess.on('error', (err) => {
                        ws.send(JSON.stringify({ type: 'stderr', data: `\r\nFailed to compile: ${err.message}\r\nEnsure ${config.buildCmd} is installed.\r\n` }));
                        ws.send(JSON.stringify({ type: 'exit', code: 1 }));
                        cleanup();
                    });
                } else {
                    runProcess(config.command, config.args(filepath));
                }
            } else if (data.type === 'stdin') {
                if (currentProcess && currentProcess.stdin) {
                    currentProcess.stdin.write(data.data);
                }
            } else if (data.type === 'stop') {
                ws.send(JSON.stringify({ type: 'stderr', data: '\r\n[Process terminated]\r\n' }));
                cleanup();
                ws.send(JSON.stringify({ type: 'exit', code: null }));
            }
        });

        ws.on('close', () => {
            cleanup();
        });
    });
}

module.exports = setupWebSocketServer;
