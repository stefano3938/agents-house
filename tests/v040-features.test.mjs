import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  MAX_DIRECT_DOC_CHARS,
  buildSmartDocumentExcerpt,
  searchDocumentChunks,
} from "../src/lib/cabinet-context.ts";

test("v0.4.0 — Indexação inteligente preserva 100% até 24.000 chars e localiza regras em documentos de 85.000 chars", () => {
  // 1. Verbatim up to 24.000 chars (zero loss)
  const doc24k = "A".repeat(23950) + " REGRA-LIMITE-EXATO-24K";
  const resExact = buildSmartDocumentExcerpt(doc24k, "qual a regra limite");
  assert.equal(resExact.indexed, false);
  assert.ok(resExact.text.includes("REGRA-LIMITE-EXATO-24K"));

  // 2. Large 85.000-char document with hidden critical rule near char 65.000
  const filler =
    "Procedimento operacional padrão de atendimento interno sem alterações extraordinárias no trimestre atual.\n\n";
  const partBefore = filler.repeat(600); // ~63.600 chars
  const hiddenRule =
    "\n\n## Cláusula Crítica de Auditoria Interna\nPara chamados classificados como CODIGO-OURO-7741, o SLA máximo obrigatório é de 45 minutos com escalonamento imediato para diretoria.\n\n";
  const partAfter = filler.repeat(200); // ~21.200 chars
  const bigDoc = `# Relatório Extenso de Operações (PDF Extraído)\n\n${partBefore}${hiddenRule}${partAfter}`;
  assert.ok(bigDoc.length > 80000, `Expected > 80k chars, got ${bigDoc.length}`);

  const resBig = buildSmartDocumentExcerpt(
    bigDoc,
    "Qual é o SLA obrigatório para chamados CODIGO-OURO-7741?",
    MAX_DIRECT_DOC_CHARS
  );
  assert.equal(resBig.indexed, true);
  assert.ok(resBig.text.length <= MAX_DIRECT_DOC_CHARS + 400);
  assert.ok(
    resBig.text.includes("CODIGO-OURO-7741"),
    "Smart chunk selector must surface critical rule embedded at char 65.000"
  );
  assert.ok(resBig.text.includes("45 minutos"));

  // 3. searchDocumentChunks finds exact chunk anywhere in the 85k doc
  const matches = searchDocumentChunks(bigDoc, "CODIGO-OURO-7741", 3);
  assert.ok(matches.length >= 1);
  assert.ok(matches[0].snippet.includes("CODIGO-OURO-7741"));
});

test("v0.4.0 — Skills do projeto versionadas localmente em .agents/skills/ (24 skills)", () => {
  const skillsDir = new URL("../.agents/skills/", import.meta.url);
  const entries = fs.readdirSync(skillsDir, { withFileTypes: true }).filter((d) => d.isDirectory());
  assert.ok(entries.length >= 24, `Expected >= 24 versioned skills, got ${entries.length}`);
  for (const required of ["design-system", "frontend-design", "animate", "ai-sdk", "custom-metrics", "vercel-storage", "auth"]) {
    const skillFile = new URL(`../.agents/skills/${required}/SKILL.md`, import.meta.url);
    assert.ok(fs.existsSync(skillFile), `Missing versioned skill: ${required}/SKILL.md`);
  }
});