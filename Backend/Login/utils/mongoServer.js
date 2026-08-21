const net = require('net');
const { spawn, exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const checkMongoRunning = (port = 27017, host = '127.0.0.1') => {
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

const startMongoDBIfNeeded = async () => {
    const isRunning = await checkMongoRunning();
    if (isRunning) {
        console.log('MongoDB server is already running.');
        return;
    }

    console.log('MongoDB server is not running on port 27017. Attempting to start...');

    // Try starting Windows Service first
    return new Promise((resolve) => {
        exec('sc query MongoDB', (error, stdout) => {
            if (!error && stdout.includes('STOPPED')) {
                console.log('Found MongoDB Windows service, attempting to start...');
                exec('sc start MongoDB', (err) => {
                    if (err) {
                        console.error('Failed to start MongoDB service (requires admin rights). Attempting fallback...');
                        trySpawnMongod(resolve);
                    } else {
                        console.log('MongoDB service started successfully.');
                        setTimeout(() => resolve(), 2000); // Give it a moment to boot
                    }
                });
            } else {
                trySpawnMongod(resolve);
            }
        });
    });
};

const trySpawnMongod = (resolve) => {
    // Try to find mongod in common paths
    const commonPaths = [
        'C:\\Program Files\\MongoDB\\Server\\8.3\\bin\\mongod.exe',
        'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe',
        'C:\\Program Files\\MongoDB\\Server\\7.0\\bin\\mongod.exe',
        'C:\\Program Files\\MongoDB\\Server\\6.0\\bin\\mongod.exe',
        'C:\\Program Files\\MongoDB\\Server\\5.0\\bin\\mongod.exe'
    ];
    
    let mongodPath = null;
    for (const p of commonPaths) {
        if (fs.existsSync(p)) {
            mongodPath = p;
            break;
        }
    }

    if (!mongodPath) {
        console.warn('WARN: mongod.exe not found in common paths. MQL execution might fail if MongoDB is not started manually.');
        return resolve();
    }

    console.log(`Spawning ${mongodPath} locally...`);
    // Note: this assumes C:\data\db exists. If it doesn't, mongod will fail to start.
    const child = spawn(mongodPath, [], { detached: true, stdio: 'ignore', windowsHide: true });
    child.unref();
    
    setTimeout(() => {
        console.log('MongoDB spawn attempt completed. Checking if it started...');
        checkMongoRunning().then(running => {
            if (running) {
                console.log('MongoDB successfully started via mongod.exe');
            } else {
                console.warn('WARN: Failed to start mongod.exe. You may need to create C:\\data\\db or start it manually.');
            }
            resolve();
        });
    }, 3000);
};

module.exports = {
    checkMongoRunning,
    startMongoDBIfNeeded
};
