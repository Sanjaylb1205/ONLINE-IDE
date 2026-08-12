const WebSocket = require('ws');
const crypto = require('crypto');

const ws = new WebSocket('ws://localhost:5000/api/execute');

ws.on('open', () => {
    console.log('Connected to IDE backend.');
    const code = `
#include <stdio.h>
int main() {
    int n;
    int sum = 0;
    scanf("%d", &n);
    for (int i = 0; i < n; i++) {
        int value;
        scanf("%d", &value);
        sum += value;
    }
    printf("Sum = %d\\n", sum);
    return 0;
}`;
    ws.send(JSON.stringify({
        type: 'execute',
        language: 'c',
        code: code,
        stdin: '5\n10 20 30 40 50'
    }));
});

ws.on('message', (msg) => {
    const data = JSON.parse(msg);
    if (data.type === 'stdout') {
        console.log('STDOUT:', data.data.trim());
    } else if (data.type === 'stderr') {
        console.error('STDERR:', data.data.trim());
    } else if (data.type === 'exit') {
        console.log('Exited with code:', data.code);
        process.exit(0);
    }
});
