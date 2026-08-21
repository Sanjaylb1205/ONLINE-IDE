const net = require('net');
const { spawn, exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const checkMysqlRunning = (port = 3306, host = '127.0.0.1') => {
    return new Promise((resolve) => {
        const socket = new net.Socket();
        socket.setTimeout(2000);
        socket.on('connect', () => {
            socket.destroy();
            resolve(true);
        });
        socket.on('timeout', () => {
            socket.destroy();
            resolve(false);
        });
        socket.on('error', () => {
            socket.destroy();
            resolve(false);
        });
        socket.connect(port, host);
    });
};

const startMysqlIfNeeded = async () => {
    const isRunning = await checkMysqlRunning();
    if (isRunning) {
        console.log('MySQL server is already running.');
        return;
    }

    console.log('MySQL server is not running on port 3306. Attempting to start...');

    // Try starting Windows Service first
    return new Promise((resolve) => {
        exec('sc query MySQL', (error, stdout) => {
            if (!error && stdout.includes('STOPPED')) {
                console.log('Found MySQL Windows service, attempting to start...');
                exec('sc start MySQL', (err) => {
                    if (err) {
                        console.error('Failed to start MySQL service. Attempting fallback...');
                        trySpawnMysqld(resolve);
                    } else {
                        console.log('MySQL service started successfully.');
                        setTimeout(() => resolve(), 2000);
                    }
                });
            } else {
                trySpawnMysqld(resolve);
            }
        });
    });
};

const trySpawnMysqld = (resolve) => {
    const commonPaths = [
        path.join(os.homedir(), 'scoop', 'apps', 'mysql', 'current', 'bin', 'mysqld.exe'),
        path.join(os.homedir(), 'scoop', 'shims', 'mysqld.exe'),
        'C:\\Program Files\\MySQL\\MySQL Server 8.3\\bin\\mysqld.exe',
        'C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysqld.exe'
    ];
    
    let mysqldPath = null;
    for (const p of commonPaths) {
        if (fs.existsSync(p)) {
            mysqldPath = p;
            break;
        }
    }

    if (!mysqldPath) {
        console.warn('WARN: mysqld.exe not found. MySQL execution might fail.');
        return resolve();
    }

    console.log(`Spawning ${mysqldPath} locally...`);
    const child = spawn(mysqldPath, ['--console'], { detached: true, stdio: 'ignore', windowsHide: true });
    child.unref();
    
    console.log('Waiting for MySQL to start...');
    let attempts = 0;
    const maxAttempts = 20; // 10 seconds total wait time (20 * 500ms)
    
    const checkInterval = setInterval(async () => {
        attempts++;
        const running = await checkMysqlRunning();
        
        if (running) {
            clearInterval(checkInterval);
            console.log('MySQL successfully started.');
            resolve();
        } else if (attempts >= maxAttempts) {
            clearInterval(checkInterval);
            console.warn('WARN: Failed to start mysqld.exe within the timeout period.');
            resolve();
        }
    }, 500);
};

module.exports = {
    checkMysqlRunning,
    startMysqlIfNeeded
};
