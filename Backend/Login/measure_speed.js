const { execSync } = require('child_process');
const fs = require('fs');

const code = `
#include <stdio.h>
int main() {
    printf("Hello from C\\n");
    return 0;
}
`;
fs.writeFileSync('test_speed.c', code);

console.log('Testing GCC compilation speed...');
const startCompile = Date.now();
try {
    execSync('gcc -O3 test_speed.c -o test_speed.exe');
    console.log(`Compilation took: ${Date.now() - startCompile}ms`);
} catch (e) {
    console.error('Compilation failed', e.message);
}

console.log('Testing Execution speed...');
const startRun = Date.now();
try {
    const out = execSync('.\\test_speed.exe');
    console.log(`Execution took: ${Date.now() - startRun}ms`);
    console.log(`Output: ${out.toString().trim()}`);
} catch (e) {
    console.error('Execution failed', e.message);
}
