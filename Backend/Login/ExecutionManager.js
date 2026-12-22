const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');
const https = require('https');
const crypto = require('crypto');
const { spawn, execFileSync, execSync } = require('child_process');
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

// Reusable HTTP agents with Keep-Alive
const httpAgent = new http.Agent({ keepAlive: true, maxSockets: 50 });
const httpsAgent = new https.Agent({ keepAlive: true, maxSockets: 50 });
const remoteClient = axios.create({
    httpAgent,
    httpsAgent,
    timeout: 15000,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
    }
});

const CUSTOM_JUDGE0_URL = (process.env.JUDGE0_URL || '').trim().replace(/\/+$/, '');
const JUDGE0_BASE_URL = CUSTOM_JUDGE0_URL || 'https://ce.judge0.com';
const JUDGE0_EXTRA_URL = (process.env.JUDGE0_EXTRA_URL || 'https://extra-ce.judge0.com').trim().replace(/\/+$/, '');
const WANDBOX_URL = (process.env.WANDBOX_URL || 'https://wandbox.org/api/compile.json').trim();

// Single source of truth loaded from centralized languagesConfig.json
const languagesConfig = require('./config/languagesConfig.json');
const JUDGE0_LANGUAGE_MAP = {};
const LANGUAGE_CONFIG_MAP = {};

languagesConfig.forEach(lang => {
    const id = lang.id.toLowerCase();
    LANGUAGE_CONFIG_MAP[id] = lang;
    LANGUAGE_CONFIG_MAP[lang.name.toLowerCase()] = lang;
    if (lang.generationLanguage) {
        LANGUAGE_CONFIG_MAP[lang.generationLanguage.toLowerCase()] = lang;
    }
    if (lang.aliases) {
        lang.aliases.forEach(alias => {
            LANGUAGE_CONFIG_MAP[alias.toLowerCase()] = lang;
        });
    }
    if (lang.executionProvider === 'judge0' && lang.judge0Id) {
        JUDGE0_LANGUAGE_MAP[id] = lang.judge0Id;
    }
});

// Judge0 Extra CE language IDs (secondary remote fallback)
const JUDGE0_EXTRA_LANGUAGE_MAP = {
    csharp: 30,   // C# (.NET Core SDK 8.0.302)
    fsharp: 24,   // F# (.NET Core SDK 3.1.406)
    vbnet: 20,    // VB.NET (vbnc)
    c: 1,         // C (Clang 10)
    cpp: 2,       // C++ (Clang 10)
    java: 4,      // Java (OpenJDK 14)
};

// Wandbox compilers (verified working fallback compilers; excludes broken swift-6.0.1 catatonit)
const WANDBOX_COMPILER_MAP = {
    c: 'gcc-head-c',
    cpp: 'gcc-head',
    csharp: 'mono-6.12.0.199',
    erlang: 'erlang-27.1',
    elixir: 'elixir-1.17.3',
    haskell: 'ghc-9.10.1',
    java: 'openjdk-jdk-22+36',
    rust: 'rust-1.100.0',
    python: 'cpython-head',
    ruby: 'ruby-4.0.2',
    scala: 'scala-3.5.1',
    groovy: 'groovy-4.0.23',
    javascript: 'nodejs-20.17.0',
    perl: 'perl-5.44.0',
    php: 'php-8.3.12',
    lua: 'lua-5.4.7',
    sql: 'sqlite-3.46.1',
    lisp: 'clisp-2.49',
    go: 'go-1.27.4',
    bash: 'bash',
    shell: 'bash',
    r: 'r-4.4.1',
    typescript: 'typescript-5.6.2',
    julia: 'julia-1.10.5',
};

const INSTALL_HINTS = {
    swift: 'Install Swift for Windows (https://www.swift.org/install/windows/) or configure a self-hosted JUDGE0_URL in Backend/Login/.env.',
    fsharp: 'Install .NET SDK (winget install Microsoft.DotNet.SDK.8) to enable `dotnet fsi`, or configure a self-hosted JUDGE0_URL.',
    cobol: 'Install GnuCOBOL (cobc) or configure a self-hosted JUDGE0_URL in Backend/Login/.env.',
    dart: 'Install Dart SDK (winget install Dart.DartSDK) or configure a self-hosted JUDGE0_URL.',
    csharp: 'Install .NET SDK (winget install Microsoft.DotNet.SDK.8) or ensure C# compiler (csc.exe) is available.',
    vbnet: 'Install .NET SDK or ensure Visual Basic compiler (vbc.exe) is available.',
    'objective-c': 'Install Clang/GNUstep or configure a self-hosted JUDGE0_URL.',
    assembly: 'Linux x86 ELF assembly (int 0x80 / syscall) requires a Linux runtime (Docker/WSL) or a healthy Judge0 server (JUDGE0_URL).',
};

const home = os.homedir();
const localAppData = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
const appData = process.env.APPDATA || path.join(home, 'AppData', 'Roaming');
const programFiles = process.env.ProgramFiles || 'C:\\Program Files';
const projectRoot = path.resolve(__dirname, '..', '..');

// Known Windows binary locations so execution works even when service PATH is incomplete
function getWinLibsBin() {
    const pkgRoot = path.join(localAppData, 'Microsoft', 'WinGet', 'Packages');
    if (!fs.existsSync(pkgRoot)) return null;
    try {
        const entry = fs.readdirSync(pkgRoot).find(d => d.startsWith('BrechtSanders.WinLibs'));
        if (entry) {
            const bin = path.join(pkgRoot, entry, 'mingw64', 'bin');
            if (fs.existsSync(bin)) return bin;
        }
    } catch (_) {}
    return null;
}

const winLibsBin = isWin ? getWinLibsBin() : null;

