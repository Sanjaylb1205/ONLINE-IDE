const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execSync } = require('child_process');
const crypto = require('crypto');

// Configuration
const EXECUTIONS_DIR = path.join(os.tmpdir(), 'online-ide-executions');
const TIMEOUT_MS = 60000; // 60 seconds
const MAX_OUTPUT_SIZE = 1024 * 1024; // 1MB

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
        filename: 'Main.java',
        compile: ['javac', ['Main.java']],
        run: ['java', ['Main']]
    },
    'c': {
        filename: 'main.c',
        compile: ['gcc', ['-O3', 'main.c', '-o', `main${exeExt}`]],
        run: [`./main${exeExt}`, []]
    },
    'cpp': {
        filename: 'main.cpp',
        compile: ['g++', ['-O3', 'main.cpp', '-o', `main${exeExt}`]],
        run: [`./main${exeExt}`, []]
    },
    'rust': {
        filename: 'main.rs',
        compile: ['rustc', isWin ? ['--target', 'x86_64-pc-windows-gnu', 'main.rs', '-o', `main${exeExt}`] : ['main.rs', '-o', `main${exeExt}`]],
        run: [`./main${exeExt}`, []]
    },
    'go': {
        filename: 'main.go',
        compile: ['go', ['build', '-o', `main${exeExt}`, 'main.go']],
        run: [`./main${exeExt}`, []]
    },
    'csharp': {
        filename: 'Program.cs',
        compile: ['dotnet', ['build', '-c', 'Release', '-nologo']],
        run: ['dotnet', [isWin ? 'bin\\Release\\net8.0\\main.dll' : 'bin/Release/net8.0/main.dll']]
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
        run: [isWin ? path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'Scala3', 'scala3-3.4.2', 'bin', 'scala.bat') : 'scala', ['main.scala']]
    },
    'julia': {
        filename: 'main.jl',
        run: [isWin ? path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'Julia-1.12.6', 'bin', 'julia.exe') : 'julia', ['main.jl']]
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
        compile: ['dotnet', ['build', '-c', 'Release', '-nologo']],
        run: ['dotnet', [isWin ? 'bin\\Release\\net8.0\\main.dll' : 'bin/Release/net8.0/main.dll']]
    },
    'fortran': {
        filename: 'main.f90',
        compile: ['gfortran', ['-O3', 'main.f90', '-o', `main${exeExt}`]],
        run: [`./main${exeExt}`, []]
    },
    'groovy': {
        filename: 'main.groovy',
        run: [isWin ? 'groovy.bat' : 'groovy', ['main.groovy']]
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
        run: ['octave', ['--no-gui', '--silent', 'main.m']]
    },
    'mql': {
        filename: 'main.js',
        run: ['mongosh', ['--quiet', '--nodb', 'main.js']]
    },
    'mysql': {
        filename: 'query.sql',
        run: ['mysql', ['-u', 'root', '-e', 'source query.sql']]
    },
    'objective-c': {
        filename: 'main.m',
        compile: ['gcc', ['-framework', 'Foundation', 'main.m', '-o', `main${exeExt}`]],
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

            // Force stdout to be unbuffered so prompts appear immediately over pipes
            if (language === 'c' || language === 'cpp') {
                finalCode = `#include <stdio.h>\nvoid _force_unbuffered_stdout() __attribute__((constructor));\nvoid _force_unbuffered_stdout() { setvbuf(stdout, NULL, _IONBF, 0); }\n` + finalCode;
            }

            const sourcePath = path.join(workDir, config.filename);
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
            if (config.compile) {
                const [cmd, args] = config.compile;
                try {
                    await this.runProcess(id, cmd, args, workDir, null, ws, true);
                } catch (err) {
                    ws.send(JSON.stringify({ type: 'exit', code: err.code || 1 }));
                    this.cleanup(workDir);
                    return;
                }
            }

            // 4. Run Code
            const [runCmd, runArgs] = config.run;
            const exitCode = await this.runProcess(id, runCmd, runArgs, workDir, stdin, ws, false);
            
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

    runProcess(id, cmd, args, cwd, stdin, ws, isCompile) {
        return new Promise((resolve, reject) => {
            // Fix Windows run commands
            if (isWin && cmd.startsWith('./')) {
                cmd = path.join(cwd, cmd.replace('./', ''));
            }

            let customPath = process.env.PATH || '';
            if (isWin) {
                // Hard-inject winget gcc path into environment to ensure it's always found
                const wingetGccPath = path.join(os.homedir(), 'AppData', 'Local', 'Microsoft', 'WinGet', 'Packages', 'BrechtSanders.WinLibs.POSIX.UCRT_Microsoft.Winget.Source_8wekyb3d8bbwe', 'mingw64', 'bin');
                if (!customPath.includes(wingetGccPath)) {
                    customPath = `${wingetGccPath};${customPath}`;
                }
                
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
                    const swiftBase = path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'Swift');
                    const swiftToolchainsDir = path.join(swiftBase, 'Toolchains');
                    if (fs.existsSync(swiftToolchainsDir)) {
                        const toolchains = fs.readdirSync(swiftToolchainsDir);
                        if (toolchains.length > 0) {
                            const swiftPath = path.join(swiftToolchainsDir, toolchains[0], 'usr', 'bin');
                            if (!customPath.includes(swiftPath)) {
                                customPath = `${swiftPath};${customPath}`;
                            }
                        }
                    }
                    const swiftRuntimesDir = path.join(swiftBase, 'Runtimes');
                    if (fs.existsSync(swiftRuntimesDir)) {
                        const runtimes = fs.readdirSync(swiftRuntimesDir);
                        if (runtimes.length > 0) {
                            const runtimePath = path.join(swiftRuntimesDir, runtimes[0], 'usr', 'bin');
                            if (!customPath.includes(runtimePath)) {
                                customPath = `${runtimePath};${customPath}`;
                            }
                        }
                    }
                    const swiftPlatformsDir = path.join(swiftBase, 'Platforms');
                    if (fs.existsSync(swiftPlatformsDir)) {
                        const platforms = fs.readdirSync(swiftPlatformsDir);
                        if (platforms.length > 0) {
                            const sdkPath = path.join(swiftPlatformsDir, platforms[0], 'Windows.platform', 'Developer', 'SDKs', 'Windows.sdk');
                            if (fs.existsSync(sdkPath)) {
                                process.env.SDKROOT = sdkPath;
                            }
                        }
                    }
                    const kotlinPath = path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'Kotlin', 'kotlinc', 'bin');
                    if (fs.existsSync(kotlinPath) && !customPath.includes(kotlinPath)) {
                        customPath = `${kotlinPath};${customPath}`;
                    }

                    // Hard-inject Strawberry Perl
                    const perlPath = 'C:\\Strawberry\\perl\\bin';
                    if (fs.existsSync(perlPath) && !customPath.includes(perlPath)) {
                        customPath = `${perlPath};${customPath}`;
                    }

                    // Hard-inject Scala 3
                    const scalaPath = path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'Scala3', 'scala3-3.4.2', 'bin');
                    if (fs.existsSync(scalaPath) && !customPath.includes(scalaPath)) {
                        customPath = `${scalaPath};${customPath}`;
                    }

                    // Hard-inject Julia
                    const juliaPath = path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'Julia-1.12.6', 'bin');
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

            const env = { ...process.env, PYTHONIOENCODING: 'utf8', LANG: 'en_US.UTF-8', PATH: customPath };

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
            if (isWin && (cmd.endsWith('.cmd') || cmd.endsWith('.bat'))) {
                spawnOpts.shell = true;
            }
            const child = spawn(cmd, args, spawnOpts);
            this.runningProcesses.set(id, child);

            let outputSize = 0;
            let outputLimitReached = false;
            let compileOutput = '';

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
            
            // If it's a compile step, end the stdin immediately as it doesn't need interactivity
            if (isCompile) {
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
