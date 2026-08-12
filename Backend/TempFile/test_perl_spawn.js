const { spawn } = require('child_process');
const child = spawn('perl', ['-v'], { env: { ...process.env, PATH: 'C:\\Strawberry\\perl\\bin;' + process.env.PATH } });
child.stdout.on('data', (d) => console.log('OUT:', d.toString()));
child.stderr.on('data', (d) => console.log('ERR:', d.toString()));
child.on('error', (e) => console.log('ERROR:', e.code));
child.on('close', (code) => console.log('CLOSE:', code));