const KNOWN_WINDOWS_CANDIDATES = {
    gcc: [
        path.join(home, 'scoop', 'apps', 'gcc', 'current', 'bin', 'gcc.exe'),
        winLibsBin && path.join(winLibsBin, 'gcc.exe'),
        path.join(home, 'scoop', 'apps', 'msys2', 'current', 'mingw64', 'bin', 'gcc.exe'),
    ],
    'g++': [
        path.join(home, 'scoop', 'apps', 'gcc', 'current', 'bin', 'g++.exe'),
        winLibsBin && path.join(winLibsBin, 'g++.exe'),
        path.join(home, 'scoop', 'apps', 'msys2', 'current', 'mingw64', 'bin', 'g++.exe'),
    ],
    clang: [
        path.join(home, 'scoop', 'apps', 'msys2', 'current', 'mingw64', 'bin', 'clang.exe'),
        path.join(programFiles, 'LLVM', 'bin', 'clang.exe'),
    ],
    javac: [
        path.join(home, 'scoop', 'apps', 'openjdk', 'current', 'bin', 'javac.exe'),
    ],
    java: [
        path.join(home, 'scoop', 'apps', 'openjdk', 'current', 'bin', 'java.exe'),
    ],
    python: [
        path.join(localAppData, 'Programs', 'Python', 'Python312', 'python.exe'),
        path.join(localAppData, 'Programs', 'Python', 'Python311', 'python.exe'),
        path.join(localAppData, 'Programs', 'Python', 'Python310', 'python.exe'),
        path.join(home, 'scoop', 'apps', 'python', 'current', 'python.exe'),
    ],
    node: [
        path.join(programFiles, 'nodejs', 'node.exe'),
    ],
    tsc: [
        path.join(appData, 'npm', 'tsc.cmd'),
    ],
    go: [
        path.join(projectRoot, 'Backend', 'Login', 'go', 'bin', 'go.exe'),
        path.join(programFiles, 'Go', 'bin', 'go.exe'),
    ],
    rustc: [
        path.join(home, 'scoop', 'shims', 'rustc.exe'),
        path.join(home, '.cargo', 'bin', 'rustc.exe'),
    ],
    dotnet: [
        path.join(programFiles, 'dotnet', 'dotnet.exe'),
        path.join(home, '.dotnet', 'dotnet.exe'),
    ],
    csc: [
        'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe',
        'C:\\Windows\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe',
    ],
    vbc: [
        'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\vbc.exe',
        'C:\\Windows\\Microsoft.NET\\Framework\\v4.0.30319\\vbc.exe',
    ],
    php: [
        path.join(home, 'scoop', 'apps', 'php', 'current', 'php.exe'),
        path.join(home, 'scoop', 'shims', 'php.exe'),
    ],
    ruby: [
        path.join(home, 'scoop', 'apps', 'ruby', 'current', 'bin', 'ruby.exe'),
    ],
    dart: [
        path.join(localAppData, 'Programs', 'dart-sdk', 'bin', 'dart.exe'),
        path.join(home, 'scoop', 'apps', 'dart', 'current', 'dart-sdk', 'bin', 'dart.exe'),
    ],
    kotlinc: [
        path.join(home, 'scoop', 'apps', 'kotlin', 'current', 'bin', 'kotlinc.bat'),
        path.join(home, 'scoop', 'shims', 'kotlinc.cmd'),
    ],
    scalac: [
        path.join(home, 'scoop', 'apps', 'scala', 'current', 'bin', 'scalac.bat'),
        path.join(home, 'scoop', 'shims', 'scalac.cmd'),
    ],
    scala: [
        path.join(home, 'scoop', 'apps', 'scala', 'current', 'bin', 'scala.bat'),
        path.join(home, 'scoop', 'shims', 'scala.cmd'),
    ],
    Rscript: [
        path.join(home, 'scoop', 'apps', 'r', 'current', 'bin', 'Rscript.exe'),
        path.join(home, 'scoop', 'shims', 'rscript.exe'),
    ],
    julia: [
        path.join(home, 'scoop', 'apps', 'julia', 'current', 'bin', 'julia.exe'),
        path.join(home, 'scoop', 'shims', 'julia.exe'),
    ],
    perl: [
        path.join(home, 'scoop', 'apps', 'perl', 'current', 'perl', 'bin', 'perl.exe'),
    ],
    lua: [
        path.join(home, 'scoop', 'apps', 'lua', 'current', 'lua55.exe'),
        path.join(home, 'scoop', 'apps', 'lua', 'current', 'lua54.exe'),
        path.join(home, 'scoop', 'apps', 'lua', 'current', 'lua.exe'),
        path.join(home, 'scoop', 'shims', 'lua.exe'),
    ],
    runghc: [
        path.join(home, 'scoop', 'shims', 'runghc.exe'),
    ],
    ghc: [
        path.join(home, 'scoop', 'shims', 'ghc.exe'),
    ],
    elixir: [
        path.join(home, 'scoop', 'apps', 'elixir', 'current', 'bin', 'elixir.bat'),
    ],
    erlc: [
        path.join(home, 'scoop', 'shims', 'erlc.exe'),
    ],
    erl: [
        path.join(home, 'scoop', 'shims', 'erl.exe'),
    ],
    escript: [
        path.join(home, 'scoop', 'shims', 'escript.exe'),
    ],
    bash: [
        path.join(programFiles, 'Git', 'bin', 'bash.exe'),
        path.join(programFiles, 'Git', 'usr', 'bin', 'bash.exe'),
    ],
    pwsh: [
        path.join(home, 'scoop', 'apps', 'pwsh', 'current', 'pwsh.exe'),
        path.join(programFiles, 'PowerShell', '7', 'pwsh.exe'),
    ],
    powershell: [
        'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe',
    ],
    sqlite3: [
        path.join(home, 'scoop', 'apps', 'sqlite', 'current', 'sqlite3.exe'),
        path.join(home, 'scoop', 'shims', 'sqlite3.exe'),
    ],
    mysql: [
        path.join(home, 'scoop', 'apps', 'mysql', 'current', 'bin', 'mysql.exe'),
        path.join(home, 'scoop', 'shims', 'mysql.exe'),
    ],
    mongosh: [
        path.join(home, 'scoop', 'shims', 'mongosh.exe'),
    ],
    nasm: [
        winLibsBin && path.join(winLibsBin, 'nasm.exe'),
        path.join(home, 'scoop', 'shims', 'nasm.exe'),
    ],
    gfortran: [
        winLibsBin && path.join(winLibsBin, 'gfortran.exe'),
        path.join(home, 'scoop', 'apps', 'gcc', 'current', 'bin', 'gfortran.exe'),
    ],
    sbcl: [
        path.join(home, 'scoop', 'apps', 'sbcl', 'current', 'sbcl.exe'),
        path.join(home, 'scoop', 'shims', 'sbcl.exe'),
    ],
    swipl: [
        path.join(home, 'scoop', 'apps', 'swipl', 'current', 'bin', 'swipl.exe'),
        path.join(home, 'scoop', 'shims', 'swipl.exe'),
    ],
    octave: [
        path.join(home, 'scoop', 'apps', 'octave', 'current', 'mingw64', 'bin', 'octave-cli.exe'),
        path.join(home, 'scoop', 'shims', 'octave-cli.exe'),
    ],
    groovy: [
        path.join(home, 'scoop', 'apps', 'groovy', 'current', 'bin', 'groovy.bat'),
        path.join(home, 'scoop', 'shims', 'groovy.cmd'),
    ],
    ghdl: [
        path.join(home, 'scoop', 'apps', 'ghdl', 'current', 'bin', 'ghdl.exe'),
        path.join(home, 'scoop', 'shims', 'ghdl.exe'),
    ],
    iverilog: [
        path.join(home, 'scoop', 'apps', 'iverilog', 'current', 'bin', 'iverilog.exe'),
        path.join(home, 'scoop', 'shims', 'iverilog.exe'),
    ],
    vvp: [
        path.join(home, 'scoop', 'apps', 'iverilog', 'current', 'bin', 'vvp.exe'),
        path.join(home, 'scoop', 'shims', 'vvp.exe'),
    ],
    swiftc: [
        path.join(home, 'scoop', 'apps', 'swift', 'current', 'usr', 'bin', 'swiftc.exe'),
        path.join(localAppData, 'Programs', 'Swift', 'Toolchains', 'usr', 'bin', 'swiftc.exe'),
    ],
    cobc: [
        path.join(home, 'scoop', 'shims', 'cobc.exe'),
        'C:\\GnuCOBOL\\bin\\cobc.exe',
    ],
};

function hasWsl() {
    if (!isWin) return false;
    return Boolean(resolveCommand('wsl'));
}

function toWslPath(winPath) {
    const normalized = path.resolve(winPath).replace(/\\/g, '/');
    const m = normalized.match(/^([a-zA-Z]):\/(.*)$/);
    if (!m) return normalized;
    return `/mnt/${m[1].toLowerCase()}/${m[2]}`;
}

// Short-lived cache for command resolution (10s TTL for missing tools so installs take effect)
const resolvedCache = new Map();

function resolveCommand(cmd) {
    const cached = resolvedCache.get(cmd);
    if (cached && (cached.bin || Date.now() - cached.checkedAt < 10000)) {
        if (!cached.bin || fs.existsSync(cached.bin) || !path.isAbsolute(cached.bin)) {
            return cached.bin;
        }
    }

    let found = null;

    if (isWin) {
        const known = (KNOWN_WINDOWS_CANDIDATES[cmd] || []).filter(Boolean);
        for (const p of known) {
            if (fs.existsSync(p)) {
                found = p;
                break;
            }
        }
        if (!found) {
            try {
                const out = execFileSync('where.exe', [cmd], {
                    encoding: 'utf8',
                    timeout: 3000,
                    stdio: ['ignore', 'pipe', 'ignore']
                }).trim().split(/\r?\n/)[0];
                if (out && fs.existsSync(out.trim())) {
                    found = out.trim();
                }
            } catch (_) {}
        }
    } else {
        try {
            const out = execFileSync('which', [cmd], {
                encoding: 'utf8',
                timeout: 3000,
                stdio: ['ignore', 'pipe', 'ignore']
            }).trim().split(/\r?\n/)[0];
            if (out) found = out.trim();
        } catch (_) {}
    }

    resolvedCache.set(cmd, { bin: found, checkedAt: Date.now() });
    return found;
}

function safeSend(ws, payload) {
    if (!ws || typeof ws.send !== 'function') return;
    // WebSocket.OPEN === 1; mockWs has no readyState
    if (ws.readyState !== undefined && ws.readyState !== 1) return;
    try {
        ws.send(JSON.stringify(payload));
    } catch (_) {}
}

function toCrlf(text) {
    return String(text).replace(/\r\n/g, '\n').replace(/\n/g, '\r\n');
}

function formatRemoteHttpError(engineName, err) {
    if (err.response) {
        const status = err.response.status;
        if (status === 502) return `${engineName} returned HTTP 502 Bad Gateway (remote service is temporarily down).`;
        if (status === 503) return `${engineName} returned HTTP 503 Service Unavailable.`;
        if (status === 504) return `${engineName} returned HTTP 504 Gateway Timeout.`;
        if (status === 429) return `${engineName} returned HTTP 429 Too Many Requests (rate limited).`;
        const data = err.response.data;
        if (typeof data === 'object' && data !== null) {
            const detail = data.error || data.message || JSON.stringify(data).slice(0, 200);
            return `${engineName} returned HTTP ${status}: ${detail}`;
        }
        return `${engineName} returned HTTP ${status}.`;
    }
    if (err.code === 'ECONNABORTED') return `${engineName} request timed out.`;
    if (err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED') return `${engineName} is unreachable (${err.code}).`;
    return `${engineName} error: ${err.message}`;
}

function isTransientRemoteError(err) {
    if (!err) return false;
    const status = err.response?.status;
    return (
        status === 502 ||
        status === 503 ||
        status === 504 ||
        status === 429 ||
        err.code === 'ECONNRESET' ||
        err.code === 'ETIMEDOUT' ||
        err.code === 'ECONNABORTED' ||
        err.code === 'ENOTFOUND' ||
        err.code === 'ECONNREFUSED'
    );
}

function isValidIdentifier(name) {
    return typeof name === 'string' && /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name);
}

function normalizeLanguage(language) {
    const raw = String(language || '').toLowerCase().trim();
    const cfg = LANGUAGE_CONFIG_MAP[raw];
    return cfg ? cfg.id.toLowerCase() : raw;
}

class ExecutionManager {
    constructor() {
        this.runningProcesses = new Map(); // id -> child process
    }

