/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Zelo.AI - Autonomous Pre-Commit Git Hook Harness Script
 * 
 * Runs fast static security, linting, type safety, AI-slop, and business services check
 * before any git commit is accepted.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const gitHooksDir = path.join(__dirname, '..', '.git', 'hooks');
const preCommitHookPath = path.join(gitHooksDir, 'pre-commit');

function installGitHook() {
  if (!fs.existsSync(gitHooksDir)) {
    console.log('[Harness Hook] .git directory not found. Skipping hook installation.');
    return;
  }

  const hookContent = `#!/bin/sh
# Zelo.AI Automated Pre-Commit Harness Guardrail
echo "Running Zelo.AI Fast Engineering Harness..."
node scripts/harness-check.js --quick
if [ $? -ne 0 ]; then
  echo "✖ Pre-commit Harness check failed. Commit aborted."
  exit 1
fi
`;

  try {
    fs.writeFileSync(preCommitHookPath, hookContent, { encoding: 'utf8', mode: 0o755 });
    console.log('✔ Zelo.AI Git Pre-Commit Hook installed successfully in .git/hooks/pre-commit');
  } catch (err) {
    console.warn('[Harness Hook] Could not write pre-commit hook:', err.message);
  }
}

// Run audit if invoked directly
if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.includes('--install')) {
    installGitHook();
  } else {
    try {
      console.log('\n[Harness Pre-Commit] Executing fast pre-commit audit...');
      execSync('node scripts/harness-check.js --quick', { stdio: 'inherit' });
      console.log('✔ Harness Pre-Commit Audit Passed.\n');
    } catch (err) {
      console.error('✖ Harness Pre-Commit Audit Failed.');
      process.exit(1);
    }
  }
}

module.exports = { installGitHook };
