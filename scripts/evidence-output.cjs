'use strict';

/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');

const root = path.resolve(__dirname, '..');

// Redaction and presentation limits are separate: a short preview must never
// destroy the only copy of an earlier failure. All inputs are local test output.
function redactOutput(value) {
  return String(value || '')
    .replace(/\bBearer\s+[^\s"',;}]+/gi, 'Bearer [REDACTED]')
    .replace(/((?:set-cookie|cookie)\s*:\s*)[^\r\n]+/gi, '$1[REDACTED]')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[REDACTED_EMAIL]')
    .replace(/(["']?(?:phone|telefone|whatsapp|payload)["']?\s*[=:]\s*)(?:"[^"\r\n]*"|'[^'\r\n]*'|[^\r\n]+)/gi, '$1[REDACTED]')
    .replace(/(["']?(?:password|secret|token|api[_-]?key|private[_-]?key|access[_-]?token|refresh[_-]?token|client[_-]?secret)["']?\s*[=:]\s*)(?:"[^"\r\n]*"|'[^'\r\n]*'|[^\s,;}]+)/gi, '$1[REDACTED]')
    .replace(/(https?:\/\/)[^\s/@]+:[^\s/@]+@/gi, '$1[REDACTED]@')
    .replace(/([?&](?:code|sig|signature|key|token|access_token|refresh_token|client_secret)=)[^\s&#"']+/gi, '$1[REDACTED]');
}

function createEvidenceRun(namespace) {
  if (!['harness-commands', 'e2e', 'build', 'harness-self-test'].includes(namespace)) {
    throw new Error('Unsupported evidence namespace');
  }
  const parent = path.join(root, 'artifacts', namespace);
  // Never follow a redirected artifact directory outside the checkout.
  for (const directory of [path.join(root, 'artifacts'), parent]) {
    if (fs.existsSync(directory) && fs.lstatSync(directory).isSymbolicLink()) {
      throw new Error('Evidence directory must not be a symlink');
    }
    fs.mkdirSync(directory, { recursive: true });
  }
  const directory = path.join(parent, `${Date.now()}-${process.pid}-${randomUUID().slice(0, 8)}`);
  fs.mkdirSync(directory);
  return { directory };
}

function writeOutputArtifact(directory, name, value) {
  const relative = path.relative(path.join(root, 'artifacts'), path.resolve(directory));
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)
      || !/^[a-z0-9][a-z0-9._-]*$/i.test(name)) {
    throw new Error('Evidence output must remain inside the repository artifacts directory');
  }
  let ancestor = path.resolve(directory);
  while (path.relative(root, ancestor) !== '') {
    if (fs.lstatSync(ancestor).isSymbolicLink()) throw new Error('Evidence directory must not be a symlink');
    ancestor = path.dirname(ancestor);
  }
  const output = redactOutput(value);
  const file = path.join(directory, name);
  fs.writeFileSync(file, output, { encoding: 'utf8', flag: 'wx' });
  return {
    path: path.relative(root, file).split(path.sep).join('/'),
    bytes: Buffer.byteLength(output),
    sha256: createHash('sha256').update(output).digest('hex'),
  };
}

module.exports = { redactOutput, createEvidenceRun, writeOutputArtifact };
