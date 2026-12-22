const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');
const https = require('https');
const { spawn, execSync } = require('child_process');
const axios = require('axios');

// Suppress DEP0190 warnings
process.on('warning', (warning) => {
    if (warning.name === 'DeprecationWarning' && warning.code === 'DEP0190') return;
});

const isWin = process.platform === 'win32';
const exeExt = isWin ? '.exe' : '';
const EXECUTIONS_DIR = path.join(os.tmpdir(), 'online-ide-executions');
if (!fs.existsSync(EXECUTIONS_DIR)) {
    fs.mkdirSync(EXECUTIONS_DIR, { recursive: true });
}

// Reusable HTTP agents with Keep-Alive to eliminate TLS handshake latency
const httpAgent = new http.Agent({ keepAlive: true, maxSockets: 50 });
const httpsAgent = new https.Agent({ keepAlive: true, maxSockets: 50 });
const judge0Client = axios.create({
    httpAgent,
    httpsAgent,
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
    }
});

const JUDGE0_BASE_URL = process.env.JUDGE0_URL || 'https://ce.judge0.com';

// Single source of truth loaded from centralized languagesConfig.json
const languagesConfig = require('./config/languagesConfig.json');
const JUDGE0_LANGUAGE_MAP = {};
const LANGUAGE_CONFIG_MAP = {};

languagesConfig.forEach(lang => {
    LANGUAGE_CONFIG_MAP[lang.id.toLowerCase()] = lang;
    if (lang.aliases) {
        lang.aliases.forEach(alias => {
            LANGUAGE_CONFIG_MAP[alias.toLowerCase()] = lang;
        });
    }
    if (lang.executionProvider === 'judge0' && lang.judge0Id) {
        JUDGE0_LANGUAGE_MAP[lang.id.toLowerCase()] = lang.judge0Id;
    }
});

// Find command binary in common scoop/shim paths
function resolveCommand(cmd) {
    if (!isWin) return cmd;
    const candidates = [
        cmd,
        `${cmd}.exe`,
        path.join(os.homedir(), 'scoop', 'shims', `${cmd}.exe`),
        path.join(os.homedir(), 'scoop', 'apps', 'iverilog', 'current', 'bin', `${cmd}.exe`),
        path.join(os.homedir(), 'scoop', 'apps', 'mysql', 'current', 'bin', `${cmd}.exe`)
    ];
    for (const c of candidates) {
        if (fs.existsSync(c)) return c;
    }
    return cmd;
}

class ExecutionManager {
    constructor() {
        this.runningProcesses = new Map(); // id -> child process
    }

    async execute(id, language, code, stdin, ws) {
        const normalizedLang = (language || '').toLowerCase().trim();

        // 1. Web Preview Languages (HTML & CSS)
        if (normalizedLang === 'html' || normalizedLang === 'css') {
            ws.send(JSON.stringify({ 
                type: 'stdout', 
                data: `[Web Preview] ${normalizedLang.toUpperCase()} code is previewed directly in the browser preview frame.\r\n` 
            }));
            ws.send(JSON.stringify({ type: 'exit', code: 0 }));
            return;
        }

        // 2. Interactive Local Executions with Live Streaming Terminal Input (C, C++, Python, JavaScript, Java)
        if (normalizedLang === 'c') {
            try {
                await this.executeC(id, code, stdin, ws);
                return;
            } catch (localErr) {
                console.warn('Local C execution fallback to Judge0:', localErr.message);
            }
        }

        if (normalizedLang === 'cpp' || normalizedLang === 'c++') {
            try {
                await this.executeCpp(id, code, stdin, ws);
                return;
            } catch (localErr) {
                console.warn('Local C++ execution fallback to Judge0:', localErr.message);
            }
        }

        if (normalizedLang === 'python' || normalizedLang === 'python3') {
            try {
                await this.executePython(id, code, stdin, ws);
                return;
            } catch (localErr) {
                console.warn('Local Python execution fallback to Judge0:', localErr.message);
            }
        }

        if (normalizedLang === 'javascript' || normalizedLang === 'js' || normalizedLang === 'node') {
            try {
                await this.executeNode(id, code, stdin, ws);
                return;
            } catch (localErr) {
                console.warn('Local JS execution fallback to Judge0:', localErr.message);
            }
        }

        if (normalizedLang === 'java') {
            try {
                await this.executeJava(id, code, stdin, ws);
                return;
            } catch (localErr) {
                console.warn('Local Java execution fallback to Judge0:', localErr.message);
            }
        }

        // 3. Judge0 Cloud Sandboxed Languages (34 languages)
        const judge0Id = JUDGE0_LANGUAGE_MAP[normalizedLang];
        if (judge0Id) {
            await this.executeJudge0(id, normalizedLang, judge0Id, code, stdin, ws);
            return;
        }

        // 3. PostgreSQL Database Sandbox
        if (normalizedLang === 'postgresql') {
            await this.executePostgres(id, code, ws);
            return;
        }

        // 4. MySQL Database Sandbox
        if (normalizedLang === 'mysql') {
            await this.executeMysql(id, code, ws);
            return;
        }

        // 5. MongoDB Query Language (MQL) Sandbox
        if (normalizedLang === 'mql') {
            await this.executeMql(id, code, ws);
            return;
        }

        // 6. Hardware Description Languages: VHDL & Verilog
        if (normalizedLang === 'vhdl') {
            await this.executeVhdl(id, code, ws);
            return;
        }
        if (normalizedLang === 'verilog') {
            await this.executeVerilog(id, code, ws);
            return;
        }

        // 7. Julia & PowerShell
        if (normalizedLang === 'julia') {
            await this.executeJulia(id, code, stdin, ws);
            return;
        }
        if (normalizedLang === 'powershell') {
            await this.executePowerShell(id, code, stdin, ws);
            return;
        }

        // Unknown / unsupported runtime
        ws.send(JSON.stringify({
            type: 'stderr',
            data: `Execution runtime unavailable for '${language}'.\r\n`
        }));
        ws.send(JSON.stringify({ type: 'exit', code: 1 }));
    }

