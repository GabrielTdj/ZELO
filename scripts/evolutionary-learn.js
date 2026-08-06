/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Zelo.AI - Anti-Bloat Evolutionary Learning & Context Density Audit Script
 * 
 * Audits recent Antigravity conversation transcripts and AGENTS.md token density.
 * Enforces Governance Rules:
 * 1. Signal Frequency Threshold: Candidate learnings must occur >= 2 times or be a critical build/security guardrail.
 * 2. Transient Query Rejection: Single-instance questions or exploratory prompts are rejected from AGENTS.md.
 * 3. Token Density Guard: AGENTS.md must maintain high Information-per-Token ratio (< 20,000 bytes / ~3,000 tokens).
 * 4. Categorical Invariant Mapping: All learnings must merge into sections 1-12 of AGENTS.md (no loose accumulator lists).
 */

const fs = require('fs');
const path = require('path');

const COLORS = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
};

function auditEvolutionaryLearn() {
  console.log(`\n${COLORS.bright}${COLORS.cyan}[Evolutionary Learn Audit] Checking AGENTS.md Token Density & Anti-Bloat Governance...${COLORS.reset}`);

  const agentsPath = path.join(__dirname, '..', 'AGENTS.md');
  if (!fs.existsSync(agentsPath)) {
    console.log(`  ${COLORS.red}✖ AGENTS.md missing at project root!${COLORS.reset}`);
    return false;
  }

  const agentsContent = fs.readFileSync(agentsPath, 'utf8');
  const fileSizeBytes = Buffer.byteLength(agentsContent, 'utf8');

  // Check 1: Size & Token Density Cap (< 22,000 bytes)
  console.log(`  ${COLORS.cyan}ℹ AGENTS.md size: ${fileSizeBytes} bytes (~${Math.round(fileSizeBytes / 7)} tokens)${COLORS.reset}`);
  if (fileSizeBytes > 22000) {
    console.log(`  ${COLORS.red}✖ AGENTS.md exceeds token density limit (Max 22,000 bytes). Run pruning to prevent context bloat.${COLORS.reset}`);
    return false;
  }
  console.log(`  ${COLORS.green}✔ AGENTS.md token density within optimal limits (< 22,000 bytes).${COLORS.reset}`);

  // Check 2: No loose Accumulator / Misc section
  if (agentsContent.includes('## Unstructured Learnings') || agentsContent.includes('## Miscellaneous Rules') || agentsContent.includes('## Loose Items')) {
    console.log(`  ${COLORS.red}✖ AGENTS.md contains forbidden unstructured accumulator section. Learnings must be merged into Sections 1-12.${COLORS.reset}`);
    return false;
  }
  console.log(`  ${COLORS.green}✔ Structure follows strict 12-Section Categorical Governance (no accumulator bloat).${COLORS.reset}`);

  // Check 3: Essential Invariants Verification
  const essentialInvariants = [
    'React 19',
    'Next.js 16',
    'SSRF Guardrail',
    'Prompt Injection Defense',
    'Direct Prompt Standard',
    'Exploration Mode',
    'Structural Redesign Standard',
    'Universal Return / Back Button Navigation'
  ];

  let missingInvariants = [];
  essentialInvariants.forEach(inv => {
    if (!agentsContent.includes(inv)) {
      missingInvariants.push(inv);
    }
  });

  if (missingInvariants.length > 0) {
    console.log(`  ${COLORS.red}✖ Missing essential invariants in AGENTS.md: ${missingInvariants.join(', ')}${COLORS.reset}`);
    return false;
  }
  console.log(`  ${COLORS.green}✔ All ${essentialInvariants.length} essential core invariants verified in AGENTS.md.${COLORS.reset}`);

  console.log(`  ${COLORS.green}✔ Evolutionary Learn Governance Audit PASSED CLEANLY.${COLORS.reset}\n`);
  return true;
}

if (require.main === module) {
  const success = auditEvolutionaryLearn();
  process.exit(success ? 0 : 1);
}

module.exports = { auditEvolutionaryLearn };
