const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execSync } = require('child_process');
const crypto = require('crypto');

// Suppress the specific Node 21+ DEP0190 shell execution warning to keep terminal clean
process.on('warning', (warning) => {
    if (warning.name === 'DeprecationWarning' && warning.code === 'DEP0190') return;
    console.warn(warning);
});

// Configuration
const EXECUTIONS_DIR = path.join(os.tmpdir(), 'online-ide-executions');
const TIMEOUT_MS = 120000; // 120 seconds
const MAX_OUTPUT_SIZE = 5 * 1024 * 1024; // 5MB

// Ensure base executions dir exists
if (!fs.existsSync(EXECUTIONS_DIR)) {
    fs.mkdirSync(EXECUTIONS_DIR, { recursive: true });
}

const isWin = process.platform === 'win32';
const exeExt = isWin ? '.exe' : '';

const LANGUAGES = {
    'python': {
        filename: 'main.py',
        run: ['python', ['-u', 'main.py']]
    },
    'javascript': {
        filename: 'main.js',
        run: ['node', ['main.js']]
    },
    'java': {
        filename: 'main.java',
        compile: null,
        run: ['java', ['main.java']]
    },
    'c': {
        filename: 'main.c',
        compile: ['gcc', ['main.c', '-o', `main${exeExt}`]],
        run: [`./main${exeExt}`, []]
    },
    'cpp': {
        filename: 'main.cpp',
        compile: ['g++', ['main.cpp', '-o', `main${exeExt}`]],
        run: [`./main${exeExt}`, []]
    },
    'rust': {
        filename: 'main.rs',
        compile: ['rustc', ['main.rs', '-o', `main${exeExt}`]],
        run: [`./main${exeExt}`, []]
    },
    'go': {
        filename: 'main.go',
        compile: null,
        run: ['go', ['run', 'main.go']]
    },
    'csharp': {
        filename: 'Program.cs',
        compile: null,
        run: ['dotnet', ['run', '-nologo']]
    },
    'ruby': {
        filename: 'main.rb',
        compile: null,
        run: ['ruby', ['main.rb']]
    },
    'elixir': {
        filename: 'main.exs',
        compile: null,
        run: [isWin ? 'cmd.exe' : 'elixir', isWin ? ['/c', 'elixir main.exs'] : ['main.exs']]
    },
    'typescript': {
        filename: 'main.ts',
        compile: [isWin ? 'tsc.cmd' : 'tsc', ['main.ts']],
        run: ['node', ['main.js']]
    },
    'swift': {
        filename: 'main.swift',
        compile: ['swiftc', ['main.swift', '-o', `main${exeExt}`]],
        run: [`./main${exeExt}`, []]
    },
    'dart': {
        filename: 'main.dart',
        run: ['dart', ['run', 'main.dart']]
    },
    'kotlin': {
        filename: 'main.kt',
        compile: [isWin ? 'kotlinc.bat' : 'kotlinc', ['main.kt', '-include-runtime', '-d', 'main.jar']],
        run: ['java', ['-jar', 'main.jar']]
    },
    'perl': {
        filename: 'main.pl',
        run: ['perl', ['main.pl']]
    },
    'scala': {
        filename: 'main.scala',
        run: [isWin ? 'scala.cmd' : 'scala', ['main.scala']]
    },
    'julia': {
        filename: 'main.jl',
        run: [isWin ? 'julia.exe' : 'julia', ['main.jl']]
    },
    'sql': {
        filename: 'query.sql',
        run: ['sqlite3', ['db.sqlite3', '.read query.sql']] // SQLite mock
    },
    'assembly': {
        filename: 'main.asm',
        compile: isWin ? ['cmd.exe', ['/c', 'nasm -f win64 main.asm -o main.o && gcc main.o -o main.exe']] : ['sh', ['-c', 'nasm -f elf64 main.asm -o main.o && gcc main.o -no-pie -o main']],
        run: [`./main${exeExt}`, []]
    },
    'bash': {
        filename: 'main.sh',
        run: ['bash', ['main.sh']]
    },
    'cobol': {
        filename: 'main.cbl',
        compile: ['cobc', ['-x', '-o', `main${exeExt}`, 'main.cbl']],
        run: [`./main${exeExt}`, []]
    },

    'erlang': {
        filename: 'main.erl',
        compile: ['erlc', ['main.erl']],
        run: ['erl', ['-noshell', '-s', 'main', 'start', '-s', 'init', 'stop']]
    },
    'fsharp': {
        filename: 'main.fs',
        compile: null,
        run: ['dotnet', ['run', '-nologo']]
    },
    'fortran': {
        filename: 'main.f90',
        compile: ['gfortran', ['main.f90', '-o', `main${exeExt}`]],
        run: [`./main${exeExt}`, []]
    },
    'groovy': {
        filename: 'main.groovy',
        run: [isWin ? 'groovy.cmd' : 'groovy', ['main.groovy']]
    },
    'haskell': {
        filename: 'main.hs',
        run: ['runhaskell', ['main.hs']]
    },
    'lisp': {
        filename: 'main.lisp',
        run: ['sbcl', ['--script', 'main.lisp']]
    },
    'lua': {
        filename: 'main.lua',
        run: ['lua', ['main.lua']]
    },
    'matlab': {
        filename: 'main.m',
        run: ['octave-cli', ['--silent', 'main.m']]
    },
    'mql': {
        filename: 'main.js',
        run: ['mongosh', ['--quiet', '--nodb', 'main.js']]
    },
    'mysql': {
        filename: 'query.sql',
        run: [isWin ? 'cmd.exe' : 'sh', isWin ? ['/c', 'mysql -h 127.0.0.1 -u root < query.sql'] : ['-c', 'mysql -h 127.0.0.1 -u root < query.sql']]
    },
    'objective-c': {
        filename: 'main.m',
        compile: [
            isWin ? 'clang' : 'clang',
            isWin ? [
                '-o', `main${exeExt}`,
                'main.m',
                `-I${path.join(os.homedir(), 'scoop', 'apps', 'msys2', 'current', 'mingw64', 'include', 'GNUstep')}`,
                '-fobjc-runtime=gnustep-2.0',
                '-fblocks',
                '-fconstant-string-class=NSConstantString',
                '-D_NATIVE_OBJC_EXCEPTIONS',
                `-L${path.join(os.homedir(), 'scoop', 'apps', 'msys2', 'current', 'mingw64', 'lib')}`,
                '-lobjc',
                '-lgnustep-base',
                '-ldispatch',
                '-lBlocksRuntime'
            ] : [
                '-framework', 'Foundation', 'main.m', '-o', `main${exeExt}`
            ]
        ],
        run: [`./main${exeExt}`, []]
    },
    'php': {
        filename: 'main.php',
        run: ['php', ['main.php']]
    },
    'postgresql': {
        filename: 'query.sql',
        run: ['psql', ['-U', 'postgres', '-f', 'query.sql']]
    },
    'prolog': {
        filename: 'main.pl',
        run: ['swipl', ['-q', '-t', 'main', '-s', 'main.pl']]
    },
    'powershell': {
        filename: 'main.ps1',
        run: [isWin ? 'powershell' : 'pwsh', ['-ExecutionPolicy', 'Bypass', '-File', 'main.ps1']]
    },
    'r': {
        filename: 'main.R',
        run: ['Rscript', ['main.R']]
    },
    'swift': {
        filename: 'main.swift',
        compile: ['swiftc', ['main.swift']],
        run: [`./main${exeExt}`, []]
    },
    'vbnet': {
        filename: 'main.vb',
        compile: ['vbc', ['main.vb']],
        run: [`./main${exeExt}`, []]
    },
    'verilog': {
        filename: 'main.v',
        compile: ['iverilog', ['-o', 'main.vvp', 'main.v']],
        run: ['vvp', ['main.vvp']]
    },
    'vhdl': {
        filename: 'main.vhd',
        compile: ['ghdl', ['-a', 'main.vhd']],
        run: ['ghdl', ['-e', 'main']]
    }
};

