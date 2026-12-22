const WebSocket = require('ws');
const executionManager = require('./ExecutionManager');
const crypto = require('crypto');
const url = require('url');

function safeSend(ws, payload) {
    if (ws && ws.readyState === WebSocket.OPEN) {
        try {
            ws.send(JSON.stringify(payload));
        } catch (_) {}
    }
}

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
                safeSend(ws, { type: 'stderr', data: 'Invalid request payload.\r\n' });
                safeSend(ws, { type: 'exit', code: 1, status: 'Bad Request' });
                return;
            }

            if (data.type === 'start' || data.type === 'execute') {
                const { language, code, stdin } = data;

                // Prevent overlapping executions on the same socket
                if (currentExecutionId) {
                    executionManager.killProcess(currentExecutionId);
                    currentExecutionId = null;
                }

                if (typeof language !== 'string' || !language.trim() || typeof code !== 'string' || !code.trim()) {
                    safeSend(ws, { type: 'stderr', data: 'Error: Language and non-empty source code are required.\r\n' });
                    safeSend(ws, { type: 'exit', code: 1, status: 'Bad Request' });
                    return;
                }

                currentExecutionId = crypto.randomUUID();
                const execId = currentExecutionId;
                safeSend(ws, { type: 'started' });

                try {
                    await executionManager.execute(execId, language, code, stdin || '', ws);
                } catch (err) {
                    console.error(`[execute-ws] Execution Error [${language}]:`, err);
                    safeSend(ws, {
                        type: 'stderr',
                        data: `\r\nExecution failed: ${err.message}\r\n`
                    });
                    safeSend(ws, { type: 'exit', code: 1, status: 'Error' });
                } finally {
                    if (currentExecutionId === execId) {
                        currentExecutionId = null;
                    }
                }
            } else if (data.type === 'stdin') {
                if (currentExecutionId && typeof data.data === 'string') {
                    executionManager.writeStdin(currentExecutionId, data.data);
                }
            } else if (data.type === 'stop') {
                if (currentExecutionId) {
                    executionManager.killProcess(currentExecutionId);
                    safeSend(ws, { type: 'stderr', data: '\r\n[Process terminated]\r\n' });
                    safeSend(ws, { type: 'exit', code: null, status: 'Terminated' });
                    currentExecutionId = null;
                }
            }
        });

        ws.on('close', () => {
            if (currentExecutionId) {
                executionManager.killProcess(currentExecutionId);
                currentExecutionId = null;
            }
        });

        ws.on('error', (err) => {
            console.error('WebSocket error:', err.message);
        });
    });
}

module.exports = setupWebSocketServer;
