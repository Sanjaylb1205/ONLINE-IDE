const WebSocket = require('ws');

const ws = new WebSocket('ws://localhost:5000/execute');

ws.on('open', () => {
    console.log("Connected to WS");
    ws.send(JSON.stringify({
        type: 'start',
        language: 'python',
        code: `name = input("Enter full name: ")\nage = input("Enter age: ")\nprint("Name:", name)\nprint("Age:", age)`
    }));
});

let outputStr = "";
ws.on('message', (msg) => {
    const data = JSON.parse(msg);
    if (data.type === 'stdout') {
        process.stdout.write(data.data);
        outputStr += data.data;
        
        if (outputStr.includes("Enter full name: ") && !outputStr.includes("Naveen")) {
            setTimeout(() => {
                ws.send(JSON.stringify({ type: 'stdin', data: 'Naveen Kumar\n' }));
            }, 500);
        } else if (outputStr.includes("Enter age: ") && !outputStr.includes("22")) {
            setTimeout(() => {
                ws.send(JSON.stringify({ type: 'stdin', data: '22\n' }));
            }, 500);
        }
    } else if (data.type === 'stderr') {
        process.stderr.write(data.data);
    } else if (data.type === 'exit') {
        console.log(`\nProcess exited with code ${data.code}`);
        process.exit(0);
    }
});

ws.on('error', (err) => {
    console.error("WS Error", err);
    process.exit(1);
});
