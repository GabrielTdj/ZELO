/* eslint-disable @typescript-eslint/no-require-imports */
const { execSync } = require('child_process');

try {
  const output = execSync('node --max-old-space-size=4096 ./node_modules/typescript/bin/tsc --noEmit', {
    encoding: 'utf8',
    stdio: 'pipe'
  });
  console.log('✅ TypeScript compiled with 0 errors!\n', output);
} catch (err) {
  console.log('❌ TypeScript compilation errors:\n');
  console.log(err.stdout || err.stderr || err.message);
}