    // Report actual availability of all 43 configured languages
    getRuntimeStatus() {
        const localCheckMap = {
            c: () => Boolean(resolveCommand('gcc')),
            cpp: () => Boolean(resolveCommand('g++')),
            java: () => Boolean(resolveCommand('javac') && resolveCommand('java')),
            python: () => Boolean(resolveCommand('python') || resolveCommand('python3')),
            javascript: () => Boolean(resolveCommand('node')),
            typescript: () => Boolean(resolveCommand('node')),
            html: () => true,
            css: () => true,
            go: () => Boolean(resolveCommand('go')),
            rust: () => Boolean(resolveCommand('rustc')),
            csharp: () => Boolean(resolveCommand('dotnet') || resolveCommand('csc')),
            php: () => Boolean(resolveCommand('php')),
            ruby: () => Boolean(resolveCommand('ruby')),
            swift: () => Boolean(resolveCommand('swiftc')),
            kotlin: () => Boolean(resolveCommand('kotlinc') && resolveCommand('java')),
            dart: () => Boolean(resolveCommand('dart')),
            scala: () => Boolean(resolveCommand('scala') || resolveCommand('scalac')),
            r: () => Boolean(resolveCommand('Rscript')),
            julia: () => Boolean(resolveCommand('julia')),
            perl: () => Boolean(resolveCommand('perl')),
            lua: () => Boolean(resolveCommand('lua')),
            haskell: () => Boolean(resolveCommand('runghc') || resolveCommand('ghc')),
            elixir: () => Boolean(resolveCommand('elixir')),
            erlang: () => Boolean((resolveCommand('erlc') && resolveCommand('erl')) || resolveCommand('escript')),
            fsharp: () => Boolean(resolveCommand('dotnet')),
            'objective-c': () => Boolean(resolveCommand('clang')),
            vbnet: () => Boolean(resolveCommand('vbc')),
            bash: () => Boolean(resolveCommand('bash')),
            shell: () => Boolean(resolveCommand('bash')),
            powershell: () => Boolean(resolveCommand('pwsh') || resolveCommand('powershell')),
            sql: () => Boolean(resolveCommand('sqlite3')),
            postgresql: () => true, // PGlite in-process
            mysql: () => Boolean(resolveCommand('mysql')),
            mql: () => Boolean(resolveCommand('mongosh')),
            assembly: () => (!isWin && Boolean(resolveCommand('nasm'))) || (isWin && Boolean(resolveCommand('nasm')) && hasWsl()),
            fortran: () => Boolean(resolveCommand('gfortran')),
            cobol: () => Boolean(resolveCommand('cobc')),
            lisp: () => Boolean(resolveCommand('sbcl')),
            prolog: () => Boolean(resolveCommand('swipl')),
            matlab: () => Boolean(resolveCommand('octave')),
            groovy: () => Boolean(resolveCommand('groovy')),
            vhdl: () => Boolean(resolveCommand('ghdl')),
            verilog: () => Boolean(resolveCommand('iverilog') && resolveCommand('vvp')),
        };

        return languagesConfig.map(lang => {
            const id = lang.id.toLowerCase();
            const hasLocal = localCheckMap[id] ? localCheckMap[id]() : false;
            return {
                id: lang.id,
                name: lang.name,
                localAvailable: hasLocal,
                judge0Id: JUDGE0_LANGUAGE_MAP[id] || null,
                judge0ExtraId: JUDGE0_EXTRA_LANGUAGE_MAP[id] || null,
                wandboxCompiler: WANDBOX_COMPILER_MAP[id] || null,
                installHint: hasLocal ? null : (INSTALL_HINTS[id] || null),
            };
        });
    }

    async execute(id, language, code, stdin, ws, options = {}) {
        const canonicalLang = normalizeLanguage(language);
        const closeStdin = Boolean(options.closeStdin);
        const safeCode = typeof code === 'string' ? code : '';
        const safeStdin = typeof stdin === 'string' ? stdin : '';

        if (!canonicalLang) {
            safeSend(ws, { type: 'stderr', data: 'Error: Language is required.\r\n' });
            safeSend(ws, { type: 'exit', code: 1, status: 'Error' });
            return;
        }

        if (!safeCode.trim()) {
            safeSend(ws, { type: 'stderr', data: 'Error: Source code cannot be empty.\r\n' });
            safeSend(ws, { type: 'exit', code: 1, status: 'Error' });
            return;
        }

        // 1. Browser preview languages (HTML & CSS)
        if (canonicalLang === 'html' || canonicalLang === 'css') {
            safeSend(ws, {
                type: 'stdout',
                data: `[Web Preview] ${canonicalLang.toUpperCase()} code is previewed directly in the browser preview frame.\r\n`
            });
            safeSend(ws, { type: 'exit', code: 0, status: 'Accepted', time: '0.000' });
            return;
        }

        // 2. If user explicitly configured a custom self-hosted JUDGE0_URL, try it first
        if (CUSTOM_JUDGE0_URL && JUDGE0_LANGUAGE_MAP[canonicalLang]) {
            const remoteOutcome = await this.tryJudge0(
                CUSTOM_JUDGE0_URL,
                'Custom Judge0',
                JUDGE0_LANGUAGE_MAP[canonicalLang],
                canonicalLang,
                safeCode,
                safeStdin,
                ws
            );
            if (remoteOutcome.handled) return;
            console.warn(`[execute] Custom Judge0 failed for ${canonicalLang}: ${remoteOutcome.error}. Falling back to local runtime.`);
        }

        // 3. Try local compiler/runtime (fast, zero 502s, interactive stdin support)
        const localResult = await this.tryLocalExecution(id, canonicalLang, safeCode, safeStdin, ws, closeStdin);
        if (localResult.handled) return;

        // 4. Remote real-engine fallback chain (only when local runtime is unavailable or failed to spawn)
        const errors = [];
        if (localResult.reason) errors.push(localResult.reason);

        const judge0Id = JUDGE0_LANGUAGE_MAP[canonicalLang];
        if (judge0Id && !CUSTOM_JUDGE0_URL) {
            const j0 = await this.tryJudge0(JUDGE0_BASE_URL, 'Judge0 CE', judge0Id, canonicalLang, safeCode, safeStdin, ws);
            if (j0.handled) return;
            errors.push(j0.error);
        }

        const extraId = JUDGE0_EXTRA_LANGUAGE_MAP[canonicalLang];
        if (extraId) {
            const jExtra = await this.tryJudge0(JUDGE0_EXTRA_URL, 'Judge0 Extra CE', extraId, canonicalLang, safeCode, safeStdin, ws);
            if (jExtra.handled) return;
            errors.push(jExtra.error);
        }

        const wandboxCompiler = WANDBOX_COMPILER_MAP[canonicalLang];
        if (wandboxCompiler && !localResult.skipWandbox) {
            const wb = await this.tryWandbox(wandboxCompiler, canonicalLang, safeCode, safeStdin, ws);
            if (wb.handled) return;
            errors.push(wb.error);
        }

        // 5. All real engines failed — report honest error with actionable hint (never fake output!)
        const hint = INSTALL_HINTS[canonicalLang] ? `\r\nHint: ${INSTALL_HINTS[canonicalLang]}` : '';
        const detail = errors.length > 0 ? errors.join('\r\n') : `No runtime available for '${language}'.`;
        console.error(`[execute] All execution engines failed for ${canonicalLang}: ${detail}`);
        safeSend(ws, {
            type: 'stderr',
            data: `Execution unavailable for '${language}'.\r\n${detail}${hint}\r\n`
        });
        safeSend(ws, { type: 'exit', code: 1, status: 'Runtime Unavailable' });
    }

    // ==========================================
    // LOCAL EXECUTION DISPATCH (All 43 languages)
    // ==========================================
    async tryLocalExecution(id, lang, code, stdin, ws, closeStdin) {
        switch (lang) {
            case 'c': return this.execC(id, code, stdin, ws, closeStdin);
            case 'cpp': return this.execCpp(id, code, stdin, ws, closeStdin);
            case 'java': return this.execJava(id, code, stdin, ws, closeStdin);
            case 'python': return this.execPython(id, code, stdin, ws, closeStdin);
            case 'javascript': return this.execNode(id, code, stdin, ws, closeStdin);
            case 'typescript': return this.execTypeScript(id, code, stdin, ws, closeStdin);
            case 'go': return this.execGo(id, code, stdin, ws, closeStdin);
            case 'rust': return this.execRust(id, code, stdin, ws, closeStdin);
            case 'csharp': return this.execCSharp(id, code, stdin, ws, closeStdin);
            case 'vbnet': return this.execVbNet(id, code, stdin, ws, closeStdin);
            case 'php': return this.execSimpleScript(id, 'php', 'main.php', [], code, stdin, ws, closeStdin, 15000);
            case 'ruby': return this.execSimpleScript(id, 'ruby', 'main.rb', [], code, stdin, ws, closeStdin, 15000);
            case 'dart': return this.execDart(id, code, stdin, ws, closeStdin);
            case 'kotlin': return this.execKotlin(id, code, stdin, ws, closeStdin);
            case 'scala': return this.execScala(id, code, stdin, ws, closeStdin);
            case 'r': return this.execSimpleScript(id, 'Rscript', 'main.R', ['--vanilla'], code, stdin, ws, closeStdin, 15000);
            case 'julia': return this.execSimpleScript(id, 'julia', 'main.jl', [], code, stdin, ws, closeStdin, 25000);
            case 'perl': return this.execSimpleScript(id, 'perl', 'main.pl', [], code, stdin, ws, closeStdin, 15000);
            case 'lua': return this.execLua(id, code, stdin, ws, closeStdin);
            case 'haskell': return this.execHaskell(id, code, stdin, ws, closeStdin);
            case 'elixir': return this.execElixir(id, code, stdin, ws, closeStdin);
            case 'erlang': return this.execErlang(id, code, stdin, ws, closeStdin);
            case 'fsharp': return this.execFSharp(id, code, stdin, ws, closeStdin);
            case 'objective-c': return this.execObjectiveC(id, code, stdin, ws, closeStdin);
            case 'bash':
            case 'shell': return this.execBash(id, code, stdin, ws, closeStdin);
            case 'powershell': return this.execPowerShell(id, code, stdin, ws, closeStdin);
            case 'sql': return this.execSqlite(id, code, ws);
            case 'postgresql': return this.execPostgres(id, code, ws);
            case 'mysql': return this.execMysql(id, code, ws);
            case 'mql': return this.execMql(id, code, ws);
            case 'assembly': return this.execAssembly(id, code, stdin, ws, closeStdin);
            case 'fortran': return this.execFortran(id, code, stdin, ws, closeStdin);
            case 'cobol': return this.execCobol(id, code, stdin, ws, closeStdin);
            case 'lisp': return this.execSimpleScript(id, 'sbcl', 'main.lisp', ['--script'], code, stdin, ws, closeStdin, 15000);
            case 'prolog': return this.execProlog(id, code, stdin, ws, closeStdin);
            case 'matlab': return this.execMatlab(id, code, stdin, ws, closeStdin);
            case 'groovy': return this.execGroovy(id, code, stdin, ws, closeStdin);
            case 'vhdl': return this.execVhdl(id, code, ws);
            case 'verilog': return this.execVerilog(id, code, ws);
            case 'swift': return this.execSwift(id, code, stdin, ws, closeStdin);
            default:
                return { handled: false, reason: `No local execution handler configured for '${lang}'.` };
        }
    }

