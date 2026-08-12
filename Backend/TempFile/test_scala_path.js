const os = require('os');
const path = require('path');
const fs = require('fs');
const p = path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'Scala3', 'scala3-3.4.2', 'bin');
console.log('Path:', p);
console.log('Exists:', fs.existsSync(p));