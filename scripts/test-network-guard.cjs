'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */

if (process.env.ZELO_TEST_NETWORK_GUARD !== '1') {
  throw new Error('The test network guard may only be preloaded by the isolated test bootstrap.');
}

const childProcess = require('node:child_process');
const dgram = require('node:dgram');
const dns = require('node:dns');
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
const tls = require('node:tls');
const workerThreads = require('node:worker_threads');
const {
  createIsolatedBuildEnvironment,
  createIsolatedTestEnvironment,
  ISOLATED_BUILD_MARKER,
  NETWORK_GUARD_PATH,
} = require('./test-environment.cjs');

const allowedLoopbackPorts = new Set();

function addConfiguredAllowlist(value) {
  for (const entry of String(value || '').split(',')) {
    const match = entry.trim().match(/^(?:127\.0\.0\.1|localhost):(\d{1,5})$/i);
    if (!match) continue;
    const port = Number(match[1]);
    if (port > 0 && port <= 65535) allowedLoopbackPorts.add(port);
  }
}

addConfiguredAllowlist(process.env.ZELO_TEST_NETWORK_ALLOWLIST);

function normalizeHost(host) {
  const normalized = String(host || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
  return normalized === 'localhost' || normalized === '::1' || normalized === '::ffff:127.0.0.1'
    ? '127.0.0.1'
    : normalized;
}

function blockError(kind, host, port) {
  const error = new Error(`ZELO_TEST_NETWORK_BLOCKED: ${kind} ${normalizeHost(host) || '<unknown>'}:${port || '<unknown>'}`);
  error.code = 'ZELO_TEST_NETWORK_BLOCKED';
  return error;
}

function assertAllowed(kind, host, port) {
  const normalizedHost = normalizeHost(host);
  const normalizedPort = Number(port);
  if (normalizedHost === '127.0.0.1' && allowedLoopbackPorts.has(normalizedPort)) return;
  throw blockError(kind, normalizedHost, normalizedPort);
}

function allowLoopbackPort(port) {
  const normalizedPort = Number(port);
  if (!Number.isInteger(normalizedPort) || normalizedPort <= 0 || normalizedPort > 65535) {
    throw new Error('Test loopback permission requires one explicit valid port.');
  }
  allowedLoopbackPorts.add(normalizedPort);
  process.env.ZELO_TEST_NETWORK_ALLOWLIST = [...allowedLoopbackPorts]
    .sort((a, b) => a - b)
    .map((allowedPort) => `127.0.0.1:${allowedPort}`)
    .join(',');
}

function urlFromRequestArgs(defaultProtocol, input, options) {
  if (input instanceof URL) return input;
  if (typeof input === 'string') return new URL(input);
  const requestOptions = input && typeof input === 'object' ? input : options || {};
  const protocol = requestOptions.protocol || defaultProtocol;
  const hostname = requestOptions.hostname || requestOptions.host || 'localhost';
  const port = requestOptions.port || (protocol === 'https:' ? 443 : 80);
  return new URL(`${protocol}//${hostname}:${port}`);
}

function guardRequestModule(module, protocol) {
  const originalRequest = module.request.bind(module);
  module.request = function guardedRequest(input, options, callback) {
    const target = urlFromRequestArgs(protocol, input, options);
    assertAllowed(protocol, target.hostname, target.port || (target.protocol === 'https:' ? 443 : 80));
    return originalRequest(input, options, callback);
  };
  module.get = function guardedGet(input, options, callback) {
    const request = module.request(input, options, callback);
    request.end();
    return request;
  };
}

guardRequestModule(http, 'http:');
guardRequestModule(https, 'https:');

const originalNetConnect = net.connect.bind(net);
function guardedNetConnect(...args) {
  const options = typeof args[0] === 'object' ? args[0] : { port: args[0], host: typeof args[1] === 'string' ? args[1] : undefined };
  if (options.path) return originalNetConnect(...args); // Local named-pipe/Unix-socket IPC.
  assertAllowed('tcp', options.host || 'localhost', options.port);
  return originalNetConnect(...args);
}
net.connect = guardedNetConnect;
net.createConnection = guardedNetConnect;

const originalTlsConnect = tls.connect.bind(tls);
tls.connect = function guardedTlsConnect(...args) {
  const options = typeof args[0] === 'object' ? args[0] : { port: args[0], host: typeof args[1] === 'string' ? args[1] : undefined };
  assertAllowed('tls', options.host || options.servername || 'localhost', options.port || 443);
  return originalTlsConnect(...args);
};

const originalFetch = globalThis.fetch;
if (typeof originalFetch === 'function') {
  globalThis.fetch = async function guardedFetch(input, init) {
    const target = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
    assertAllowed('fetch', target.hostname, target.port || (target.protocol === 'https:' ? 443 : 80));
    return originalFetch(input, init);
  };
}

const originalDgramConnect = dgram.Socket.prototype.connect;
dgram.Socket.prototype.connect = function guardedDgramConnect(port, address, callback) {
  assertAllowed('udp', address || 'localhost', port);
  return originalDgramConnect.call(this, port, address, callback);
};
const originalDgramSend = dgram.Socket.prototype.send;
dgram.Socket.prototype.send = function guardedDgramSend(...args) {
  const portIndex = Number.isInteger(args[1]) && Number.isInteger(args[2]) && Number.isInteger(args[3]) ? 3 : 1;
  const port = Number.isInteger(args[portIndex]) ? args[portIndex] : undefined;
  const address = typeof args[portIndex + 1] === 'string' ? args[portIndex + 1] : 'localhost';
  assertAllowed('udp', address, port);
  return originalDgramSend.apply(this, args);
};

const dnsMethods = ['lookup', 'resolve', 'resolve4', 'resolve6', 'resolveAny', 'resolveCaa', 'resolveCname', 'resolveMx', 'resolveNaptr', 'resolveNs', 'resolvePtr', 'resolveSoa', 'resolveSrv', 'resolveTxt', 'reverse'];
for (const method of dnsMethods) {
  if (typeof dns[method] !== 'function') continue;
  const original = dns[method].bind(dns);
  dns[method] = function guardedDns(hostname, ...args) {
    const normalizedHost = normalizeHost(hostname);
    if (normalizedHost !== '127.0.0.1') throw blockError(`dns.${method}`, normalizedHost);
    return original(hostname, ...args);
  };
}
if (dns.promises) {
  for (const method of dnsMethods.filter((name) => name !== 'lookup')) {
    if (typeof dns.promises[method] !== 'function') continue;
    const original = dns.promises[method].bind(dns.promises);
    dns.promises[method] = async function guardedDnsPromise(hostname, ...args) {
      const normalizedHost = normalizeHost(hostname);
      if (normalizedHost !== '127.0.0.1') throw blockError(`dns.promises.${method}`, normalizedHost);
      return original(hostname, ...args);
    };
  }
}

function isolatedChildEnvironment(options) {
  const source = options?.env || process.env;
  if (source[ISOLATED_BUILD_MARKER] === '1') {
    return createIsolatedBuildEnvironment({
      source,
      includeNextInternalMarkers: true,
    });
  }
  return createIsolatedTestEnvironment({
    source,
    allowLoopbackPorts: [...allowedLoopbackPorts],
    includeNextInternalMarkers: true,
  });
}

function wrapChildMethod(name) {
  const original = childProcess[name].bind(childProcess);
  childProcess[name] = function guardedChildProcess(...args) {
    const usesArgsArray = Array.isArray(args[1]);
    const optionsIndex = usesArgsArray ? 2 : 1;
    const hasOptions = args[optionsIndex] && typeof args[optionsIndex] === 'object';
    const currentOptions = hasOptions ? args[optionsIndex] : {};
    const guardedOptions = { ...currentOptions, env: isolatedChildEnvironment(currentOptions) };
    if (hasOptions || args[optionsIndex] === undefined) args[optionsIndex] = guardedOptions;
    else args.splice(optionsIndex, 0, guardedOptions);
    return original(...args);
  };
}

for (const name of ['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync', 'fork']) wrapChildMethod(name);

const OriginalWorker = workerThreads.Worker;
workerThreads.Worker = class GuardedWorker extends OriginalWorker {
  constructor(filename, options = {}) {
    const inheritedExecArgv = Array.isArray(options.execArgv) ? options.execArgv : process.execArgv;
    const guardArg = `--require=${NETWORK_GUARD_PATH.replace(/\\/g, '/')}`;
    const execArgv = inheritedExecArgv.some((arg) => String(arg).includes('test-network-guard.cjs'))
      ? inheritedExecArgv
      : [...inheritedExecArgv, guardArg];
    super(filename, {
      ...options,
      env: isolatedChildEnvironment(options),
      execArgv,
    });
  }
};

module.exports = {
  allowLoopbackPort,
  assertAllowed,
};
