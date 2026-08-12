const { spawn } = require('child_process');
const fs = require('fs');
fs.writeFileSync('main.scala', 'object QueueProgram extends App { println(\"Hello from Scala!\") }');
const child = spawn('scala.bat', ['main.scala'], { shell: true, env: { ...process.env, PATH: 'C:\\Users\\nkira\\AppData\\Local\\Programs\\Scala3\\scala3-3.4.2\\bin;' + process.env.PATH } });
child.stdout.on('data', d => console.log('OUT:', d.toString()));
child.stderr.on('data', d => console.log('ERR:', d.toString()));
child.on('close', code => console.log('CLOSE:', code));