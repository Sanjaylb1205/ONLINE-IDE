const { spawn } = require('child_process');
const customPath = 'C:\\Strawberry\\perl\\bin;' + process.env.PATH;
const child = spawn('perl', ['-v'], { env: { ...process.env, PATH: customPath } });
child.stdout.on('data', (d) => console.log('OUT:', d.toString()));
child.stderr.on('data', (d) => console.log('ERR:', d.toString()));
child.on('error', (e) => console.log('ERROR:', e.message));
child.on('close', (code) => console.log('CLOSE:', code));