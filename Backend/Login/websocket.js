const WebSocket = require('ws');
const executionManager = require('./ExecutionManager');
const crypto = require('crypto');
const url = require('url');

function setupWebSocketServer(server) {
    const wss = new WebSocket.Server({ noServer: true });

    server.on('upgrade', (request, socket, head) => {
        try {
            const pathname = url.parse(request.url).pathname || '';
            if (pathname === '/execute' || pathname === '/api/execute' || pathname.startsWith('/execute/') || pathname.startsWith('/api/execute/')) {
                wss.handleUpgrade(request, socket, head, (ws) => {
                    wss.emit('connection', ws, request);
                });
            }
        } catch (err) {
            console.error('WebSocket upgrade error:', err);
            socket.destroy();
        }
    });

    wss.on('connection', (ws) => {
        let currentExecutionId = null;

        ws.on('message', async (message) => {
            let data;
            try {
                data = JSON.parse(message);
            } catch (e) {
                return;
            }

            if (data.type === 'start' || data.type === 'execute') {
                const { language, code, stdin } = data;
                
                currentExecutionId = crypto.randomUUID();
                ws.send(JSON.stringify({ type: 'started' }));

                try {
                    await executionManager.execute(currentExecutionId, language, code, stdin, ws);
                } catch (err) {
                    console.error("Execution Error:", err);
                    ws.send(JSON.stringify({ 
                        type: 'stderr', 
                        data: `\nExecution failed: ${err.message}\n` 
                    }));
                    ws.send(JSON.stringify({ type: 'exit', code: 1, status: 'Error' }));
                }
            } else if (data.type === 'stdin') {
                if (currentExecutionId) {
                    executionManager.writeStdin(currentExecutionId, data.data);
                }
            } else if (data.type === 'stop') {
                if (currentExecutionId) {
                    executionManager.killProcess(currentExecutionId);
                    ws.send(JSON.stringify({ type: 'stderr', data: '\n[Process terminated]\n' }));
                    ws.send(JSON.stringify({ type: 'exit', code: null, status: 'Terminated' }));
                    currentExecutionId = null;
                }
            }
        });
        
        ws.on('close', () => {
            if (currentExecutionId) {
                executionManager.killProcess(currentExecutionId);
            }
        });

        ws.on('error', (err) => {
            console.error('WebSocket error:', err.message);
        });
    });
}

module.exports = setupWebSocketServer;

