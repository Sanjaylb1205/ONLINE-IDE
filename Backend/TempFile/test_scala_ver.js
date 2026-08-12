const { execSync } = require('child_process');
try {
  const p = 'C:\\Users\\nkira\\AppData\\Local\\Programs\\Scala3\\scala3-3.4.2\\bin';
  const out = execSync('scala.bat -version', { env: { ...process.env, PATH: p + ';' + process.env.PATH } });
  console.log('OUT:', out.toString());
} catch(e) {
  console.log('ERR:', e.toString());
}