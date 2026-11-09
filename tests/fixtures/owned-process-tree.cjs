'use strict';

// Synthetic local process lifecycle fixture; no provider or application data.
const { spawn } = require('node:child_process');
const net = require('node:net');
const depth = Number(process.argv[2] || 0);
if (depth > 0) {
  spawn(process.execPath, [__filename, String(depth - 1)], { stdio: 'inherit', windowsHide: true });
  setInterval(() => {}, 1000);
} else {
  const server = net.createServer();
  server.listen(0, '127.0.0.1', () => {
    console.log(`OWNED_FIXTURE_READY ${JSON.stringify({ pid: process.pid, port: server.address().port })}`);
  });
}
