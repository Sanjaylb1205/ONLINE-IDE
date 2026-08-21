const WebSocket = require('ws');
const executionManager = require('./ExecutionManager');
const crypto = require('crypto');

function setupWebSocketServer(server) {
    const wss = new WebSocket.Server({ server, path: '/execute' });

    wss.on('connection', (ws) => {
        let currentExecutionId = null;

        ws.on('message', async (message) => {
            let data;
            try {
                data = JSON.parse(message);
            } catch (e) {
                return;
            }

            if (data.type === 'start') {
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
                    ws.send(JSON.stringify({ type: 'exit', code: 1 }));
                }
            } else if (data.type === 'stdin') {
                if (currentExecutionId) {
                    executionManager.writeStdin(currentExecutionId, data.data);
                }
            } else if (data.type === 'stop') {
                if (currentExecutionId) {
                    executionManager.killProcess(currentExecutionId);
                    ws.send(JSON.stringify({ type: 'stderr', data: '\n[Process terminated]\n' }));
                    ws.send(JSON.stringify({ type: 'exit', code: null }));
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
