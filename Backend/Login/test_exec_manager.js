const { spawn } = require('child_process');
const fs = require('fs');
fs.writeFileSync('main.swift', 'print("hello")');
const execManager = require('./ExecutionManager.js');
execManager.runProcess('test_id', 'swiftc', ['main.swift', '-o', 'main.exe'], __dirname, null, { send: (d) => console.log('WS:', d.toString()) }, true)
.then(console.log)
.catch(console.error);