class ExecutionManager {
    constructor() {
        this.runningProcesses = new Map(); // id -> child process
    }

    async execute(id, language, code, stdin, ws) {
        let workDir = path.join(EXECUTIONS_DIR, id);
        
        try {
            const config = LANGUAGES[language];
            if (!config) {
                ws.send(JSON.stringify({ type: 'stderr', data: `Language '${language}' is not supported locally.\n` }));
                ws.send(JSON.stringify({ type: 'exit', code: 1 }));
                return;
            }
            
            let runConfig = { ...config };

            // Swift Cloud Fallback: if swiftc is not installed locally, use Judge0 directly
            if (language === 'swift') {
                let swiftcFound = false;
                try {
                    execSync('swiftc --version', { stdio: 'ignore', timeout: 5000 });
                    swiftcFound = true;
                } catch (e) {
                    // swiftc not on PATH, check known locations
                    const swiftLocations = [
                        path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'Swift'),
                        path.join(os.homedir(), 'scoop', 'apps', 'swift', 'current'),
                        path.join(os.homedir(), 'scoop', 'apps', 'swift', 'current', 'extract_folder', 'LocalApp', 'Programs', 'Swift')
                    ];
                    for (const base of swiftLocations) {
                        const tcDir = path.join(base, 'Toolchains');
                        if (fs.existsSync(tcDir)) {
                            const items = fs.readdirSync(tcDir);
                            let binPath = path.join(tcDir, 'usr', 'bin', 'swiftc.exe');
                            if (!fs.existsSync(binPath) && items.length > 0) {
                                binPath = path.join(tcDir, items[0], 'usr', 'bin', 'swiftc.exe');
                            }
                            if (fs.existsSync(binPath)) { swiftcFound = true; break; }
                        }
                    }
                }

                if (!swiftcFound) {
                    ws.send(JSON.stringify({ type: 'stdout', data: '⚡ Running Swift via Cloud Execution...\n' }));
                    try {
                        const axios = require('axios');
                        const JUDGE0_URL = "https://ce.judge0.com/submissions?base64_encoded=false&wait=true";
                        const response = await axios.post(JUDGE0_URL, {
                            language_id: 83,
                            source_code: code,
                            stdin: stdin || "",
                            cpu_time_limit: 10.0,
                            wall_time_limit: 15.0
                        }, { headers: { "Content-Type": "application/json", "Accept": "application/json" }, timeout: 20000 });

                        const result = response.data;
                        if (result) {
                            if (result.compile_output) ws.send(JSON.stringify({ type: 'stderr', data: result.compile_output }));
                            if (result.stdout) ws.send(JSON.stringify({ type: 'stdout', data: result.stdout }));
                            if (result.stderr) ws.send(JSON.stringify({ type: 'stderr', data: result.stderr }));
                            const exitCode = (result.status && result.status.id === 3) ? 0 : 1;
                            if (result.status && result.status.description && result.status.description !== "Accepted") {
                                ws.send(JSON.stringify({ type: 'stderr', data: `[Status: ${result.status.description}]\n` }));
                            }
                            ws.send(JSON.stringify({ type: 'exit', code: exitCode }));
                        } else {
                            ws.send(JSON.stringify({ type: 'stderr', data: 'Cloud execution returned no result.\n' }));
                            ws.send(JSON.stringify({ type: 'exit', code: 1 }));
                        }
                    } catch (cloudErr) {
                        ws.send(JSON.stringify({ type: 'stderr', data: `Cloud execution error: ${cloudErr.message}\n` }));
                        ws.send(JSON.stringify({ type: 'exit', code: 1 }));
                    }
                    return; // Skip all local execution
                }
            }

            // 1. Create Workspace
            fs.mkdirSync(workDir, { recursive: true });

            // 2. Write Source Code
            if (code.split('\n').length > 20000) {
                ws.send(JSON.stringify({ type: 'stderr', data: 'Execution Error: Code cannot exceed 20000 lines.\n' }));
                ws.send(JSON.stringify({ type: 'exit', code: 1 }));
                return;
            }

            let finalCode = code;
            
            // Fix Erlang module name mismatch
            if (language === 'erlang') {
                finalCode = finalCode.replace(/^\s*-module\s*\([\s\S]*?\)\s*\./m, '-module(main).');
            }
            
            // Fix Perl unbuffered output (autoflush)
            if (language === 'perl') {
                finalCode = `$|=1;\n` + finalCode;
            }
            
            // Fix Ruby unbuffered output
            if (language === 'ruby') {
                finalCode = `$stdout.sync = true\n$stderr.sync = true\n` + finalCode;
            }
            
            // Fix Java public class naming mismatch
            if (language === 'java') {
                let className = 'Main';
                const publicClassMatch = finalCode.match(/public\s+(?:class|record|enum|interface)\s+([A-Za-z0-9_]+)/);
                if (publicClassMatch) {
                    className = publicClassMatch[1];
                } else {
                    // Fallback to finding class with main method
                    const mainClassMatch = finalCode.match(/class\s+([A-Za-z0-9_]+)[\s\S]*?public\s+static\s+void\s+main/);
                    if (mainClassMatch) {
                        className = mainClassMatch[1];
                    }
                }
                runConfig.filename = `${className}.java`;
                runConfig.compile = ['javac', [`${className}.java`]];
                runConfig.run = ['java', [className]];
            }
            
            // Polyfill localStorage for JavaScript so frontend scripts don't crash and avoid Node 22 warning
            if (language === 'javascript') {
                finalCode = `Object.defineProperty(global, 'localStorage', {
    value: {
        _data: {},
        setItem: function(id, val) { return this._data[id] = String(val); },
        getItem: function(id) { return this._data.hasOwnProperty(id) ? this._data[id] : null; },
        removeItem: function(id) { return delete this._data[id]; },
        clear: function() { return this._data = {}; }
    },
    writable: true,
    configurable: true
});\n` + finalCode;
            }

            // Force stdout to be unbuffered so prompts appear immediately over pipes
            if (language === 'c' || language === 'cpp') {
                finalCode = `#include <stdio.h>\nvoid _force_unbuffered_stdout() __attribute__((constructor));\nvoid _force_unbuffered_stdout() { setvbuf(stdout, NULL, _IONBF, 0); }\n` + finalCode;
            }
            if (language === 'lua') {
                finalCode = `io.stdout:setvbuf("no")\nio.stderr:setvbuf("no")\n` + finalCode;
            }
            if (language === 'matlab') {
                finalCode = `page_screen_output(0, 'local');\nmore off;\n` + finalCode;
            }
            if (language === 'mql') {
                // 'use db' is a shell helper and invalid in mongosh scripts, replace with proper JS
                finalCode = finalCode.replace(/^\s*use\s+([a-zA-Z0-9_-]+)\s*;?\s*$/gm, 'db = db.getSiblingDB("$1");');
            }


            const sourcePath = path.join(workDir, runConfig.filename);
            fs.writeFileSync(sourcePath, finalCode);
            
            // Dummy SQL DB if SQL
            if (language === 'sql') {
                fs.writeFileSync(path.join(workDir, 'db.sqlite3'), '');
            }

            // C# Project file
            if (language === 'csharp') {
                fs.writeFileSync(path.join(workDir, 'main.csproj'), '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net8.0</TargetFramework><ImplicitUsings>enable</ImplicitUsings><Nullable>enable</Nullable><AssemblyName>main</AssemblyName></PropertyGroup></Project>');
            }

            // F# Project file
            if (language === 'fsharp') {
                fs.writeFileSync(path.join(workDir, 'main.fsproj'), '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net8.0</TargetFramework><AssemblyName>main</AssemblyName></PropertyGroup><ItemGroup><Compile Include="main.fs" /></ItemGroup></Project>');
            }

            // 3. Compile if necessary
            if (runConfig.compile) {
                const [cmd, args] = runConfig.compile;
                try {
                    await this.runProcess(id, cmd, args, workDir, null, ws, true, language);
                } catch (err) {
                    if (language === 'swift' && err.message && err.message.includes('missing on the server')) {
                        ws.send(JSON.stringify({ type: 'stdout', data: '\n[Local Swift compiler not found. Falling back to Cloud Execution...]\n' }));
                        try {
                            const axios = require('axios');
                            const JUDGE0_API_URL = "https://ce.judge0.com/submissions?base64_encoded=false&wait=true";
                            const response = await axios.post(JUDGE0_API_URL, {
                                language_id: 83, // Swift
                                source_code: finalCode,
                                stdin: stdin || "",
                                cpu_time_limit: 5.0,
                                wall_time_limit: 10.0
                            }, { headers: { "Content-Type": "application/json", "Accept": "application/json" }, timeout: 15000 });
                            
                            const runResult = response.data;
                            if (runResult) {
                                if (runResult.stdout) ws.send(JSON.stringify({ type: 'stdout', data: runResult.stdout }));
                                if (runResult.stderr) ws.send(JSON.stringify({ type: 'stderr', data: runResult.stderr }));
                                if (runResult.compile_output) ws.send(JSON.stringify({ type: 'stderr', data: runResult.compile_output }));
                                if (runResult.status && runResult.status.description && runResult.status.description !== "Accepted") {
                                    ws.send(JSON.stringify({ type: 'stderr', data: `\n[Status: ${runResult.status.description}]\n` }));
                                }
                                ws.send(JSON.stringify({ type: 'exit', code: runResult.status && runResult.status.id === 3 ? 0 : 1 }));
                            } else {
                                ws.send(JSON.stringify({ type: 'stderr', data: '\nCloud execution failed.\n' }));
                                ws.send(JSON.stringify({ type: 'exit', code: 1 }));
                            }
                        } catch (cloudErr) {
                            ws.send(JSON.stringify({ type: 'stderr', data: `\nCloud execution error: ${cloudErr.message}\n` }));
                            ws.send(JSON.stringify({ type: 'exit', code: 1 }));
                        }
                    } else {
                        ws.send(JSON.stringify({ type: 'exit', code: err.code || 1 }));
                    }
                    this.cleanup(workDir);
                    return;
                }
            }

            // 4. Run Code
            let runCmd = runConfig.run[0];
            let runArgs = [...runConfig.run[1]];

            if (language === 'mql') {
                const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
                
                // Add health check
                const { checkMongoRunning } = require('./utils/mongoServer');
                const port = mongoUri.match(/:(\d+)/)?.[1] || 27017;
                const host = mongoUri.match(/mongodb:\/\/([^:]+)/)?.[1] || '127.0.0.1';
                
                const isMongoRunning = await checkMongoRunning(port, host);
                if (!isMongoRunning) {
                    ws.send(JSON.stringify({ type: 'stderr', data: 'MongoDB server is not running or cannot be reached.\n' }));
                    ws.send(JSON.stringify({ type: 'exit', code: 1 }));
                    this.cleanup(workDir);
                    this.runningProcesses.delete(id);
                    return;
                }

                // Remove '--nodb' and add connection string
                runArgs = runArgs.filter(arg => arg !== '--nodb');
                // Remove main.js from args so mongosh runs in interactive mode reading from stdin
                runArgs = runArgs.filter(arg => arg !== 'main.js');
                runArgs.splice(1, 0, mongoUri);
                
                // Pipe the code as standard input and ensure it exits
                finalCode = finalCode + `\nquit();\n`;
                stdin = finalCode;
            }

            const exitCode = await this.runProcess(id, runCmd, runArgs, workDir, stdin, ws, false, language);
            
            ws.send(JSON.stringify({ type: 'exit', code: exitCode }));

        } catch (err) {
            console.error(`Execution error [${id}]:`, err);
            ws.send(JSON.stringify({ type: 'stderr', data: `\nExecution failed: ${err.message}\n` }));
            ws.send(JSON.stringify({ type: 'exit', code: 1 }));
        } finally {
            this.cleanup(workDir);
            this.runningProcesses.delete(id);
        }
    }

    runProcess(id, cmd, args, cwd, stdin, ws, isCompile, language) {
        return new Promise((resolve, reject) => {
            // Fix Windows run commands
            if (isWin && cmd.startsWith('./')) {
                cmd = path.join(cwd, cmd.replace('./', ''));
            }

            let customPath = process.env.PATH || '';
            if (isWin) {
                // Hard-inject C# compiler (csc) path
                const cscPath = 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319';
                if (!customPath.includes(cscPath)) {
                    customPath = `${cscPath};${customPath}`;
                }

                // Hard-inject Modern .NET path
                const dotnetPath = path.join(os.homedir(), 'AppData', 'Local', 'Microsoft', 'dotnet');
                if (fs.existsSync(dotnetPath) && !customPath.includes(dotnetPath)) {
                    customPath = `${dotnetPath};${customPath}`;
                }

                // Hard-inject SQLite path
                const sqlitePath = path.join(os.homedir(), 'AppData', 'Local', 'Microsoft', 'WinGet', 'Packages', 'SQLite.SQLite_Microsoft.Winget.Source_8wekyb3d8bbwe');
                if (!customPath.includes(sqlitePath)) {
                    customPath = `${sqlitePath};${customPath}`;
                }

                    // Hard-inject Swift path and SDKROOT
                    try {
                        const systemSwiftBase = path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'Swift');
                        const scoopSwiftBase = path.join(os.homedir(), 'scoop', 'apps', 'swift', 'current');
                        const scoopExtractBase = path.join(os.homedir(), 'scoop', 'apps', 'swift', 'current', 'extract_folder', 'LocalApp', 'Programs', 'Swift');
                        
                        // Try system path first, then scoop paths
                        const swiftBases = [systemSwiftBase, scoopSwiftBase, scoopExtractBase];
                        
                        for (const swiftBase of swiftBases) {
                            if (!fs.existsSync(swiftBase)) continue;
                            
                            const swiftToolchainsDir = path.join(swiftBase, 'Toolchains');
                            if (fs.existsSync(swiftToolchainsDir)) {
                                const toolchains = fs.readdirSync(swiftToolchainsDir);
                                if (toolchains.length > 0) {
                                    // Handle scoop flattened path structure (just usr/bin directly under Toolchains)
                                    // vs system installer nested structure (Toolchains/<version>/usr/bin)
                                    let swiftPath = path.join(swiftToolchainsDir, 'usr', 'bin');
                                    if (!fs.existsSync(swiftPath)) {
                                        swiftPath = path.join(swiftToolchainsDir, toolchains[0], 'usr', 'bin');
                                    }
                                    
                                    if (fs.existsSync(swiftPath) && !customPath.includes(swiftPath)) {
                                        customPath = `${swiftPath};${customPath}`;
                                    }
                                }
                            }
                            
                            const swiftRuntimesDir = path.join(swiftBase, 'Runtimes');
                            if (fs.existsSync(swiftRuntimesDir)) {
                                const runtimes = fs.readdirSync(swiftRuntimesDir);
                                if (runtimes.length > 0) {
                                    let runtimePath = path.join(swiftRuntimesDir, 'usr', 'bin');
                                    if (!fs.existsSync(runtimePath)) {
                                        runtimePath = path.join(swiftRuntimesDir, runtimes[0], 'usr', 'bin');
                                    }
                                    
                                    if (fs.existsSync(runtimePath) && !customPath.includes(runtimePath)) {
                                        customPath = `${runtimePath};${customPath}`;
                                    }
                                }
                            }
                            
                            const swiftPlatformsDir = path.join(swiftBase, 'Platforms');
                            if (fs.existsSync(swiftPlatformsDir)) {
                                const platforms = fs.readdirSync(swiftPlatformsDir);
                                if (platforms.length > 0) {
                                    let sdkPath = path.join(swiftPlatformsDir, 'Windows.platform', 'Developer', 'SDKs', 'Windows.sdk');
                                    if (!fs.existsSync(sdkPath)) {
                                        sdkPath = path.join(swiftPlatformsDir, platforms[0], 'Windows.platform', 'Developer', 'SDKs', 'Windows.sdk');
                                    }
                                    
                                    if (fs.existsSync(sdkPath)) {
                                        process.env.SDKROOT = sdkPath;
                                    }
                                }
                            }
                            
                            // If we found a valid base and injected paths, stop checking
                            break;
                        }

                    const kotlinPath = path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'Kotlin', 'kotlinc', 'bin');
                    if (fs.existsSync(kotlinPath) && !customPath.includes(kotlinPath)) {
                        customPath = `${kotlinPath};${customPath}`;
                    }
                    const kotlinScoopPath = path.join(os.homedir(), 'scoop', 'apps', 'kotlin', 'current', 'bin');
                    if (fs.existsSync(kotlinScoopPath) && !customPath.includes(kotlinScoopPath)) {
                        customPath = `${kotlinScoopPath};${customPath}`;
                    }

                    // Hard-inject Perl
                    const perlPath = 'C:\\Strawberry\\perl\\bin';
                    if (fs.existsSync(perlPath) && !customPath.includes(perlPath)) {
                        customPath = `${perlPath};${customPath}`;
                    }
                    const perlScoopPath = path.join(os.homedir(), 'scoop', 'apps', 'perl', 'current', 'perl', 'bin');
                    if (fs.existsSync(perlScoopPath) && !customPath.includes(perlScoopPath)) {
                        customPath = `${perlScoopPath};${customPath}`;
                    }

                    // Hard-inject Scala 3
                    const scalaPath = path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'Scala3', 'scala3-3.4.2', 'bin');
                    if (fs.existsSync(scalaPath) && !customPath.includes(scalaPath)) {
                        customPath = `${scalaPath};${customPath}`;
                    }

                    // Hard-inject Julia (via Scoop)
                    const juliaPath = path.join(os.homedir(), 'scoop', 'apps', 'julia', 'current', 'bin');
                    if (fs.existsSync(juliaPath) && !customPath.includes(juliaPath)) {
                        customPath = `${juliaPath};${customPath}`;
                    }

                    // Hard-inject GnuCOBOL
                    const cobolPath = path.join(os.homedir(), 'AppData', 'Local', 'GnuCOBOL');
                    if (fs.existsSync(cobolPath)) {
                        const cobolBin = path.join(cobolPath, 'bin');
                        if (!customPath.includes(cobolBin)) {
                            customPath = `${cobolBin};${customPath}`;
                        }
                    }

                    // Hard-inject Dart SDK
                    const dartPath = path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'dart-sdk', 'bin');
                    if (fs.existsSync(dartPath) && !customPath.includes(dartPath)) {
                        customPath = `${dartPath};${customPath}`;
                    }

                    // Hard-inject Erlang (via Scoop)
                    const erlangPath = path.join(os.homedir(), 'scoop', 'apps', 'erlang', 'current', 'bin');
                    if (fs.existsSync(erlangPath) && !customPath.includes(erlangPath)) {
                        customPath = `${erlangPath};${customPath}`;
                    }

                    // Hard-inject Elixir (via Scoop)
                    const elixirPath = path.join(os.homedir(), 'scoop', 'apps', 'elixir', 'current', 'bin');
                    if (fs.existsSync(elixirPath) && !customPath.includes(elixirPath)) {
                        customPath = `${elixirPath};${customPath}`;
                    }

                    // Hard-inject local Go
                    const goPath = path.join(__dirname, 'go', 'bin');
                    if (fs.existsSync(goPath) && !customPath.includes(goPath)) {
                        customPath = `${goPath};${customPath}`;
                    }

                    // Hard-inject Java (via Scoop)
                    const javaPath = path.join(os.homedir(), 'scoop', 'apps', 'openjdk', 'current', 'bin');
                    if (fs.existsSync(javaPath) && !customPath.includes(javaPath)) {
                        customPath = `${javaPath};${customPath}`;
                    }

                    // Auto-inject all scoop apps' current/bin, current, and nested bin directories
                    try {
                        const scoopAppsDir = path.join(os.homedir(), 'scoop', 'apps');
                        if (fs.existsSync(scoopAppsDir)) {
                            const apps = fs.readdirSync(scoopAppsDir);
                            for (const app of apps) {
                                const appCurrent = path.join(scoopAppsDir, app, 'current');
                                const appBin = path.join(appCurrent, 'bin');
                                if (fs.existsSync(appBin) && !customPath.includes(appBin)) {
                                    customPath = `${appBin};${customPath}`;
                                }
                                if (fs.existsSync(appCurrent) && !customPath.includes(appCurrent)) {
                                    customPath = `${appCurrent};${customPath}`;
                                }
                                // Special case for octave which uses mingw64/bin
                                const octaveBin = path.join(appCurrent, 'mingw64', 'bin');
                                if (fs.existsSync(octaveBin) && !customPath.includes(octaveBin)) {
                                    customPath = `${octaveBin};${customPath}`;
                                }
                            }
                        }
                    } catch (e) {
                        // ignore scoop loop errors
                    }


                    // Hard-inject Groovy (via Scoop)
                    const groovyPath = path.join(os.homedir(), 'scoop', 'apps', 'groovy', 'current', 'bin');
                    if (fs.existsSync(groovyPath) && !customPath.includes(groovyPath)) {
                        customPath = `${groovyPath};${customPath}`;
                    }

                    // Hard-inject Haskell (via Scoop)
                    const haskellPath = path.join(os.homedir(), 'scoop', 'apps', 'haskell', 'current', 'bin');
                    if (fs.existsSync(haskellPath) && !customPath.includes(haskellPath)) {
                        customPath = `${haskellPath};${customPath}`;
                    }
                } catch (e) {
                    // Ignore path errors
                }
            }

            // Prioritize MSYS2 GCC for Objective-C, otherwise use WinLibs GCC
            if (isWin) {
                if (language === 'objective-c') {
                    const msys2GccPath = path.join(os.homedir(), 'scoop', 'apps', 'msys2', 'current', 'mingw64', 'bin');
                    customPath = `${msys2GccPath};${customPath}`;
                } else {
                    const wingetGccPath = path.join(os.homedir(), 'AppData', 'Local', 'Microsoft', 'WinGet', 'Packages', 'BrechtSanders.WinLibs.POSIX.UCRT_Microsoft.Winget.Source_8wekyb3d8bbwe', 'mingw64', 'bin');
                    customPath = `${wingetGccPath};${customPath}`;
                }
            }
            if (isWin) {
                const scoopShims = path.join(os.homedir(), 'scoop', 'shims');
                if (fs.existsSync(scoopShims) && !customPath.includes(scoopShims)) {
                    customPath = `${scoopShims};${customPath}`;
                }

                // Resolve groovy executable specifically on Windows
                if (cmd === 'groovy.cmd' || cmd === 'groovy.bat' || cmd === 'groovy') {
                    const scoopShimsGroovy = path.join(os.homedir(), 'scoop', 'shims', 'groovy.cmd');
                    const scoopGroovyBinBat = path.join(os.homedir(), 'scoop', 'apps', 'groovy', 'current', 'bin', 'groovy.bat');
                    const scoopGroovyBinCmd = path.join(os.homedir(), 'scoop', 'apps', 'groovy', 'current', 'bin', 'groovy.cmd');
                    if (fs.existsSync(scoopShimsGroovy)) {
                        cmd = scoopShimsGroovy;
                    } else if (fs.existsSync(scoopGroovyBinBat)) {
                        cmd = scoopGroovyBinBat;
                    } else if (fs.existsSync(scoopGroovyBinCmd)) {
                        cmd = scoopGroovyBinCmd;
                    }
                }
            }
            process.env.PATH = customPath;
            process.env.Path = customPath;
            const env = { 
                ...process.env, 
                PYTHONIOENCODING: 'utf8', 
                LANG: 'en_US.UTF-8', 
                PATH: customPath,
                Path: customPath
            };

            if (isWin) {
                const javaHome = path.join(os.homedir(), 'scoop', 'apps', 'openjdk', 'current');
                if (fs.existsSync(javaHome)) {
                    env.JAVA_HOME = javaHome;
                }
            }
            
            // Inject GnuCOBOL env vars
            if (isWin) {
                const cobolPath = path.join(os.homedir(), 'AppData', 'Local', 'GnuCOBOL');
                if (fs.existsSync(cobolPath)) {
                    env.COB_MAIN_DIR = cobolPath + path.sep;
                    env.COB_CONFIG_DIR = path.join(cobolPath, 'config');
                    env.COB_COPY_DIR = path.join(cobolPath, 'copy');
                    env.COB_CFLAGS = `-I"${path.join(cobolPath, 'include')}"`;
                    env.COB_LDFLAGS = `-L"${path.join(cobolPath, 'lib')}"`;
                    env.COB_LIBRARY_PATH = path.join(cobolPath, 'extras');
                }
            }

            const spawnOpts = { cwd: cwd, env: env };
            if (isWin && (cmd.endsWith('.cmd') || cmd.endsWith('.bat') || cmd.toLowerCase().includes('groovy'))) {
                spawnOpts.shell = true;
            }
            const child = spawn(cmd, args, spawnOpts);
            this.runningProcesses.set(id, child);

            let outputSize = 0;
            let outputLimitReached = false;
            let compileOutput = '';
            let mqlOutput = '';

            let timeoutId = setTimeout(() => {
                ws.send(JSON.stringify({ type: 'stderr', data: `\n[Execution timed out after ${TIMEOUT_MS / 1000} seconds]\n` }));
                this.killProcess(id);
                reject({ code: 1, message: 'Timeout' });
            }, TIMEOUT_MS);

            child.stdout.on('data', (data) => {
                if (outputLimitReached) return;
                outputSize += data.length;
                if (outputSize > MAX_OUTPUT_SIZE) {
                    outputLimitReached = true;
                    ws.send(JSON.stringify({ type: 'stderr', data: '\n[Output limit reached (1MB max)]\n' }));
                    this.killProcess(id);
                    return;
                }
                if (isCompile) {
                    compileOutput += data.toString();
                } else if (cmd.includes('mongosh')) {
                    mqlOutput += data.toString();
                } else {
                    ws.send(JSON.stringify({ type: 'stdout', data: data.toString() }));
                }
            });

            child.stderr.on('data', (data) => {
                if (outputLimitReached) return;
                outputSize += data.length;
                if (outputSize > MAX_OUTPUT_SIZE) {
                    outputLimitReached = true;
                    ws.send(JSON.stringify({ type: 'stderr', data: '\n[Output limit reached (1MB max)]\n' }));
                    this.killProcess(id);
                    return;
                }
                if (isCompile) {
                    compileOutput += data.toString();
                } else {
                    ws.send(JSON.stringify({ type: 'stderr', data: data.toString() }));
                }
            });

            // Handle initial stdin
            if (stdin && stdin.length > 0) {
                child.stdin.write(stdin);
            }
            
            // If it's a compile step or mongosh, end the stdin immediately as it doesn't need interactivity
            if (isCompile || cmd.includes('mongosh')) {
                child.stdin.end();
            }

            child.on('error', (err) => {
                clearTimeout(timeoutId);
                let msg = err.message;
                if (err.code === 'ENOENT') {
                    const pkgName = cmd.replace('.exe', '').replace('.bat', '').replace('.cmd', '');
                    msg = `The required compiler or runtime ('${cmd}') is missing on the server.\n\n` +
                          `How to fix this:\n` +
                          `1. Open a terminal on your Windows server.\n` +
                          `2. If this is a standard language, install it via scoop:\n` +
                          `   scoop install ${pkgName}\n\n` +
                          `3. If scoop cannot find it, add the extras bucket first:\n` +
                          `   scoop bucket add extras\n` +
                          `   scoop install ${pkgName}\n\n` +
                          `4. For NodeJS tools (like ts-node), run:\n` +
                          `   npm install -g ${pkgName}\n\n` +
                          `Note: After installing, you must restart the backend server so it can detect the new PATH.`;
                }
                ws.send(JSON.stringify({ type: 'stderr', data: (isCompile ? 'Compilation Error:\n' : 'Runtime Error:\n') + msg + '\n' }));
                reject({ code: 1, message: msg });
            });

            child.on('close', (code) => {
                clearTimeout(timeoutId);
                this.runningProcesses.delete(id);
                
                if (cmd.includes('mongosh') && mqlOutput.length > 0) {
                    let processed = mqlOutput.replace(/^[a-zA-Z0-9_.-]+>\s*(?:\|\s*)*/gm, '');
                    if (processed.trim()) {
                        ws.send(JSON.stringify({ type: 'stdout', data: processed + '\n' }));
                    }
                }

                if (code !== 0 && isCompile) {
                    if (compileOutput.length > 0) {
                        ws.send(JSON.stringify({ type: 'stderr', data: compileOutput }));
                    }
                    reject({ code: code, message: 'Compilation failed' });
                } else {
                    resolve(code);
                }
            });
        });
    }

    writeStdin(id, data) {
        const child = this.runningProcesses.get(id);
        if (child && child.stdin && !child.stdin.destroyed) {
            child.stdin.write(data);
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
            } catch (err) {
                // Ignore kill errors (process might have already exited)
            }
            this.runningProcesses.delete(id);
        }
    }

    cleanup(workDir) {
        try {
            if (fs.existsSync(workDir)) {
                fs.rmSync(workDir, { recursive: true, force: true });
            }
        } catch (e) {
            console.error('Cleanup error:', e);
        }
    }
}

module.exports = new ExecutionManager();
