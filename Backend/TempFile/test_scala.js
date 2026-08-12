const { spawn } = require('child_process');
const fs = require('fs');
fs.writeFileSync('main.scala', 'object QueueProgram extends App { println(\"Hello from Scala!\") }');
const child = spawn('scala', ['main.scala'], { shell: true });
child.stdout.on('data', d => console.log('OUT:', d.toString()));
child.stderr.on('data', d => console.log('ERR:', d.toString()));
child.on('close', code => console.log('CLOSE:', code));