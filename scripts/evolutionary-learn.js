/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Governance audit for Zelo.AI.
 *
 * This script is intentionally read-only. It detects measurable governance
 * hazards and emits findings; it never edits AGENTS.md, skills or status.
 */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

const GOVERNANCE_FILES = [
  'AGENTS.md',
  '.agents/skills/zelo-domain/SKILL.md',
  '.agents/skills/security-sanitization/SKILL.md',
  '.agents/skills/e2e-testing-harness/SKILL.md',
  '.agents/skills/code-review-harness/SKILL.md',
  'docs/MASTER_PROMPTS_SUITE.md',
  'PROJECT_STATUS.md',
];

const UNSAFE_DIRECTIVES = [
  { id: 'mock-fail-open', pattern: /mock fallback strings|placeholder\/mock obrigat[oó]rio|mocks? (?:are|s[aã]o) allowed in production/i },
  { id: 'automatic-governance-write', pattern: /(?:auto(?:nomous|nomo|m[aá]tic)[a-zà-ÿ-]*).{0,40}(?:edit|alter|update|fundir|podar).{0,40}(?:AGENTS\.md|skills?)/i },
  { id: 'automatic-high-risk-replay', pattern: /(?:re-?execut|reprocess|replay).{0,60}(?:pagamento|payment|mensagem|message|booking|reserva).{0,60}(?:auto(?:nomous|nomo|m[aá]tic))/i },
  { id: 'harness-readiness-claim', pattern: /ALL HARNESS CHECKS PASSED PERFECTLY|Project is ready/i },
  { id: 'mandatory-auto-memory', pattern: /every human response.{0,40}(?:faq|memory)|toda resposta humana.{0,40}(?:faq|mem[oó]ria)/i },
];

const ABSOLUTE_CLAIM = /(?:\b100%\b|\bzero\b|#1|\b10x\b|\b4x\b|>\s*9[05]%|<\s*R\$\s*5)/i;
const QUALIFIED_CLAIM = /(?:n[aã]o comprov|n[aã]o medid|hist[oó]ric|proibid|remov|qualific|claim|meta|risco|exemplo|sem claim|nunca|não usar)/i;

function normalizeRule(line) {
  return line
    .toLowerCase()
    .replace(/`[^`]+`/g, '<code>')
    .replace(/\[[^\]]+\]\([^\)]+\)/g, '<link>')
    .replace(/[^a-z0-9à-ÿ<> ]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function auditContent(name, content) {
  const findings = [];
  const lines = content.split(/\r?\n/);
  const seen = new Map();

  lines.forEach((line, index) => {
    const lineNumber = index + 1;
    const normalized = normalizeRule(line);
    const isRule = /^\s*(?:-|\d+\.)\s+/.test(line);

    if (isRule && normalized.length >= 60) {
      if (seen.has(normalized)) {
        findings.push({ id: 'duplicate-rule', file: name, line: lineNumber, detail: `duplicates line ${seen.get(normalized)}` });
      } else {
        seen.set(normalized, lineNumber);
      }
    }

    for (const directive of UNSAFE_DIRECTIVES) {
      if (directive.pattern.test(line) && !QUALIFIED_CLAIM.test(line)) {
        findings.push({ id: directive.id, file: name, line: lineNumber, detail: line.trim() });
      }
    }

    if (ABSOLUTE_CLAIM.test(line) && !QUALIFIED_CLAIM.test(line) && !/^\s*\|?\s*(?:Nível|---)/.test(line)) {
      findings.push({ id: 'unqualified-absolute-claim', file: name, line: lineNumber, detail: line.trim() });
    }
  });

  return findings;
}

function auditGovernanceDocuments(documents) {
  const findings = [];
  for (const [name, content] of Object.entries(documents)) {
    findings.push(...auditContent(name, content));
  }

  const agents = documents['AGENTS.md'] || '';
  const requiredControls = [
    ['fail-closed', /fail-closed|falhar de forma expl[ií]cita/i],
    ['tenant-authorization', /autoriza[cç][aã]o por objeto|tenant A/i],
    ['external-approval', /efeito externo.{0,80}aprova[cç][aã]o|aprova[cç][aã]o.{0,80}efeito externo/i],
    ['evidence-level', /n[ií]vel de evid[eê]ncia|est[aá]tico.{0,40}unidade/i],
    ['memory-quarantine', /quarentena.{0,100}(?:mem[oó]ria|faq_base|conte[uú]do)/i],
  ];

  for (const [id, pattern] of requiredControls) {
    if (!pattern.test(agents)) {
      findings.push({ id: `missing-${id}`, file: 'AGENTS.md', line: 1, detail: 'required transversal control not found' });
    }
  }

  return findings;
}

function loadGovernanceDocuments() {
  return Object.fromEntries(GOVERNANCE_FILES.map((relativePath) => {
    const absolutePath = path.join(ROOT, relativePath);
    return [relativePath, fs.existsSync(absolutePath) ? fs.readFileSync(absolutePath, 'utf8') : ''];
  }));
}

function auditEvolutionaryLearn() {
  const documents = loadGovernanceDocuments();
  const findings = auditGovernanceDocuments(documents);
  const bytes = Buffer.byteLength(documents['AGENTS.md'] || '', 'utf8');

  console.log('\n[Governance audit] evidence level: static');
  console.log(`  AGENTS.md: ${bytes} bytes`);
  console.log(`  Files inspected: ${GOVERNANCE_FILES.length}`);

  if (findings.length > 0) {
    for (const finding of findings) {
      console.error(`  FAIL ${finding.id} ${finding.file}:${finding.line} — ${finding.detail}`);
    }
    console.error(`  Result: FAILED (${findings.length} finding(s)). No files were modified.`);
    return false;
  }

  console.log('  Result: PASSED static governance properties.');
  console.log('  Limitation: this does not prove runtime, integration, staging or production behavior.');
  return true;
}

function runSelfTest() {
  const unsafe = {
    'AGENTS.md': [
      '- Runtime must fail closed and require approval before any external effect.',
      '- Runtime must fail closed and require approval before any external effect.',
      '- Mocks are allowed in production.',
      '- Automatically edit AGENTS.md after each conversation.',
      '- Keep memory in quarantine before activating FAQ content.',
      '- Authorization by object prevents tenant A from accessing tenant B.',
      '- Record the evidence level: static, unit and integration.',
    ].join('\n'),
  };
  const ids = auditGovernanceDocuments(unsafe).map((finding) => finding.id);
  assert(ids.includes('duplicate-rule'));
  assert(ids.includes('mock-fail-open'));
  assert(ids.includes('automatic-governance-write'));

  const safe = {
    'AGENTS.md': [
      '- Runtime real deve falhar de forma explícita.',
      '- Autorização por objeto impede tenant A de acessar tenant B.',
      '- Efeito externo exige aprovação explícita.',
      '- Registre o nível de evidência: estático, unidade e integração.',
      '- Conteúdo de FAQ permanece em quarentena antes da memória ativa.',
    ].join('\n'),
  };
  assert.deepEqual(auditGovernanceDocuments(safe), []);
  console.log('[Governance audit self-test] negative and safe fixtures passed.');
}

if (require.main === module) {
  if (process.argv.includes('--self-test')) {
    runSelfTest();
  } else {
    process.exit(auditEvolutionaryLearn() ? 0 : 1);
  }
}

module.exports = { auditContent, auditGovernanceDocuments, auditEvolutionaryLearn };