    // Generic process runner with guaranteed exit event, timeout kill, and error handling
    async runProcess({ id, bin, args = [], cwd, stdin = '', timeoutMs = 15000, ws, closeStdin = false, shell = false, env, filterStderr, startedAt }) {
        const startTime = startedAt || Date.now();
        return new Promise((resolve) => {
            let finished = false;
            let timedOut = false;
            let child;

            const finish = (code, status) => {
                if (finished) return;
                finished = true;
                clearTimeout(timer);
                this.runningProcesses.delete(id);
                const elapsed = ((Date.now() - startTime) / 1000).toFixed(3);
                const finalCode = code !== null && code !== undefined ? code : (timedOut ? 124 : 1);
                const finalStatus = status || (finalCode === 0 ? 'Accepted' : 'Runtime Error (NZEC)');
                safeSend(ws, { type: 'exit', code: finalCode, status: finalStatus, time: elapsed });
                resolve({ handled: true, code: finalCode, status: finalStatus });
            };

            const timer = setTimeout(() => {
                if (finished) return;
                timedOut = true;
                this.killProcess(id);
                safeSend(ws, { type: 'stderr', data: `\r\n[Time Limit Exceeded (${Math.round(timeoutMs / 1000)}s)]\r\n` });
                finish(124, 'Time Limit Exceeded');
            }, timeoutMs);

            try {
                const isBatch = isWin && (/\.(cmd|bat)$/i.test(bin) || shell);
                child = spawn(bin, args, {
                    cwd,
                    stdio: ['pipe', 'pipe', 'pipe'],
                    windowsHide: true,
                    shell: isBatch,
                    env: env || process.env,
                });
            } catch (spawnErr) {
                clearTimeout(timer);
                resolve({ handled: false, reason: `Failed to spawn ${path.basename(bin)}: ${spawnErr.message}` });
                return;
            }

            this.runningProcesses.set(id, child);
            if (child.stdin) child.stdin.on('error', () => {});

            child.on('error', (err) => {
                if (finished) return;
                finished = true;
                clearTimeout(timer);
                this.runningProcesses.delete(id);
                resolve({ handled: false, reason: `Failed to start ${path.basename(bin)}: ${err.message}` });
            });

            if (child.stdout) {
                child.stdout.on('data', d => {
                    safeSend(ws, { type: 'stdout', data: toCrlf(d.toString('utf8')) });
                });
            }

            if (child.stderr) {
                child.stderr.on('data', d => {
                    let text = d.toString('utf8');
                    if (filterStderr) text = filterStderr(text);
                    if (text) safeSend(ws, { type: 'stderr', data: toCrlf(text) });
                });
            }

            if (child.stdin) {
                if (stdin && stdin.length > 0) {
                    try { child.stdin.write(stdin); } catch (_) {}
                }
                if (closeStdin) {
                    try { child.stdin.end(); } catch (_) {}
                }
            }

            child.on('close', (code) => {
                if (timedOut) return;
                finish(code !== null ? code : 0, code === 0 ? 'Accepted' : 'Runtime Error (NZEC)');
            });
        });
    }

    // Helper for compiling step (safe, no shell injection)
    compileSync(bin, args, cwd, timeoutMs = 15000, env) {
        try {
            const isBatch = isWin && /\.(cmd|bat)$/i.test(bin);
            execFileSync(bin, args, {
                cwd,
                timeout: timeoutMs,
                encoding: 'utf8',
                shell: isBatch,
                stdio: ['ignore', 'pipe', 'pipe'],
                env: env || process.env,
            });
            return { ok: true };
        } catch (err) {
            if (err.code === 'ENOENT') {
                return { ok: false, missing: true, output: err.message };
            }
            const errText = (err.stderr || err.stdout || err.message || 'Compilation failed.').toString();
            return { ok: false, missing: false, output: errText };
        }
    }

    sendCompileError(ws, text, label = 'Compilation Error') {
        safeSend(ws, { type: 'stderr', data: toCrlf(text) + (text.endsWith('\n') ? '' : '\r\n') });
        safeSend(ws, { type: 'exit', code: 1, status: label });
        return { handled: true, code: 1, status: label };
    }

