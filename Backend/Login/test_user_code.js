const execManager = require('./ExecutionManager.js');
execManager.runProcess('test_id2', 'swiftc', ['main2.swift', '-o', 'main2.exe'], __dirname, null, { send: (d) => console.log('WS:', d.toString()) }, true)
.then(() => execManager.runProcess('test_id2', '.\\\\main2.exe', [], __dirname, null, { send: (d) => console.log('WS:', d.toString()) }, false))
.then(console.log)
.catch(console.error);