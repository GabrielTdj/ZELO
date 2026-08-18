/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('--- Auditing Zelo.AI i18n & Copy Consistency Across 6 Locales ---');

const runnerCode = `
import { dictionaries, SupportedLocale } from '../src/lib/i18n';

const locales: SupportedLocale[] = ['pt-BR', 'en-US', 'es-ES', 'es-MX', 'es-CO', 'es-AR'];

function getAllKeys(obj: any, prefix = ''): string[] {
  let keys: string[] = [];
  for (const k in obj) {
    if (typeof obj[k] === 'object' && obj[k] !== null && !Array.isArray(obj[k])) {
      keys = keys.concat(getAllKeys(obj[k], prefix ? \`\${prefix}.\${k}\` : k));
    } else {
      keys.push(prefix ? \`\${prefix}.\${k}\` : k);
    }
  }
  return keys;
}

const keyMap: Record<string, string[]> = {};
locales.forEach(loc => {
  keyMap[loc] = getAllKeys(dictionaries[loc]);
});

const ptKeys = new Set(keyMap['pt-BR']);
console.log('Total keys in pt-BR:', ptKeys.size);

let missingCount = 0;
locales.forEach(loc => {
  if (loc === 'pt-BR') return;
  const currentKeys = new Set(keyMap[loc]);
  console.log(\`Total keys in \${loc}: \${currentKeys.size}\`);
  
  const missingInCurrent = [...ptKeys].filter(k => !currentKeys.has(k));
  const extraInCurrent = [...currentKeys].filter(k => !ptKeys.has(k));

  if (missingInCurrent.length > 0) {
    console.log(\`❌ Missing in \${loc} (\${missingInCurrent.length}):\`, missingInCurrent);
    missingCount += missingInCurrent.length;
  }
  if (extraInCurrent.length > 0) {
    console.log(\`⚠️ Extra in \${loc} (\${extraInCurrent.length}):\`, extraInCurrent);
  }
});

// Check for empty values
locales.forEach(loc => {
  const dict = dictionaries[loc];
  function checkEmpty(obj: any, path = '') {
    for (const k in obj) {
      const currentPath = path ? \`\${path}.\${k}\` : k;
      if (typeof obj[k] === 'string') {
        if (!obj[k].trim()) {
          console.log(\`❌ Empty string at \${loc} -> \${currentPath}\`);
        }
      } else if (typeof obj[k] === 'object' && obj[k] !== null) {
        checkEmpty(obj[k], currentPath);
      }
    }
  }
  checkEmpty(dict);
});

if (missingCount === 0) {
  console.log('✅ 100% KEY PARITY ACROSS ALL 6 LOCALES!');
} else {
  console.log(\`❌ Found \${missingCount} missing keys across locales.\`);
}
`;

fs.writeFileSync(path.join(__dirname, 'run-i18n-audit.ts'), runnerCode);

try {
  const res = execSync('npx tsx scripts/run-i18n-audit.ts', { encoding: 'utf8' });
  console.log(res);
} catch (err) {
  console.error(err.stdout || err.stderr || err.message);
} finally {
  if (fs.existsSync(path.join(__dirname, 'run-i18n-audit.ts'))) {
    fs.unlinkSync(path.join(__dirname, 'run-i18n-audit.ts'));
  }
}
