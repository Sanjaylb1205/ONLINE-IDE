const { spawn } = require('child_process');
const customPath = process.env.PATH + ';C:\\Users\\nkira\\AppData\\Local\\Programs\\Swift\\Runtimes\\6.3.3\\usr\\bin';
const start = Date.now();
const env = { ...process.env, PATH: customPath };
const child = spawn('.\\\\12345.exe', [], { env, cwd: 'C:\\Users\\nkira\\OneDrive\\Pictures\\online-ide-main\\online-ide-main\\Backend\\TempFile' });
child.stdout.on('data', d => console.log('OUT:', d.toString()));
child.stderr.on('data', d => console.log('ERR:', d.toString()));
child.on('close', code => {
    console.log('Execute exited with code', code, 'in', Date.now() - start, 'ms');
});
child.on('error', err => {
    console.log('Execute error:', err.message);
});