    // ==========================================
    // JUDGE0 SANDBOX EXECUTION (34 Languages)
    // ==========================================
    async executeJudge0(id, language, judge0Id, code, stdin, ws) {
        let finalCode = code;

        // Erlang compatibility: Ensure both main/1 and start/0 export cleanly for escript
        if (language === 'erlang') {
            if (!finalCode.includes('main(')) {
                // Wrap or expose main/1
                if (finalCode.includes('start()')) {
                    finalCode = finalCode.replace(
                        /-export\(\s*\[([^\]]+)\]\s*\)\./,
                        '-export([$1, main/1]).\nmain(_) -> start().'
                    );
                }
            }
        }

        try {
            // Submit with wait=true for ultra-fast single round-trip execution
            const submitUrl = `${JUDGE0_BASE_URL}/submissions?base64_encoded=false&wait=true`;
            const payload = {
                language_id: judge0Id,
                source_code: finalCode,
                stdin: stdin || '',
                cpu_time_limit: 10.0,
                wall_time_limit: 15.0
            };

            const response = await judge0Client.post(submitUrl, payload);
            let result = response.data;

            // If still queued/processing (status 1 or 2), poll rapidly until terminal
            if (result && result.status && result.status.id <= 2) {
                const token = result.token;
                const pollStart = Date.now();
                while (result.status.id <= 2 && Date.now() - pollStart < 15000) {
                    await new Promise(r => setTimeout(r, 250));
                    const pollRes = await judge0Client.get(
                        `${JUDGE0_BASE_URL}/submissions/${token}?base64_encoded=false`
                    );
                    result = pollRes.data;
                    if (result && result.status && result.status.id >= 3) break;
                }
            }

            if (!result) {
                ws.send(JSON.stringify({ type: 'stderr', data: 'Error: Execution engine returned empty response.\r\n' }));
                ws.send(JSON.stringify({ type: 'exit', code: 1 }));
                return;
            }

            // Stream compile output if present
            if (result.compile_output) {
                ws.send(JSON.stringify({ type: 'stderr', data: result.compile_output }));
            }

            // Stream standard output
            if (result.stdout) {
                ws.send(JSON.stringify({ type: 'stdout', data: result.stdout }));
            }

            // Stream standard error
            if (result.stderr) {
                ws.send(JSON.stringify({ type: 'stderr', data: result.stderr }));
            }

            if (result.message) {
                ws.send(JSON.stringify({ type: 'stderr', data: result.message + '\r\n' }));
            }

            // Report non-accepted terminal statuses
            const statusId = result.status?.id;
            const statusDesc = result.status?.description || 'Completed';

            if (statusId === 5) {
                ws.send(JSON.stringify({ type: 'stderr', data: '\r\n[Time Limit Exceeded]\r\n' }));
            } else if (statusId === 6) {
                ws.send(JSON.stringify({ type: 'stderr', data: `\r\n[Compilation Error: ${statusDesc}]\r\n` }));
            } else if (statusId > 3 && statusId !== 5 && statusId !== 6) {
                ws.send(JSON.stringify({ type: 'stderr', data: `\r\n[${statusDesc}]\r\n` }));
            }

            const exitCode = statusId === 3 ? 0 : (result.exit_code !== undefined ? result.exit_code : 1);
            ws.send(JSON.stringify({ 
                type: 'exit', 
                code: exitCode,
                status: statusDesc,
                time: result.time,
                memory: result.memory
            }));

        } catch (err) {
            console.error(`Judge0 execution error [${language}]:`, err.message);
            const errMsg = err.response?.data?.message || err.message;
            ws.send(JSON.stringify({
                type: 'stderr',
                data: `\r\nExecution engine error: ${errMsg}\r\n`
            }));
            ws.send(JSON.stringify({ type: 'exit', code: 1, status: 'Error' }));
        }
    }

    // ==========================================
    // INTERACTIVE C EXECUTION (GCC)
    // ==========================================
    async executeC(id, code, stdin, ws) {
        const gccBin = resolveCommand('gcc');
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });

        try {
            const srcFile = path.join(workDir, 'main.c');
            const binFile = path.join(workDir, `main${exeExt}`);

            // Prepend unbuffered stdio hook so interactive prompts (printf without newline) flush immediately
            const unbufferedHook = `#include <stdio.h>\n#ifdef __GNUC__\n__attribute__((constructor)) static void __init_unbuf(void) { setvbuf(stdout, NULL, _IONBF, 0); setvbuf(stderr, NULL, _IONBF, 0); }\n#endif\n`;
            fs.writeFileSync(srcFile, unbufferedHook + code);

            try {
                execSync(`"${gccBin}" -O2 "${srcFile}" -o "${binFile}"`, {
                    cwd: workDir,
                    timeout: 10000,
                    stdio: ['pipe', 'pipe', 'pipe']
                });
            } catch (compErr) {
                const errText = compErr.stderr?.toString() || compErr.stdout?.toString() || compErr.message;
                ws.send(JSON.stringify({ type: 'stderr', data: errText.replace(/\n/g, '\r\n') }));
                ws.send(JSON.stringify({ type: 'exit', code: 1, status: 'Compilation Error' }));
                return;
            }

            const startTime = Date.now();
            const child = spawn(binFile, [], {
                cwd: workDir,
                stdio: ['pipe', 'pipe', 'pipe'],
                windowsHide: true
            });

            this.runningProcesses.set(id, child);
            child.stdin?.on('error', () => {});

            child.stdout.on('data', d => {
                ws.send(JSON.stringify({ type: 'stdout', data: d.toString().replace(/\r\n/g, '\n').replace(/\n/g, '\r\n') }));
            });
            child.stderr.on('data', d => {
                ws.send(JSON.stringify({ type: 'stderr', data: d.toString().replace(/\r\n/g, '\n').replace(/\n/g, '\r\n') }));
            });

            if (stdin && stdin.length > 0) {
                child.stdin.write(stdin);
            }

            await new Promise((resolve) => {
                let finished = false;
                const timer = setTimeout(() => {
                    if (!finished) {
                        this.killProcess(id);
                        ws.send(JSON.stringify({ type: 'stderr', data: '\r\n[Time Limit Exceeded]\r\n' }));
                        ws.send(JSON.stringify({ type: 'exit', code: 124, status: 'Time Limit Exceeded' }));
                        resolve();
                    }
                }, 60000);

                child.on('close', (code) => {
                    if (finished) return;
                    finished = true;
                    clearTimeout(timer);
                    this.runningProcesses.delete(id);
                    const elapsed = ((Date.now() - startTime) / 1000).toFixed(3);
                    ws.send(JSON.stringify({
                        type: 'exit',
                        code: code !== null ? code : 0,
                        status: code === 0 ? 'Accepted' : 'Runtime Error (NZEC)',
                        time: elapsed
                    }));
                    resolve();
                });
            });

        } catch (err) {
            ws.send(JSON.stringify({ type: 'stderr', data: `Execution error: ${err.message}\r\n` }));
            ws.send(JSON.stringify({ type: 'exit', code: 1, status: 'Error' }));
        } finally {
            this.cleanup(workDir);
        }
    }

    // ==========================================
    // INTERACTIVE C++ EXECUTION (G++)
    // ==========================================
    async executeCpp(id, code, stdin, ws) {
        const gppBin = resolveCommand('g++');
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });

        try {
            const srcFile = path.join(workDir, 'main.cpp');
            const binFile = path.join(workDir, `main${exeExt}`);

            const unbufferedHook = `#include <iostream>\n#include <cstdio>\n#ifdef __GNUC__\n__attribute__((constructor)) static void __init_unbuf(void) { setvbuf(stdout, NULL, _IONBF, 0); setvbuf(stderr, NULL, _IONBF, 0); std::ios_base::sync_with_stdio(false); std::cin.tie(NULL); }\n#endif\n`;
            fs.writeFileSync(srcFile, unbufferedHook + code);

            try {
                execSync(`"${gppBin}" -O2 "${srcFile}" -o "${binFile}"`, {
                    cwd: workDir,
                    timeout: 12000,
                    stdio: ['pipe', 'pipe', 'pipe']
                });
            } catch (compErr) {
                const errText = compErr.stderr?.toString() || compErr.stdout?.toString() || compErr.message;
                ws.send(JSON.stringify({ type: 'stderr', data: errText.replace(/\n/g, '\r\n') }));
                ws.send(JSON.stringify({ type: 'exit', code: 1, status: 'Compilation Error' }));
                return;
            }

            const startTime = Date.now();
            const child = spawn(binFile, [], {
                cwd: workDir,
                stdio: ['pipe', 'pipe', 'pipe'],
                windowsHide: true
            });

            this.runningProcesses.set(id, child);
            child.stdin?.on('error', () => {});

            child.stdout.on('data', d => {
                ws.send(JSON.stringify({ type: 'stdout', data: d.toString().replace(/\r\n/g, '\n').replace(/\n/g, '\r\n') }));
            });
            child.stderr.on('data', d => {
                ws.send(JSON.stringify({ type: 'stderr', data: d.toString().replace(/\r\n/g, '\n').replace(/\n/g, '\r\n') }));
            });

            if (stdin && stdin.length > 0) {
                child.stdin.write(stdin);
            }

            await new Promise((resolve) => {
                let finished = false;
                const timer = setTimeout(() => {
                    if (!finished) {
                        this.killProcess(id);
                        ws.send(JSON.stringify({ type: 'stderr', data: '\r\n[Time Limit Exceeded]\r\n' }));
                        ws.send(JSON.stringify({ type: 'exit', code: 124, status: 'Time Limit Exceeded' }));
                        resolve();
                    }
                }, 60000);

                child.on('close', (code) => {
                    if (finished) return;
                    finished = true;
                    clearTimeout(timer);
                    this.runningProcesses.delete(id);
                    const elapsed = ((Date.now() - startTime) / 1000).toFixed(3);
                    ws.send(JSON.stringify({
                        type: 'exit',
                        code: code !== null ? code : 0,
                        status: code === 0 ? 'Accepted' : 'Runtime Error (NZEC)',
                        time: elapsed
                    }));
                    resolve();
                });
            });

        } catch (err) {
            ws.send(JSON.stringify({ type: 'stderr', data: `Execution error: ${err.message}\r\n` }));
            ws.send(JSON.stringify({ type: 'exit', code: 1, status: 'Error' }));
        } finally {
            this.cleanup(workDir);
        }
    }

    // ==========================================
    // INTERACTIVE PYTHON EXECUTION
    // ==========================================
    async executePython(id, code, stdin, ws) {
        const pyBin = resolveCommand('python');
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });

        try {
            const srcFile = path.join(workDir, 'main.py');
            fs.writeFileSync(srcFile, code);

            const startTime = Date.now();
            const child = spawn(pyBin, ['-u', 'main.py'], {
                cwd: workDir,
                stdio: ['pipe', 'pipe', 'pipe'],
                windowsHide: true
            });

            this.runningProcesses.set(id, child);
            child.stdin?.on('error', () => {});

            child.stdout.on('data', d => {
                ws.send(JSON.stringify({ type: 'stdout', data: d.toString().replace(/\r\n/g, '\n').replace(/\n/g, '\r\n') }));
            });
            child.stderr.on('data', d => {
                ws.send(JSON.stringify({ type: 'stderr', data: d.toString().replace(/\r\n/g, '\n').replace(/\n/g, '\r\n') }));
            });

            if (stdin && stdin.length > 0) {
                child.stdin.write(stdin);
            }

            await new Promise((resolve) => {
                let finished = false;
                const timer = setTimeout(() => {
                    if (!finished) {
                        this.killProcess(id);
                        ws.send(JSON.stringify({ type: 'stderr', data: '\r\n[Time Limit Exceeded]\r\n' }));
                        ws.send(JSON.stringify({ type: 'exit', code: 124, status: 'Time Limit Exceeded' }));
                        resolve();
                    }
                }, 60000);

                child.on('close', (code) => {
                    if (finished) return;
                    finished = true;
                    clearTimeout(timer);
                    this.runningProcesses.delete(id);
                    const elapsed = ((Date.now() - startTime) / 1000).toFixed(3);
                    ws.send(JSON.stringify({
                        type: 'exit',
                        code: code !== null ? code : 0,
                        status: code === 0 ? 'Accepted' : 'Runtime Error (NZEC)',
                        time: elapsed
                    }));
                    resolve();
                });
            });

        } catch (err) {
            ws.send(JSON.stringify({ type: 'stderr', data: `Execution error: ${err.message}\r\n` }));
            ws.send(JSON.stringify({ type: 'exit', code: 1, status: 'Error' }));
        } finally {
            this.cleanup(workDir);
        }
    }

    // ==========================================
    // INTERACTIVE NODE / JAVASCRIPT EXECUTION
    // ==========================================
    async executeNode(id, code, stdin, ws) {
        const nodeBin = resolveCommand('node');
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });

        try {
            const srcFile = path.join(workDir, 'main.js');
            fs.writeFileSync(srcFile, code);

            const startTime = Date.now();
            const child = spawn(nodeBin, ['main.js'], {
                cwd: workDir,
                stdio: ['pipe', 'pipe', 'pipe'],
                windowsHide: true
            });

            this.runningProcesses.set(id, child);
            child.stdin?.on('error', () => {});

            child.stdout.on('data', d => {
                ws.send(JSON.stringify({ type: 'stdout', data: d.toString().replace(/\r\n/g, '\n').replace(/\n/g, '\r\n') }));
            });
            child.stderr.on('data', d => {
                ws.send(JSON.stringify({ type: 'stderr', data: d.toString().replace(/\r\n/g, '\n').replace(/\n/g, '\r\n') }));
            });

            if (stdin && stdin.length > 0) {
                child.stdin.write(stdin);
            }

            await new Promise((resolve) => {
                let finished = false;
                const timer = setTimeout(() => {
                    if (!finished) {
                        this.killProcess(id);
                        ws.send(JSON.stringify({ type: 'stderr', data: '\r\n[Time Limit Exceeded]\r\n' }));
                        ws.send(JSON.stringify({ type: 'exit', code: 124, status: 'Time Limit Exceeded' }));
                        resolve();
                    }
                }, 60000);

                child.on('close', (code) => {
                    if (finished) return;
                    finished = true;
                    clearTimeout(timer);
                    this.runningProcesses.delete(id);
                    const elapsed = ((Date.now() - startTime) / 1000).toFixed(3);
                    ws.send(JSON.stringify({
                        type: 'exit',
                        code: code !== null ? code : 0,
                        status: code === 0 ? 'Accepted' : 'Runtime Error (NZEC)',
                        time: elapsed
                    }));
                    resolve();
                });
            });

        } catch (err) {
            ws.send(JSON.stringify({ type: 'stderr', data: `Execution error: ${err.message}\r\n` }));
            ws.send(JSON.stringify({ type: 'exit', code: 1, status: 'Error' }));
        } finally {
            this.cleanup(workDir);
        }
    }

    // ==========================================
    // INTERACTIVE JAVA EXECUTION
    // ==========================================
    async executeJava(id, code, stdin, ws) {
        const javacBin = resolveCommand('javac');
        const javaBin = resolveCommand('java');
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });

        try {
            const classMatch = code.match(/public\s+class\s+([a-zA-Z0-9_]+)/);
            const className = classMatch ? classMatch[1] : 'Main';
            let finalCode = code;
            if (!classMatch && !code.includes('class Main')) {
                finalCode = `public class Main {\n${code}\n}`;
            }

            const srcFile = path.join(workDir, `${className}.java`);
            fs.writeFileSync(srcFile, finalCode);

            try {
                execSync(`"${javacBin}" "${srcFile}"`, {
                    cwd: workDir,
                    timeout: 12000,
                    stdio: ['pipe', 'pipe', 'pipe']
                });
            } catch (compErr) {
                const errText = compErr.stderr?.toString() || compErr.stdout?.toString() || compErr.message;
                ws.send(JSON.stringify({ type: 'stderr', data: errText.replace(/\n/g, '\r\n') }));
                ws.send(JSON.stringify({ type: 'exit', code: 1, status: 'Compilation Error' }));
                return;
            }

            const startTime = Date.now();
            const child = spawn(javaBin, ['-cp', '.', className], {
                cwd: workDir,
                stdio: ['pipe', 'pipe', 'pipe'],
                windowsHide: true
            });

            this.runningProcesses.set(id, child);
            child.stdin?.on('error', () => {});

            child.stdout.on('data', d => {
                ws.send(JSON.stringify({ type: 'stdout', data: d.toString().replace(/\r\n/g, '\n').replace(/\n/g, '\r\n') }));
            });
            child.stderr.on('data', d => {
                ws.send(JSON.stringify({ type: 'stderr', data: d.toString().replace(/\r\n/g, '\n').replace(/\n/g, '\r\n') }));
            });

            if (stdin && stdin.length > 0) {
                child.stdin.write(stdin);
            }

            await new Promise((resolve) => {
                let finished = false;
                const timer = setTimeout(() => {
                    if (!finished) {
                        this.killProcess(id);
                        ws.send(JSON.stringify({ type: 'stderr', data: '\r\n[Time Limit Exceeded]\r\n' }));
                        ws.send(JSON.stringify({ type: 'exit', code: 124, status: 'Time Limit Exceeded' }));
                        resolve();
                    }
                }, 60000);

                child.on('close', (code) => {
                    if (finished) return;
                    finished = true;
                    clearTimeout(timer);
                    this.runningProcesses.delete(id);
                    const elapsed = ((Date.now() - startTime) / 1000).toFixed(3);
                    ws.send(JSON.stringify({
                        type: 'exit',
                        code: code !== null ? code : 0,
                        status: code === 0 ? 'Accepted' : 'Runtime Error (NZEC)',
                        time: elapsed
                    }));
                    resolve();
                });
            });

        } catch (err) {
            ws.send(JSON.stringify({ type: 'stderr', data: `Execution error: ${err.message}\r\n` }));
            ws.send(JSON.stringify({ type: 'exit', code: 1, status: 'Error' }));
        } finally {
            this.cleanup(workDir);
        }
    }

    // ==========================================
    // POSTGRESQL ISOLATED EXECUTION (PGlite)
    // ==========================================
    async executePostgres(id, code, ws) {
        try {
            const { PGlite } = require('@electric-sql/pglite');
            const db = new PGlite();

            const results = await db.exec(code);
            
            let outputText = '';
            for (const res of results) {
                if (res.rows && res.rows.length > 0) {
                    const headers = Object.keys(res.rows[0]);
                    const colWidths = {};
                    headers.forEach(h => colWidths[h] = h.length);
                    res.rows.forEach(row => {
                        headers.forEach(h => {
                            const val = row[h] === null ? 'NULL' : String(row[h]);
                            colWidths[h] = Math.max(colWidths[h], val.length);
                        });
                    });
                    const headerLine = headers.map(h => h.padEnd(colWidths[h])).join(' | ');
                    const sepLine = headers.map(h => '-'.repeat(colWidths[h])).join('-+-');
                    const rowLines = res.rows.map(row => {
                        return headers.map(h => {
                            const val = row[h] === null ? 'NULL' : String(row[h]);
                            return val.padEnd(colWidths[h]);
                        }).join(' | ');
                    });
                    outputText += `${headerLine}\n${sepLine}\n${rowLines.join('\n')}\n(${res.rows.length} row${res.rows.length === 1 ? '' : 's'})\n\n`;
                } else if (res.command) {
                    const countStr = res.affectedRows !== undefined ? ` ${res.affectedRows}` : '';
                    outputText += `${res.command}${countStr}\n`;
                }
            }

            if (!outputText.trim()) {
                outputText = 'Query executed successfully with no output.\n';
            }

            ws.send(JSON.stringify({ type: 'stdout', data: outputText.replace(/\n/g, '\r\n') }));
            ws.send(JSON.stringify({ type: 'exit', code: 0 }));
            await db.close();

        } catch (err) {
            ws.send(JSON.stringify({ 
                type: 'stderr', 
                data: `PostgreSQL Error: ${err.message}\r\n` 
            }));
            ws.send(JSON.stringify({ type: 'exit', code: 1 }));
        }
    }

    // ==========================================
    // MYSQL ISOLATED EXECUTION (Ephemeral DB)
    // ==========================================
    async executeMysql(id, code, ws) {
        const mysqlBin = resolveCommand('mysql');
        const dbName = `sandbox_${crypto.randomUUID().replace(/-/g, '_').slice(0, 16)}`;
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });

        try {
            // Create ephemeral sandbox DB
            try {
                execSync(`"${mysqlBin}" -h 127.0.0.1 -u root -e "CREATE DATABASE IF NOT EXISTS ${dbName};"`, { timeout: 4000 });
            } catch (createErr) {
                ws.send(JSON.stringify({
                    type: 'stderr',
                    data: `MySQL server unavailable or connection refused: ${createErr.message}\r\n`
                }));
                ws.send(JSON.stringify({ type: 'exit', code: 1 }));
                return;
            }

            const sqlFile = path.join(workDir, 'query.sql');
            fs.writeFileSync(sqlFile, code);

            const child = spawn(mysqlBin, ['-h', '127.0.0.1', '-u', 'root', dbName], {
                cwd: workDir,
                stdio: ['pipe', 'pipe', 'pipe'],
                windowsHide: true
            });

            this.runningProcesses.set(id, child);

            child.stdout.on('data', d => ws.send(JSON.stringify({ type: 'stdout', data: d.toString() })));
            child.stderr.on('data', d => ws.send(JSON.stringify({ type: 'stderr', data: d.toString() })));

            child.stdin.write(code);
            child.stdin.end();

            await new Promise((resolve) => {
                child.on('close', (code) => {
                    this.runningProcesses.delete(id);
                    ws.send(JSON.stringify({ type: 'exit', code: code || 0 }));
                    resolve();
                });
            });

        } catch (err) {
            ws.send(JSON.stringify({ type: 'stderr', data: `MySQL Execution Error: ${err.message}\r\n` }));
            ws.send(JSON.stringify({ type: 'exit', code: 1 }));
        } finally {
            // Drop ephemeral DB to clean up completely
            try {
                execSync(`"${mysqlBin}" -h 127.0.0.1 -u root -e "DROP DATABASE IF EXISTS ${dbName};"`, { timeout: 4000, stdio: 'ignore' });
            } catch (_) {}
            this.cleanup(workDir);
        }
    }

    // ==========================================
    // MONGODB MQL ISOLATED EXECUTION (Ephemeral DB)
    // ==========================================
    async executeMql(id, code, ws) {
        const mongoshBin = resolveCommand('mongosh');
        const dbName = `sandbox_${crypto.randomUUID().replace(/-/g, '_').slice(0, 16)}`;
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });

        try {
            const mongoUri = `mongodb://127.0.0.1:27017/${dbName}`;
            let scriptCode = `db = db.getSiblingDB("${dbName}");\n` + code + `\nquit();\n`;

            const child = spawn(mongoshBin, ['--quiet', mongoUri], {
                cwd: workDir,
                stdio: ['pipe', 'pipe', 'pipe'],
                windowsHide: true
            });

            this.runningProcesses.set(id, child);

            child.stdout.on('data', (d) => {
                const text = d.toString().replace(/^[a-zA-Z0-9_.-]+>\s*(?:\|\s*)*/gm, '');
                if (text.trim()) ws.send(JSON.stringify({ type: 'stdout', data: text }));
            });
            child.stderr.on('data', d => ws.send(JSON.stringify({ type: 'stderr', data: d.toString() })));

            child.stdin.write(scriptCode);
            child.stdin.end();

            await new Promise((resolve) => {
                child.on('close', (code) => {
                    this.runningProcesses.delete(id);
                    ws.send(JSON.stringify({ type: 'exit', code: code || 0 }));
                    resolve();
                });
            });

        } catch (err) {
            ws.send(JSON.stringify({ type: 'stderr', data: `MQL Execution Error: ${err.message}\r\n` }));
            ws.send(JSON.stringify({ type: 'exit', code: 1 }));
        } finally {
            // Drop sandbox DB
            try {
                execSync(`"${mongoshBin}" --quiet "mongodb://127.0.0.1:27017/${dbName}" --eval "db.dropDatabase();"`, { timeout: 4000, stdio: 'ignore' });
            } catch (_) {}
            this.cleanup(workDir);
        }
    }

    // ==========================================
    // VHDL SIMULATION (GHDL)
    // ==========================================
    async executeVhdl(id, code, ws) {
        const ghdlBin = resolveCommand('ghdl');
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });

        try {
            const vhdFile = path.join(workDir, 'main.vhd');
            fs.writeFileSync(vhdFile, code);

            // Detect top entity name from source code
            const entityMatch = code.match(/entity\s+([a-zA-Z0-9_]+)\s+is/i);
            const entityName = entityMatch ? entityMatch[1] : 'main';

            // Compile analysis step
            try {
                const compileOut = execSync(`"${ghdlBin}" -a main.vhd`, {
                    cwd: workDir,
                    timeout: 8000,
                    stdio: ['pipe', 'pipe', 'pipe']
                });
                if (compileOut && compileOut.length > 0) {
                    ws.send(JSON.stringify({ type: 'stdout', data: compileOut.toString() }));
                }
            } catch (compErr) {
                const errText = compErr.stderr?.toString() || compErr.stdout?.toString() || compErr.message;
                ws.send(JSON.stringify({ type: 'stderr', data: `VHDL Compilation Error:\r\n${errText}\r\n` }));
                ws.send(JSON.stringify({ type: 'exit', code: 1 }));
                return;
            }

            // Run simulation step
            const child = spawn(ghdlBin, ['-r', entityName], {
                cwd: workDir,
                stdio: ['pipe', 'pipe', 'pipe'],
                windowsHide: true
            });

            this.runningProcesses.set(id, child);

            child.stdout.on('data', d => ws.send(JSON.stringify({ type: 'stdout', data: d.toString() })));
            child.stderr.on('data', d => ws.send(JSON.stringify({ type: 'stderr', data: d.toString() })));

            await new Promise((resolve) => {
                child.on('close', (code) => {
                    this.runningProcesses.delete(id);
                    ws.send(JSON.stringify({ type: 'exit', code: code || 0 }));
                    resolve();
                });
            });

        } catch (err) {
            ws.send(JSON.stringify({ type: 'stderr', data: `VHDL Simulation Error: ${err.message}\r\n` }));
            ws.send(JSON.stringify({ type: 'exit', code: 1 }));
        } finally {
            this.cleanup(workDir);
        }
    }

    // ==========================================
    // VERILOG SIMULATION (Icarus Verilog + VVP)
    // ==========================================
    async executeVerilog(id, code, ws) {
        const iverilogBin = resolveCommand('iverilog');
        const vvpBin = resolveCommand('vvp');
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });

        try {
            const vFile = path.join(workDir, 'main.v');
            const vvpFile = path.join(workDir, 'main.vvp');
            fs.writeFileSync(vFile, code);

            // Compile step
            try {
                const compileOut = execSync(`"${iverilogBin}" -o main.vvp main.v`, {
                    cwd: workDir,
                    timeout: 8000,
                    stdio: ['pipe', 'pipe', 'pipe']
                });
                if (compileOut && compileOut.length > 0) {
                    ws.send(JSON.stringify({ type: 'stdout', data: compileOut.toString() }));
                }
            } catch (compErr) {
                const errText = compErr.stderr?.toString() || compErr.stdout?.toString() || compErr.message;
                ws.send(JSON.stringify({ type: 'stderr', data: `Verilog Compilation Error:\r\n${errText}\r\n` }));
                ws.send(JSON.stringify({ type: 'exit', code: 1 }));
                return;
            }

            // Run simulation step
            const child = spawn(vvpBin, ['main.vvp'], {
                cwd: workDir,
                stdio: ['pipe', 'pipe', 'pipe'],
                windowsHide: true
            });

            this.runningProcesses.set(id, child);

            child.stdout.on('data', d => ws.send(JSON.stringify({ type: 'stdout', data: d.toString() })));
            child.stderr.on('data', d => ws.send(JSON.stringify({ type: 'stderr', data: d.toString() })));

            await new Promise((resolve) => {
                child.on('close', (code) => {
                    this.runningProcesses.delete(id);
                    ws.send(JSON.stringify({ type: 'exit', code: code || 0 }));
                    resolve();
                });
            });

        } catch (err) {
            ws.send(JSON.stringify({ type: 'stderr', data: `Verilog Simulation Error: ${err.message}\r\n` }));
            ws.send(JSON.stringify({ type: 'exit', code: 1 }));
        } finally {
            this.cleanup(workDir);
        }
    }

    // ==========================================
    // JULIA EXECUTION
    // ==========================================
    async executeJulia(id, code, stdin, ws) {
        const juliaBin = resolveCommand('julia');
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });

        try {
            const jlFile = path.join(workDir, 'main.jl');
            fs.writeFileSync(jlFile, code);

            const child = spawn(juliaBin, ['main.jl'], {
                cwd: workDir,
                stdio: ['pipe', 'pipe', 'pipe'],
                windowsHide: true
            });

            this.runningProcesses.set(id, child);

            child.stdout.on('data', d => ws.send(JSON.stringify({ type: 'stdout', data: d.toString() })));
            child.stderr.on('data', d => ws.send(JSON.stringify({ type: 'stderr', data: d.toString() })));

            if (stdin && stdin.length > 0) {
                child.stdin.write(stdin);
            }
            child.stdin.end();

            await new Promise((resolve) => {
                const timeoutId = setTimeout(() => {
                    this.killProcess(id);
                    ws.send(JSON.stringify({ type: 'stderr', data: '\r\n[Time Limit Exceeded (15s)]\r\n' }));
                    ws.send(JSON.stringify({ type: 'exit', code: 1 }));
                    resolve();
                }, 15000);

                child.on('close', (code) => {
                    clearTimeout(timeoutId);
                    this.runningProcesses.delete(id);
                    ws.send(JSON.stringify({ type: 'exit', code: code || 0 }));
                    resolve();
                });
            });

        } catch (err) {
            ws.send(JSON.stringify({ type: 'stderr', data: `Julia Execution Error: ${err.message}\r\n` }));
            ws.send(JSON.stringify({ type: 'exit', code: 1 }));
        } finally {
            this.cleanup(workDir);
        }
    }

    // ==========================================
    // POWERSHELL EXECUTION
    // ==========================================
    async executePowerShell(id, code, stdin, ws) {
        const psBin = isWin ? 'pwsh.exe' : 'pwsh';
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });

        try {
            const psFile = path.join(workDir, 'main.ps1');
            fs.writeFileSync(psFile, code);

            const child = spawn(psBin, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'main.ps1'], {
                cwd: workDir,
                stdio: ['pipe', 'pipe', 'pipe'],
                windowsHide: true
            });

            this.runningProcesses.set(id, child);

            child.stdout.on('data', d => ws.send(JSON.stringify({ type: 'stdout', data: d.toString() })));
            child.stderr.on('data', d => ws.send(JSON.stringify({ type: 'stderr', data: d.toString() })));

            if (stdin && stdin.length > 0) {
                child.stdin.write(stdin);
            }
            child.stdin.end();

            await new Promise((resolve) => {
                const timeoutId = setTimeout(() => {
                    this.killProcess(id);
                    ws.send(JSON.stringify({ type: 'stderr', data: '\r\n[Time Limit Exceeded (15s)]\r\n' }));
                    ws.send(JSON.stringify({ type: 'exit', code: 1 }));
                    resolve();
                }, 15000);

                child.on('close', (code) => {
                    clearTimeout(timeoutId);
                    this.runningProcesses.delete(id);
                    ws.send(JSON.stringify({ type: 'exit', code: code || 0 }));
                    resolve();
                });
            });

        } catch (err) {
            ws.send(JSON.stringify({ type: 'stderr', data: `PowerShell Execution Error: ${err.message}\r\n` }));
            ws.send(JSON.stringify({ type: 'exit', code: 1 }));
        } finally {
            this.cleanup(workDir);
        }
    }

    // ==========================================
    // HTTP EXECUTE WRAPPER (for /api/execute)
    // ==========================================
    async executeHttp(language, code, stdin) {
        return new Promise(async (resolve) => {
            const id = crypto.randomUUID();
            let stdout = '';
            let stderr = '';
            let compileOutput = '';
            let exitCode = 0;
            let status = 'Accepted';
            let execTime = null;
            let execMemory = null;

            const mockWs = {
                send: (msgStr) => {
                    try {
                        const msg = JSON.parse(msgStr);
                        if (msg.type === 'stdout') stdout += msg.data;
                        if (msg.type === 'stderr') {
                            stderr += msg.data;
                            if (msg.data.includes('[Compilation Error') || msg.data.includes('error:') || msg.data.includes('Error:')) {
                                compileOutput += msg.data;
                            }
                        }
                        if (msg.type === 'exit') {
                            exitCode = msg.code !== undefined ? msg.code : 0;
                            status = msg.status || (exitCode === 0 ? 'Accepted' : 'Error');
                            execTime = msg.time || null;
                            execMemory = msg.memory || null;
                            resolve({
                                success: exitCode === 0,
                                stdout,
                                stderr,
                                compile_output: compileOutput,
                                exit_code: exitCode,
                                status,
                                execution_time: execTime,
                                memory: execMemory,
                                error: exitCode !== 0 ? (stderr || status) : null,
                                output: (stdout + (stderr ? (stdout ? '\n' : '') + stderr : '')).trim()
                            });
                        }
                    } catch (_) {}
                }
            };

            try {
                await this.execute(id, language, code, stdin, mockWs);
            } catch (err) {
                resolve({
                    success: false,
                    stdout: '',
                    stderr: err.message,
                    compile_output: '',
                    exit_code: 1,
                    status: 'Error',
                    execution_time: null,
                    memory: null,
                    error: err.message,
                    output: `Execution error: ${err.message}`
                });
            }
        });
    }

    writeStdin(id, data) {
        const child = this.runningProcesses.get(id);
        if (child && child.stdin && !child.stdin.destroyed && child.stdin.writable) {
            try {
                child.stdin.write(data, () => {});
            } catch (_) {}
        }
    }

    killProcess(id) {
        const child = this.runningProcesses.get(id);
        if (child) {
            try {
                if (isWin) {
                    execSync(`taskkill /pid ${child.pid} /t /f`, { stdio: 'ignore' });
                } else {
                    child.kill('SIGKILL');
                }
            } catch (_) {}
            this.runningProcesses.delete(id);
        }
    }

    cleanup(workDir) {
        try {
            if (fs.existsSync(workDir)) {
                fs.rmSync(workDir, { recursive: true, force: true });
            }
        } catch (_) {}
    }
}

module.exports = new ExecutionManager();
