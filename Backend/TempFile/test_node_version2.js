const { spawn } = require('child_process');
const customPath = process.env.PATH + ';C:\\Users\\nkira\\AppData\\Local\\Programs\\Swift\\Runtimes\\6.3.3\\usr\\bin';
const child = spawn('C:\\Users\\nkira\\AppData\\Local\\Programs\\Swift\\Toolchains\\6.3.3+Asserts\\usr\\bin\\swiftc.exe', ['--version'], { env: { ...process.env, PATH: customPath } });
child.stdout.on('data', d => console.log('OUT:', d.toString()));
child.stderr.on('data', d => console.log('ERR:', d.toString()));
child.on('close', code => {
    console.log('Compile exited with code', code);
});