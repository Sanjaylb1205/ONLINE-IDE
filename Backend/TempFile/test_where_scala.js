const { execSync } = require('child_process');
try {
  console.log(execSync('where scala').toString());
} catch(e) {
  console.log('Not in PATH yet');
}