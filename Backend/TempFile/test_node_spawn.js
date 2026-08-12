const { spawn } = require('child_process');
const fs = require('fs');
fs.writeFileSync('test_node.swift', 'print("hello from node")');
const start = Date.now();
const child = spawn('C:\\Users\\nkira\\AppData\\Local\\Programs\\Swift\\Toolchains\\6.3.3+Asserts\\usr\\bin\\swiftc.exe', ['test_node.swift'], {
    env: { ...process.env, SDKROOT: 'C:\\Users\\nkira\\AppData\\Local\\Programs\\Swift\\Platforms\\6.3.3\\Windows.platform\\Developer\\SDKs\\Windows.sdk' }
});
child.stdout.on('data', d => console.log('OUT:', d.toString()));
child.stderr.on('data', d => console.log('ERR:', d.toString()));
child.on('close', code => {
    console.log('Compile exited with code', code, 'in', Date.now() - start, 'ms');
});