    // Simple interpreted script helper
    async execSimpleScript(id, cmd, filename, prefixArgs, code, stdin, ws, closeStdin, timeoutMs = 15000) {
        const bin = resolveCommand(cmd);
        if (!bin) return { handled: false, reason: `Local runtime '${cmd}' is not installed.` };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            const srcFile = path.join(workDir, filename);
            fs.writeFileSync(srcFile, code, 'utf8');
            return await this.runProcess({
                id, bin, args: [...prefixArgs, filename], cwd: workDir, stdin, timeoutMs, ws, closeStdin
            });
        } finally {
            this.cleanup(workDir);
        }
    }

    // ==========================================
    // LANGUAGE IMPLEMENTATIONS
    // ==========================================
    async execC(id, code, stdin, ws, closeStdin) {
        const gccBin = resolveCommand('gcc');
        if (!gccBin) return { handled: false, reason: 'Local GCC compiler is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            const srcFile = path.join(workDir, 'main.c');
            const unbufHeader = path.join(workDir, '__ide_unbuf.h');
            const binFile = path.join(workDir, `main${exeExt}`);
            // Use -include header so user line numbers stay exact and #define/#pragma stay on line 1
            fs.writeFileSync(unbufHeader, `#include <stdio.h>\n#ifdef __GNUC__\n__attribute__((constructor)) static void __ide_init_unbuf(void) { setvbuf(stdout, NULL, _IONBF, 0); setvbuf(stderr, NULL, _IONBF, 0); }\n#endif\n`, 'utf8');
            fs.writeFileSync(srcFile, code, 'utf8');

            const comp = this.compileSync(gccBin, ['-O2', '-include', unbufHeader, 'main.c', '-o', binFile, '-lm'], workDir, 15000);
            if (!comp.ok) {
                if (comp.missing) return { handled: false, reason: comp.output };
                return this.sendCompileError(ws, comp.output);
            }
            return await this.runProcess({ id, bin: binFile, args: [], cwd: workDir, stdin, timeoutMs: 30000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execCpp(id, code, stdin, ws, closeStdin) {
        const gppBin = resolveCommand('g++');
        if (!gppBin) return { handled: false, reason: 'Local G++ compiler is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            const srcFile = path.join(workDir, 'main.cpp');
            const unbufHeader = path.join(workDir, '__ide_unbuf.h');
            const binFile = path.join(workDir, `main${exeExt}`);
            fs.writeFileSync(unbufHeader, `#include <cstdio>\n#ifdef __GNUC__\n__attribute__((constructor)) static void __ide_init_unbuf(void) { setvbuf(stdout, NULL, _IONBF, 0); setvbuf(stderr, NULL, _IONBF, 0); }\n#endif\n`, 'utf8');
            fs.writeFileSync(srcFile, code, 'utf8');

            const comp = this.compileSync(gppBin, ['-O2', '-include', unbufHeader, 'main.cpp', '-o', binFile], workDir, 15000);
            if (!comp.ok) {
                if (comp.missing) return { handled: false, reason: comp.output };
                return this.sendCompileError(ws, comp.output);
            }
            return await this.runProcess({ id, bin: binFile, args: [], cwd: workDir, stdin, timeoutMs: 30000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execJava(id, code, stdin, ws, closeStdin) {
        const javacBin = resolveCommand('javac');
        const javaBin = resolveCommand('java');
        if (!javacBin || !javaBin) return { handled: false, reason: 'Local JDK (javac/java) is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            const pubMatch = code.match(/public\s+class\s+([a-zA-Z_][a-zA-Z0-9_]*)/);
            const anyClassMatch = code.match(/(?:^|\s)class\s+([a-zA-Z_][a-zA-Z0-9_]*)/);
            let className = 'Main';
            let finalCode = code;

            if (pubMatch && isValidIdentifier(pubMatch[1])) {
                className = pubMatch[1];
            } else if (anyClassMatch && isValidIdentifier(anyClassMatch[1])) {
                className = anyClassMatch[1];
            } else if (!/class\s+/.test(code)) {
                finalCode = `public class Main {\n${code}\n}`;
            }

            const srcFile = path.join(workDir, `${className}.java`);
            fs.writeFileSync(srcFile, finalCode, 'utf8');

            const comp = this.compileSync(javacBin, ['-encoding', 'UTF-8', `${className}.java`], workDir, 15000);
            if (!comp.ok) {
                if (comp.missing) return { handled: false, reason: comp.output };
                return this.sendCompileError(ws, comp.output);
            }
            return await this.runProcess({ id, bin: javaBin, args: ['-cp', '.', className], cwd: workDir, stdin, timeoutMs: 30000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execPython(id, code, stdin, ws, closeStdin) {
        const pyBin = resolveCommand('python') || resolveCommand('python3');
        if (!pyBin) return { handled: false, reason: 'Local Python runtime is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            fs.writeFileSync(path.join(workDir, 'main.py'), code, 'utf8');
            return await this.runProcess({ id, bin: pyBin, args: ['-u', 'main.py'], cwd: workDir, stdin, timeoutMs: 30000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execNode(id, code, stdin, ws, closeStdin) {
        const nodeBin = resolveCommand('node');
        if (!nodeBin) return { handled: false, reason: 'Local Node.js runtime is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            fs.writeFileSync(path.join(workDir, 'main.js'), code, 'utf8');
            return await this.runProcess({ id, bin: nodeBin, args: ['main.js'], cwd: workDir, stdin, timeoutMs: 30000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execTypeScript(id, code, stdin, ws, closeStdin) {
        const nodeBin = resolveCommand('node');
        if (!nodeBin) return { handled: false, reason: 'Local Node.js runtime is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            fs.writeFileSync(path.join(workDir, 'main.ts'), code, 'utf8');
            const nodeMajor = parseInt(process.versions.node.split('.')[0], 10);
            if (nodeMajor >= 22) {
                return await this.runProcess({ id, bin: nodeBin, args: ['main.ts'], cwd: workDir, stdin, timeoutMs: 20000, ws, closeStdin });
            }
            const tscBin = resolveCommand('tsc');
            if (!tscBin) return { handled: false, reason: 'Local TypeScript compiler (tsc) is not installed.' };
            const comp = this.compileSync(tscBin, ['main.ts', '--target', 'ES2020', '--module', 'commonjs'], workDir, 15000);
            if (!comp.ok) {
                if (comp.missing) return { handled: false, reason: comp.output };
                return this.sendCompileError(ws, comp.output);
            }
            return await this.runProcess({ id, bin: nodeBin, args: ['main.js'], cwd: workDir, stdin, timeoutMs: 20000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execGo(id, code, stdin, ws, closeStdin) {
        const goBin = resolveCommand('go');
        if (!goBin) return { handled: false, reason: 'Local Go compiler is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            fs.writeFileSync(path.join(workDir, 'main.go'), code, 'utf8');
            return await this.runProcess({ id, bin: goBin, args: ['run', 'main.go'], cwd: workDir, stdin, timeoutMs: 25000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execRust(id, code, stdin, ws, closeStdin) {
        const rustcBin = resolveCommand('rustc');
        if (!rustcBin) return { handled: false, reason: 'Local Rust compiler (rustc) is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            const binFile = path.join(workDir, `main${exeExt}`);
            fs.writeFileSync(path.join(workDir, 'main.rs'), code, 'utf8');
            const comp = this.compileSync(rustcBin, ['main.rs', '-o', binFile], workDir, 20000);
            if (!comp.ok) {
                if (comp.missing) return { handled: false, reason: comp.output };
                return this.sendCompileError(ws, comp.output);
            }
            return await this.runProcess({ id, bin: binFile, args: [], cwd: workDir, stdin, timeoutMs: 20000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execCSharp(id, code, stdin, ws, closeStdin) {
        const dotnetBin = resolveCommand('dotnet');
        const cscBin = resolveCommand('csc');
        if (!dotnetBin && !cscBin) {
            return { handled: false, reason: 'Local C# compiler (dotnet/csc) is not installed.' };
        }
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            if (dotnetBin) {
                const csproj = `<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net8.0</TargetFramework><ImplicitUsings>enable</ImplicitUsings><Nullable>disable</Nullable></PropertyGroup></Project>`;
                fs.writeFileSync(path.join(workDir, 'App.csproj'), csproj, 'utf8');
                fs.writeFileSync(path.join(workDir, 'Program.cs'), code, 'utf8');
                return await this.runProcess({ id, bin: dotnetBin, args: ['run', '--no-restore', '-v', 'q'], cwd: workDir, stdin, timeoutMs: 25000, ws, closeStdin });
            }

            // Windows .NET Framework csc.exe (C# 5 compiler)
            const binFile = path.join(workDir, 'main.exe');
            fs.writeFileSync(path.join(workDir, 'Program.cs'), code, 'utf8');
            const comp = this.compileSync(cscBin, ['/nologo', '/out:main.exe', 'Program.cs'], workDir, 15000);
            if (!comp.ok) {
                if (comp.missing) return { handled: false, reason: comp.output };
                // If modern C# 6+ syntax fails on .NET Framework C# 5 compiler, try Wandbox Mono (supports newer C#)
                const isModernSyntax = /CS1056|CS8805|CS8370|CS8652|CS1519.*top-level/i.test(comp.output) || (code.includes('$"') && comp.output.includes('CS1056'));
                if (isModernSyntax) {
                    const wb = await this.tryWandbox(WANDBOX_COMPILER_MAP.csharp, 'csharp', code, stdin, ws);
                    if (wb.handled) return wb;
                }
                return this.sendCompileError(ws, comp.output);
            }
            return await this.runProcess({ id, bin: binFile, args: [], cwd: workDir, stdin, timeoutMs: 20000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execVbNet(id, code, stdin, ws, closeStdin) {
        const vbcBin = resolveCommand('vbc');
        if (!vbcBin) return { handled: false, reason: 'Local VB.NET compiler (vbc) is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            const binFile = path.join(workDir, 'main.exe');
            fs.writeFileSync(path.join(workDir, 'main.vb'), code, 'utf8');
            const comp = this.compileSync(vbcBin, ['/nologo', '/out:main.exe', 'main.vb'], workDir, 15000);
            if (!comp.ok) {
                if (comp.missing) return { handled: false, reason: comp.output };
                return this.sendCompileError(ws, comp.output);
            }
            return await this.runProcess({ id, bin: binFile, args: [], cwd: workDir, stdin, timeoutMs: 20000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execDart(id, code, stdin, ws, closeStdin) {
        const dartBin = resolveCommand('dart');
        if (!dartBin) return { handled: false, reason: 'Local Dart SDK is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            fs.writeFileSync(path.join(workDir, 'main.dart'), code, 'utf8');
            return await this.runProcess({ id, bin: dartBin, args: ['run', 'main.dart'], cwd: workDir, stdin, timeoutMs: 25000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execKotlin(id, code, stdin, ws, closeStdin) {
        const kotlincBin = resolveCommand('kotlinc');
        const javaBin = resolveCommand('java');
        if (!kotlincBin || !javaBin) return { handled: false, reason: 'Local Kotlin compiler (kotlinc/java) is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            fs.writeFileSync(path.join(workDir, 'main.kt'), code, 'utf8');
            const comp = this.compileSync(kotlincBin, ['main.kt', '-include-runtime', '-d', 'main.jar'], workDir, 30000);
            if (!comp.ok) {
                if (comp.missing) return { handled: false, reason: comp.output };
                return this.sendCompileError(ws, comp.output);
            }
            return await this.runProcess({ id, bin: javaBin, args: ['-jar', 'main.jar'], cwd: workDir, stdin, timeoutMs: 20000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execScala(id, code, stdin, ws, closeStdin) {
        const scalaBin = resolveCommand('scala');
        if (!scalaBin) return { handled: false, reason: 'Local Scala runtime is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            fs.writeFileSync(path.join(workDir, 'main.scala'), code, 'utf8');
            const res = await this.runProcess({ id, bin: scalaBin, args: ['main.scala'], cwd: workDir, stdin, timeoutMs: 30000, ws, closeStdin });
            return res;
        } finally {
            this.cleanup(workDir);
        }
    }

    async execLua(id, code, stdin, ws, closeStdin) {
        const luaBin = resolveCommand('lua');
        if (!luaBin) return { handled: false, reason: 'Local Lua runtime is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            fs.writeFileSync(path.join(workDir, 'main.lua'), code, 'utf8');
            return await this.runProcess({ id, bin: luaBin, args: ['main.lua'], cwd: workDir, stdin, timeoutMs: 15000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execHaskell(id, code, stdin, ws, closeStdin) {
        const ghcBin = resolveCommand('ghc');
        const runghcBin = resolveCommand('runghc');
        if (!ghcBin && !runghcBin) return { handled: false, reason: 'Local Haskell runtime (ghc/runghc) is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            fs.writeFileSync(path.join(workDir, 'main.hs'), code, 'utf8');
            // Prefer ghc -O0 (much faster than runghc on Windows and reports compile errors cleanly)
            if (ghcBin) {
                const binFile = path.join(workDir, `main${exeExt}`);
                const comp = this.compileSync(ghcBin, ['-O0', 'main.hs', '-o', binFile], workDir, 25000);
                if (!comp.ok) {
                    if (comp.missing) return { handled: false, reason: comp.output };
                    return this.sendCompileError(ws, comp.output);
                }
                return await this.runProcess({ id, bin: binFile, args: [], cwd: workDir, stdin, timeoutMs: 20000, ws, closeStdin });
            }
            return await this.runProcess({ id, bin: runghcBin, args: ['main.hs'], cwd: workDir, stdin, timeoutMs: 35000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execElixir(id, code, stdin, ws, closeStdin) {
        const elixirBin = resolveCommand('elixir');
        if (!elixirBin) return { handled: false, reason: 'Local Elixir runtime is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            fs.writeFileSync(path.join(workDir, 'main.exs'), code, 'utf8');
            return await this.runProcess({ id, bin: elixirBin, args: ['main.exs'], cwd: workDir, stdin, timeoutMs: 25000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execErlang(id, code, stdin, ws, closeStdin) {
        const erlcBin = resolveCommand('erlc');
        const erlBin = resolveCommand('erl');
        const escriptBin = resolveCommand('escript');
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });

        try {
            const modMatch = code.match(/-module\s*\(\s*([a-zA-Z0-9_]+)\s*\)\s*\./);
            const hasStart0 = /start\s*\(\s*\)\s*->/.test(code) && /start\s*\/\s*0/.test(code);
            const hasMain1 = /main\s*\(\s*[^)]+\s*\)\s*->/.test(code);

            // If module with start/0, compile with erlc and execute via erl
            if (erlcBin && erlBin && modMatch && hasStart0 && !hasMain1) {
                const modName = modMatch[1];
                if (!isValidIdentifier(modName)) {
                    return this.sendCompileError(ws, `Invalid Erlang module name: ${modName}`);
                }
                fs.writeFileSync(path.join(workDir, `${modName}.erl`), code, 'utf8');
                const comp = this.compileSync(erlcBin, [`${modName}.erl`], workDir, 15000);
                if (!comp.ok) {
                    if (comp.missing) return { handled: false, reason: comp.output };
                    return this.sendCompileError(ws, comp.output);
                }
                return await this.runProcess({
                    id, bin: erlBin, args: ['-noshell', '-s', modName, 'start', '-s', 'init', 'stop'],
                    cwd: workDir, stdin, timeoutMs: 15000, ws, closeStdin
                });
            }

            if (escriptBin) {
                let finalCode = code;
                if (!hasMain1 && hasStart0) {
                    finalCode = finalCode.replace(
                        /-export\(\s*\[([^\]]+)\]\s*\)\./,
                        '-export([$1, main/1]).\nmain(_) -> start().'
                    );
                }
                fs.writeFileSync(path.join(workDir, 'main.erl'), finalCode, 'utf8');
                return await this.runProcess({ id, bin: escriptBin, args: ['main.erl'], cwd: workDir, stdin, timeoutMs: 15000, ws, closeStdin });
            }

            return { handled: false, reason: 'Local Erlang runtime (erlc/erl/escript) is not installed.' };
        } finally {
            this.cleanup(workDir);
        }
    }

    async execFSharp(id, code, stdin, ws, closeStdin) {
        const dotnetBin = resolveCommand('dotnet');
        if (!dotnetBin) return { handled: false, reason: 'Local F# runtime (.NET SDK / dotnet fsi) is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            fs.writeFileSync(path.join(workDir, 'main.fsx'), code, 'utf8');
            return await this.runProcess({ id, bin: dotnetBin, args: ['fsi', 'main.fsx'], cwd: workDir, stdin, timeoutMs: 25000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execObjectiveC(id, code, stdin, ws, closeStdin) {
        const clangBin = resolveCommand('clang');
        if (!clangBin) return { handled: false, reason: 'Local Objective-C compiler (clang) is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            // Note: GNUstep Foundation.h is not typically available on Windows MinGW Clang
            if (isWin && /#import\s+<Foundation\/Foundation\.h>|#include\s+<Foundation\/Foundation\.h>/.test(code)) {
                return { handled: false, reason: 'Local GNUstep Foundation framework is not installed on Windows.' };
            }
            const binFile = path.join(workDir, `main${exeExt}`);
            fs.writeFileSync(path.join(workDir, 'main.m'), code, 'utf8');
            const comp = this.compileSync(clangBin, ['main.m', '-o', binFile], workDir, 15000);
            if (!comp.ok) {
                if (comp.missing) return { handled: false, reason: comp.output };
                return this.sendCompileError(ws, comp.output);
            }
            return await this.runProcess({ id, bin: binFile, args: [], cwd: workDir, stdin, timeoutMs: 20000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execSwift(id, code, stdin, ws, closeStdin) {
        const swiftcBin = resolveCommand('swiftc');
        if (!swiftcBin) return { handled: false, reason: 'Local Swift compiler (swiftc) is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            const binFile = path.join(workDir, `main${exeExt}`);
            fs.writeFileSync(path.join(workDir, 'main.swift'), code, 'utf8');
            const comp = this.compileSync(swiftcBin, ['main.swift', '-o', binFile], workDir, 25000);
            if (!comp.ok) {
                if (comp.missing) return { handled: false, reason: comp.output };
                return this.sendCompileError(ws, comp.output);
            }
            return await this.runProcess({ id, bin: binFile, args: [], cwd: workDir, stdin, timeoutMs: 20000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execBash(id, code, stdin, ws, closeStdin) {
        const bashBin = resolveCommand('bash');
        if (!bashBin) return { handled: false, reason: 'Local Bash runtime is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            // Normalize CRLF -> LF so bash scripts written on Windows don't fail with \r errors
            fs.writeFileSync(path.join(workDir, 'main.sh'), code.replace(/\r\n/g, '\n'), 'utf8');
            return await this.runProcess({ id, bin: bashBin, args: ['main.sh'], cwd: workDir, stdin, timeoutMs: 15000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execPowerShell(id, code, stdin, ws, closeStdin) {
        const psBin = resolveCommand('pwsh') || resolveCommand('powershell');
        if (!psBin) return { handled: false, reason: 'Local PowerShell runtime (pwsh/powershell) is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            fs.writeFileSync(path.join(workDir, 'main.ps1'), code, 'utf8');
            return await this.runProcess({
                id, bin: psBin, args: ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'main.ps1'],
                cwd: workDir, stdin, timeoutMs: 15000, ws, closeStdin
            });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execSqlite(id, code, ws) {
        const sqliteBin = resolveCommand('sqlite3');
        if (!sqliteBin) return { handled: false, reason: 'Local SQLite3 runtime is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            return await this.runProcess({
                id,
                bin: sqliteBin,
                args: ['-batch', '-header', '-column', ':memory:'],
                cwd: workDir,
                stdin: code + '\n',
                timeoutMs: 15000,
                ws,
                closeStdin: true,
            });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execPostgres(id, code, ws) {
        const startTime = Date.now();
        let db = null;
        let timer = null;
        try {
            const { PGlite } = require('@electric-sql/pglite');
            db = new PGlite();

            const timeoutPromise = new Promise((_, reject) => {
                timer = setTimeout(() => reject(new Error('Time Limit Exceeded (15s)')), 15000);
            });

            const results = await Promise.race([db.exec(code), timeoutPromise]);
            clearTimeout(timer);

            let outputText = '';
            for (const res of results) {
                if (res.rows && res.rows.length > 0) {
                    const headers = Object.keys(res.rows[0]);
                    const colWidths = {};
                    headers.forEach(h => { colWidths[h] = h.length; });
                    res.rows.forEach(row => {
                        headers.forEach(h => {
                            const val = row[h] === null ? 'NULL' : String(row[h]);
                            colWidths[h] = Math.max(colWidths[h], val.length);
                        });
                    });
                    const headerLine = headers.map(h => h.padEnd(colWidths[h])).join(' | ');
                    const sepLine = headers.map(h => '-'.repeat(colWidths[h])).join('-+-');
                    const rowLines = res.rows.map(row =>
                        headers.map(h => {
                            const val = row[h] === null ? 'NULL' : String(row[h]);
                            return val.padEnd(colWidths[h]);
                        }).join(' | ')
                    );
                    outputText += `${headerLine}\n${sepLine}\n${rowLines.join('\n')}\n(${res.rows.length} row${res.rows.length === 1 ? '' : 's'})\n\n`;
                } else if (res.command) {
                    const countStr = res.affectedRows !== undefined ? ` ${res.affectedRows}` : '';
                    outputText += `${res.command}${countStr}\n`;
                }
            }

            if (!outputText.trim()) {
                outputText = 'Query executed successfully with no output.\n';
            }

            const elapsed = ((Date.now() - startTime) / 1000).toFixed(3);
            safeSend(ws, { type: 'stdout', data: toCrlf(outputText) });
            safeSend(ws, { type: 'exit', code: 0, status: 'Accepted', time: elapsed });
            return { handled: true, code: 0, status: 'Accepted' };
        } catch (err) {
            const elapsed = ((Date.now() - startTime) / 1000).toFixed(3);
            const isTle = /Time Limit Exceeded/.test(err.message);
            safeSend(ws, { type: 'stderr', data: `PostgreSQL Error: ${err.message}\r\n` });
            safeSend(ws, { type: 'exit', code: isTle ? 124 : 1, status: isTle ? 'Time Limit Exceeded' : 'Runtime Error', time: elapsed });
            return { handled: true, code: isTle ? 124 : 1, status: isTle ? 'Time Limit Exceeded' : 'Runtime Error' };
        } finally {
            if (timer) clearTimeout(timer);
            if (db) {
                try { await db.close(); } catch (_) {}
            }
        }
    }

    async execMysql(id, code, ws) {
        const mysqlBin = resolveCommand('mysql');
        if (!mysqlBin) return { handled: false, reason: 'Local MySQL client (mysql) is not installed.' };
        const dbName = `sandbox_${crypto.randomUUID().replace(/-/g, '_').slice(0, 16)}`;
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        let dbCreated = false;

        try {
            try {
                execFileSync(mysqlBin, ['-h', '127.0.0.1', '-u', 'root', '-e', `CREATE DATABASE IF NOT EXISTS \`${dbName}\`;`], {
                    timeout: 5000,
                    stdio: ['ignore', 'pipe', 'pipe']
                });
                dbCreated = true;
            } catch (createErr) {
                const msg = (createErr.stderr || createErr.message || '').toString().trim();
                safeSend(ws, { type: 'stderr', data: `MySQL server unavailable or connection refused: ${msg}\r\n` });
                safeSend(ws, { type: 'exit', code: 1, status: 'Database Unavailable' });
                return { handled: true, code: 1, status: 'Database Unavailable' };
            }

            return await this.runProcess({
                id,
                bin: mysqlBin,
                args: ['-h', '127.0.0.1', '-u', 'root', '--table', dbName],
                cwd: workDir,
                stdin: code + '\n',
                timeoutMs: 15000,
                ws,
                closeStdin: true,
            });
        } finally {
            if (dbCreated) {
                try {
                    execFileSync(mysqlBin, ['-h', '127.0.0.1', '-u', 'root', '-e', `DROP DATABASE IF EXISTS \`${dbName}\`;`], {
                        timeout: 4000,
                        stdio: 'ignore'
                    });
                } catch (_) {}
            }
            this.cleanup(workDir);
        }
    }

    async execMql(id, code, ws) {
        const mongoshBin = resolveCommand('mongosh');
        if (!mongoshBin) return { handled: false, reason: 'Local MongoDB shell (mongosh) is not installed.' };
        const dbName = `sandbox_${crypto.randomUUID().replace(/-/g, '_').slice(0, 16)}`;
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });

        try {
            const mongoUri = `mongodb://127.0.0.1:27017/${dbName}`;
            const scriptFile = path.join(workDir, 'query.js');
            const scriptCode = `db = db.getSiblingDB("${dbName}");\n${code}\n`;
            fs.writeFileSync(scriptFile, scriptCode, 'utf8');

            return await this.runProcess({
                id,
                bin: mongoshBin,
                args: ['--quiet', mongoUri, scriptFile],
                cwd: workDir,
                stdin: '',
                timeoutMs: 15000,
                ws,
                closeStdin: true,
            });
        } finally {
            try {
                execFileSync(mongoshBin, ['--quiet', `mongodb://127.0.0.1:27017/${dbName}`, '--eval', 'db.dropDatabase();'], {
                    timeout: 4000,
                    stdio: 'ignore'
                });
            } catch (_) {}
            this.cleanup(workDir);
        }
    }

    async execAssembly(id, code, stdin, ws, closeStdin) {
        const nasmBin = resolveCommand('nasm');
        if (!nasmBin) {
            return { handled: false, reason: 'Local NASM assembler is not installed.' };
        }
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        const wslOutName = `/tmp/ide_asm_${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
        try {
            fs.writeFileSync(path.join(workDir, 'main.asm'), code, 'utf8');
            const is64 = /\b(rax|rbx|rcx|rdx|rsi|rdi|rsp|rbp|r8|r9|r10|r11|r12|r13|r14|r15|syscall)\b/i.test(code);
            const fmt = is64 ? 'elf64' : 'elf32';
            const ldFlags = is64 ? [] : ['-m', 'elf_i386'];

            // Assemble with NASM (catches real syntax errors immediately)
            const comp = this.compileSync(nasmBin, ['-f', fmt, 'main.asm', '-o', 'main.o'], workDir, 10000);
            if (!comp.ok) {
                if (comp.missing) return { handled: false, reason: comp.output };
                return this.sendCompileError(ws, comp.output);
            }

            // On Linux, link and execute natively
            if (!isWin) {
                const ldBin = resolveCommand('ld');
                if (!ldBin) return { handled: false, reason: 'Local linker (ld) is not installed.' };
                const link = this.compileSync(ldBin, [...ldFlags, 'main.o', '-o', 'main'], workDir, 10000);
                if (!link.ok) return this.sendCompileError(ws, link.output);
                return await this.runProcess({ id, bin: path.join(workDir, 'main'), args: [], cwd: workDir, stdin, timeoutMs: 15000, ws, closeStdin });
            }

            // On Windows, link and execute the real Linux ELF binary via WSL 2
            const wslBin = resolveCommand('wsl');
            if (wslBin) {
                const wslObj = toWslPath(path.join(workDir, 'main.o'));
                const linkArgs = ['--', 'ld', ...ldFlags, wslObj, '-o', wslOutName];
                const link = this.compileSync(wslBin, linkArgs, workDir, 25000);
                if (link.ok) {
                    const res = await this.runProcess({
                        id,
                        bin: wslBin,
                        args: ['--', 'timeout', '15s', wslOutName],
                        cwd: workDir,
                        stdin,
                        timeoutMs: 20000,
                        ws,
                        closeStdin
                    });
                    // Clean up ELF binary in WSL /tmp
                    try {
                        execFileSync(wslBin, ['--', 'rm', '-f', wslOutName], { timeout: 5000, stdio: 'ignore' });
                    } catch (_) {}
                    return res;
                }
                // Only treat as user compilation error if ld ran and reported an actual link error
                // (not if WSL itself is missing/disabled/failed to start)
                if (!/wsl|E_ACCESSDENIED|no installed distributions|not found|execvpe/i.test(link.output)) {
                    return this.sendCompileError(ws, link.output);
                }
                console.warn(`[execute] WSL link failed for assembly: ${link.output.trim()}`);
            }

            return {
                handled: false,
                skipWandbox: true,
                reason: 'Assembly syntax assembled cleanly with NASM, but executing Linux x86 ELF binaries (int 0x80/syscall) on Windows requires WSL 2, Docker, or a healthy Judge0 server.'
            };
        } finally {
            this.cleanup(workDir);
        }
    }

    async execFortran(id, code, stdin, ws, closeStdin) {
        const gfortranBin = resolveCommand('gfortran');
        if (!gfortranBin) return { handled: false, reason: 'Local GFortran compiler is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            const binFile = path.join(workDir, `main${exeExt}`);
            fs.writeFileSync(path.join(workDir, 'main.f90'), code, 'utf8');
            const comp = this.compileSync(gfortranBin, ['main.f90', '-o', binFile], workDir, 15000);
            if (!comp.ok) {
                if (comp.missing) return { handled: false, reason: comp.output };
                return this.sendCompileError(ws, comp.output);
            }
            return await this.runProcess({ id, bin: binFile, args: [], cwd: workDir, stdin, timeoutMs: 20000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execCobol(id, code, stdin, ws, closeStdin) {
        const cobcBin = resolveCommand('cobc');
        if (!cobcBin) return { handled: false, reason: 'Local GnuCOBOL compiler (cobc) is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            const binFile = path.join(workDir, `main${exeExt}`);
            fs.writeFileSync(path.join(workDir, 'main.cbl'), code, 'utf8');
            const comp = this.compileSync(cobcBin, ['-x', '-o', binFile, 'main.cbl'], workDir, 15000);
            if (!comp.ok) {
                if (comp.missing) return { handled: false, reason: comp.output };
                return this.sendCompileError(ws, comp.output);
            }
            return await this.runProcess({ id, bin: binFile, args: [], cwd: workDir, stdin, timeoutMs: 20000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execProlog(id, code, stdin, ws, closeStdin) {
        const swiplBin = resolveCommand('swipl');
        if (!swiplBin) return { handled: false, reason: 'Local Prolog runtime (swipl) is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            fs.writeFileSync(path.join(workDir, 'main.pl'), code, 'utf8');
            const hasInit = /:-\s*initialization\s*\(/.test(code);
            const args = hasInit
                ? ['-q', '-s', 'main.pl', '-t', 'halt']
                : ['-q', '-s', 'main.pl', '-g', 'main', '-t', 'halt'];
            return await this.runProcess({ id, bin: swiplBin, args, cwd: workDir, stdin, timeoutMs: 15000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execMatlab(id, code, stdin, ws, closeStdin) {
        const octaveBin = resolveCommand('octave');
        if (!octaveBin) return { handled: false, reason: 'Local MATLAB/Octave runtime (octave-cli) is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            fs.writeFileSync(path.join(workDir, 'main.m'), code, 'utf8');
            return await this.runProcess({
                id,
                bin: octaveBin,
                args: ['--no-gui', '--quiet', 'main.m'],
                cwd: workDir,
                stdin,
                timeoutMs: 25000,
                ws,
                closeStdin,
                filterStderr: (t) => t.replace(/^error:\s*ignoring const execution_exception& while preparing to exit\s*$/gm, '').trim() ? t.replace(/^error:\s*ignoring const execution_exception& while preparing to exit\s*\r?\n?/gm, '') : '',
            });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execGroovy(id, code, stdin, ws, closeStdin) {
        const groovyBin = resolveCommand('groovy');
        if (!groovyBin) return { handled: false, reason: 'Local Groovy runtime is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            fs.writeFileSync(path.join(workDir, 'main.groovy'), code, 'utf8');
            return await this.runProcess({ id, bin: groovyBin, args: ['main.groovy'], cwd: workDir, stdin, timeoutMs: 25000, ws, closeStdin });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execVhdl(id, code, ws) {
        const ghdlBin = resolveCommand('ghdl');
        if (!ghdlBin) return { handled: false, reason: 'Local VHDL simulator (ghdl) is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            fs.writeFileSync(path.join(workDir, 'main.vhd'), code, 'utf8');
            const entityMatch = code.match(/entity\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+is/i);
            const entityName = (entityMatch && isValidIdentifier(entityMatch[1])) ? entityMatch[1] : 'main';

            const comp = this.compileSync(ghdlBin, ['-a', 'main.vhd'], workDir, 15000);
            if (!comp.ok) {
                if (comp.missing) return { handled: false, reason: comp.output };
                return this.sendCompileError(ws, `VHDL Compilation Error:\n${comp.output}`);
            }
            return await this.runProcess({ id, bin: ghdlBin, args: ['-r', entityName], cwd: workDir, stdin: '', timeoutMs: 15000, ws, closeStdin: true });
        } finally {
            this.cleanup(workDir);
        }
    }

    async execVerilog(id, code, ws) {
        const iverilogBin = resolveCommand('iverilog');
        const vvpBin = resolveCommand('vvp');
        if (!iverilogBin || !vvpBin) return { handled: false, reason: 'Local Verilog simulator (iverilog/vvp) is not installed.' };
        const workDir = path.join(EXECUTIONS_DIR, id);
        fs.mkdirSync(workDir, { recursive: true });
        try {
            fs.writeFileSync(path.join(workDir, 'main.v'), code, 'utf8');
            const comp = this.compileSync(iverilogBin, ['-o', 'main.vvp', 'main.v'], workDir, 15000);
            if (!comp.ok) {
                if (comp.missing) return { handled: false, reason: comp.output };
                return this.sendCompileError(ws, `Verilog Compilation Error:\n${comp.output}`);
            }
            return await this.runProcess({ id, bin: vvpBin, args: ['main.vvp'], cwd: workDir, stdin: '', timeoutMs: 15000, ws, closeStdin: true });
        } finally {
            this.cleanup(workDir);
        }
    }

    // ==========================================
    // REMOTE JUDGE0 EXECUTION (with retry + clean error parsing)
    // ==========================================
    async tryJudge0(baseUrl, engineName, judge0Id, language, code, stdin, ws) {
        let finalCode = code;
        if (language === 'erlang' && !finalCode.includes('main(') && finalCode.includes('start()')) {
            finalCode = finalCode.replace(
                /-export\(\s*\[([^\]]+)\]\s*\)\./,
                '-export([$1, main/1]).\nmain(_) -> start().'
            );
        }

        const submitUrl = `${baseUrl}/submissions?base64_encoded=false&wait=true`;
        const payload = {
            language_id: judge0Id,
            source_code: finalCode,
            stdin: stdin || '',
            cpu_time_limit: 10.0,
            wall_time_limit: 15.0
        };

        const headers = {};
        if (process.env.JUDGE0_API_KEY) {
            headers['X-Auth-Token'] = process.env.JUDGE0_API_KEY;
        }
        if (process.env.RAPIDAPI_KEY && baseUrl.includes('rapidapi')) {
            headers['X-RapidAPI-Key'] = process.env.RAPIDAPI_KEY;
            headers['X-RapidAPI-Host'] = new URL(baseUrl).host;
        }

        let lastErr = null;
        for (let attempt = 0; attempt < 2; attempt++) {
            try {
                const response = await remoteClient.post(submitUrl, payload, { headers });
                let result = response.data;

                if (result && result.status && result.status.id <= 2 && result.token) {
                    const pollStart = Date.now();
                    while (result.status.id <= 2 && Date.now() - pollStart < 15000) {
                        await new Promise(r => setTimeout(r, 350));
                        const pollRes = await remoteClient.get(
                            `${baseUrl}/submissions/${result.token}?base64_encoded=false`,
                            { headers }
                        );
                        result = pollRes.data;
                        if (result && result.status && result.status.id >= 3) break;
                    }
                }

                if (!result || typeof result !== 'object' || !result.status) {
                    lastErr = new Error('Invalid or empty response from Judge0.');
                    continue;
                }

                if (result.compile_output) safeSend(ws, { type: 'stderr', data: toCrlf(result.compile_output) });
                if (result.stdout) safeSend(ws, { type: 'stdout', data: toCrlf(result.stdout) });
                if (result.stderr) safeSend(ws, { type: 'stderr', data: toCrlf(result.stderr) });
                if (result.message) safeSend(ws, { type: 'stderr', data: toCrlf(result.message) + '\r\n' });

                const statusId = result.status.id;
                const statusDesc = result.status.description || 'Completed';

                if (statusId === 5) {
                    safeSend(ws, { type: 'stderr', data: '\r\n[Time Limit Exceeded]\r\n' });
                } else if (statusId === 6) {
                    safeSend(ws, { type: 'stderr', data: `\r\n[Compilation Error: ${statusDesc}]\r\n` });
                } else if (statusId > 3) {
                    safeSend(ws, { type: 'stderr', data: `\r\n[${statusDesc}]\r\n` });
                }

                const exitCode = statusId === 3
                    ? 0
                    : (typeof result.exit_code === 'number' && result.exit_code !== 0 ? result.exit_code : 1);

                safeSend(ws, {
                    type: 'exit',
                    code: exitCode,
                    status: statusDesc,
                    time: result.time || null,
                    memory: result.memory || null,
                });
                return { handled: true, code: exitCode, status: statusDesc };
            } catch (err) {
                lastErr = err;
                const msg = formatRemoteHttpError(engineName, err);
                console.warn(`[execute] ${engineName} attempt ${attempt + 1} failed [${language}]: ${msg}`);
                if (!isTransientRemoteError(err)) break;
                if (attempt === 0) await new Promise(r => setTimeout(r, 500));
            }
        }

        return { handled: false, error: formatRemoteHttpError(engineName, lastErr || new Error('Unknown error')) };
    }

    // ==========================================
    // REMOTE WANDBOX FALLBACK (real compiler execution)
    // ==========================================
    async tryWandbox(compiler, language, code, stdin, ws) {
        const startTime = Date.now();
        try {
            const response = await remoteClient.post(WANDBOX_URL, {
                compiler,
                code,
                stdin: stdin || '',
            });
            const data = response.data;
            if (!data || typeof data !== 'object') {
                return { handled: false, error: 'Wandbox returned an invalid response.' };
            }

            // Detect container/infrastructure failures on Wandbox (never report fake success)
            if (data.compiler_error && /ERROR \(catatonit|failed to exec pid1/i.test(data.compiler_error)) {
                return { handled: false, error: `Wandbox compiler '${compiler}' container error.` };
            }

            if (data.compiler_error) safeSend(ws, { type: 'stderr', data: toCrlf(data.compiler_error) });
            if (data.program_output) safeSend(ws, { type: 'stdout', data: toCrlf(data.program_output) });
            if (data.program_error) safeSend(ws, { type: 'stderr', data: toCrlf(data.program_error) });

            const exitCode = Number.isFinite(Number(data.status)) ? Number(data.status) : 1;
            const status = exitCode === 0 ? 'Accepted' : (data.compiler_error && !data.program_output ? 'Compilation Error' : 'Runtime Error');
            const elapsed = ((Date.now() - startTime) / 1000).toFixed(3);
            safeSend(ws, { type: 'exit', code: exitCode, status, time: elapsed });
            return { handled: true, code: exitCode, status };
        } catch (err) {
            const msg = formatRemoteHttpError('Wandbox', err);
            console.warn(`[execute] Wandbox failed [${language}]: ${msg}`);
            return { handled: false, error: msg };
        }
    }

    // ==========================================
    // HTTP EXECUTE WRAPPER (for /api/execute)
    // ==========================================
    async executeHttp(language, code, stdin) {
        return new Promise((resolve) => {
            const id = crypto.randomUUID();
            let stdout = '';
            let stderr = '';
            let compileOutput = '';
            let settled = false;

            const finish = (payload) => {
                if (settled) return;
                settled = true;
                clearTimeout(safetyTimer);
                resolve(payload);
            };

            const safetyTimer = setTimeout(() => {
                this.killProcess(id);
                finish({
                    success: false,
                    stdout,
                    stderr: (stderr + '\n[Execution timed out (35s)]').trim(),
                    compile_output: compileOutput,
                    exit_code: 124,
                    status: 'Time Limit Exceeded',
                    execution_time: '35.000',
                    memory: null,
                    error: 'Time Limit Exceeded',
                    output: (stdout + (stderr ? '\n' + stderr : '') + '\n[Execution timed out (35s)]').trim(),
                });
            }, 35000);

            const mockWs = {
                send: (msgStr) => {
                    try {
                        const msg = JSON.parse(msgStr);
                        if (msg.type === 'stdout') stdout += msg.data;
                        if (msg.type === 'stderr') {
                            stderr += msg.data;
                            if (/\[Compilation Error|error:|Error:/i.test(msg.data)) {
                                compileOutput += msg.data;
                            }
                        }
                        if (msg.type === 'exit') {
                            const exitCode = msg.code !== undefined && msg.code !== null ? msg.code : 1;
                            const status = msg.status || (exitCode === 0 ? 'Accepted' : 'Error');
                            finish({
                                success: exitCode === 0,
                                stdout,
                                stderr,
                                compile_output: compileOutput,
                                exit_code: exitCode,
                                status,
                                execution_time: msg.time || null,
                                memory: msg.memory || null,
                                error: exitCode !== 0 ? (stderr.trim() || status) : null,
                                output: (stdout + (stderr ? (stdout ? '\n' : '') + stderr : '')).trim()
                            });
                        }
                    } catch (_) {}
                }
            };

            this.execute(id, language, code, stdin, mockWs, { closeStdin: true }).catch((err) => {
                finish({
                    success: false,
                    stdout,
                    stderr: err.message,
                    compile_output: compileOutput,
                    exit_code: 1,
                    status: 'Error',
                    execution_time: null,
                    memory: null,
                    error: err.message,
                    output: `Execution error: ${err.message}`
                });
            });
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
                if (isWin && child.pid) {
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
