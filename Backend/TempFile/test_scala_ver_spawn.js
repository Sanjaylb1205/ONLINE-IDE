const { spawn } = require('child_process');
const p = 'C:\\Users\\nkira\\AppData\\Local\\Programs\\Scala3\\scala3-3.4.2\\bin';
const child = spawn('scala.bat', ['-version'], { shell: true, env: { ...process.env, PATH: p + ';' + process.env.PATH } });
child.stdout.on('data', d => console.log('OUT:', d.toString()));
child.stderr.on('data', d => console.log('ERR:', d.toString()));