const { spawn } = require('child_process');
const fs = require('fs');
fs.writeFileSync('main_foundation.swift', 'import Foundation; print("hello foundation")');
const customPath = process.env.PATH + ';C:\\Users\\nkira\\AppData\\Local\\Programs\\Swift\\Runtimes\\6.3.3\\usr\\bin';
const start = Date.now();
const env = { ...process.env, PATH: customPath, SDKROOT: 'C:\\Users\\nkira\\AppData\\Local\\Programs\\Swift\\Platforms\\6.3.3\\Windows.platform\\Developer\\SDKs\\Windows.sdk' };
const child = spawn('C:\\Users\\nkira\\AppData\\Local\\Programs\\Swift\\Toolchains\\6.3.3+Asserts\\usr\\bin\\swiftc.exe', ['main_foundation.swift', '-o', 'main_foundation.exe'], { env, cwd: 'C:\\Users\\nkira\\OneDrive\\Pictures\\online-ide-main\\online-ide-main\\Backend\\TempFile' });
child.stdout.on('data', d => console.log('OUT:', d.toString()));
child.stderr.on('data', d => console.log('ERR:', d.toString()));
child.on('close', code => {
    console.log('Compile exited with code', code, 'in', Date.now() - start, 'ms');
});