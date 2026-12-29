import test from "node:test";
import assert from "node:assert/strict";
import { executionDetails, reviewHandoff } from "../src/lib/chain-review.ts";
import { arrangeFurniture, assignPlaces, freeFloor, walkingRoute } from "../src/lib/house-layout.ts";
import { ROLE_TEMPLATES, SIGNATURE_HOUSE_FURNITURE, createAgentFromTemplate } from "../src/lib/house-presets.ts";
import { drawPixelAnimalCharacter } from "../src/lib/pixel-animals.ts";

test("Critérios de passagem respeitam acentos, números, mínimo e limite de contexto", () => {
  const rules = { minChars: 8, requiredTerms: ["REVISÃO", "4,16"] };
  assert.deepEqual(reviewHandoff("Revisao em 4,16 horas", rules).issues, []);
  assert.equal(reviewHandoff("Revisão em 14,16 horas", rules).issues.length, 1);
  assert.deepEqual(reviewHandoff("Revisão em 4,16h", rules).issues, []);
  assert.equal(reviewHandoff("curto", rules).issues.length, 2);
  assert.equal(reviewHandoff("   ", { minChars: 1, requiredTerms: [] }).issues.length, 1);
  assert.equal(reviewHandoff("revisão 4,16 ".padEnd(12000, "a"), rules).issues.length, 0);
  assert.equal(reviewHandoff("revisão 4,16 ".padEnd(12001, "a"), rules).issues.length, 1);
});

test("Estimativa usa o modelo efetivo, diferencia entrada e saída e evita falsos zeros", () => {
  const run = { provider: "openai", model: "teste", inputTokens: 1000, outputTokens: 200 };
  const rates = [{ id: "openai/teste", pricing: { prompt: "0.000002", completion: "0.00001" } }];
  assert.equal(executionDetails(run, rates).estimatedUsd, 0.004);
  assert.equal(executionDetails({ ...run, model: "outro" }, rates).estimatedUsd, null);
  assert.equal(executionDetails({ ...run, outputTokens: undefined }, rates).estimatedUsd, null);
  assert.equal(executionDetails({ ...run, provider: "openai-compatible" }, rates).estimatedUsd, null);
  assert.equal(executionDetails({ ...run, provider: "backend-llama" }, []).estimatedUsd, 0);
  assert.equal(executionDetails({ ...run, provider: "simulation" }, []).estimatedUsd, 0);
  assert.equal(executionDetails({ ...run, provider: "openrouter", model: "openai/teste" }, rates).estimatedUsd, 0.004);
});

const agents = ROLE_TEMPLATES.slice(0, 8).map((template, i) => createAgentFromTemplate(template, i));

test("Casas com 1 a 8 agentes têm posições e placas distintas, inclusive com preferências repetidas", () => {
  assert.equal(agents.length, 8);
  for (let i = 1; i <= 8; i++) {
    const items = arrangeFurniture(SIGNATURE_HOUSE_FURNITURE, i);
    for (const status of ["idle", "working", "reading_cabinet", "needs_input"]) {
      const team = agents.slice(0, i).map((a) => ({ ...a, status, preferredBedId: "furn-bed-1", preferredDeskId: "furn-desk-1" }));
      const targets = [...assignPlaces(team, items).values()];
      assert.equal(targets.length, i);
      for (const [index, point] of targets.entries()) {
        assert.ok(point.y + 36 < 560 && point.x > 40 && point.x < 920);
        for (const other of targets.slice(index + 1)) {
          assert.ok(Math.abs(point.x - other.x) >= (status === "idle" ? 64 : 76) || Math.abs(point.y - other.y) >= 80);
        }
      }
    }
  }
});

test("Movimento rejeita destino ocupado e contorna móveis", () => {
  const items = arrangeFurniture(SIGNATURE_HOUSE_FURNITURE, 8);
  const end = { x: 520, y: 470 };
  assert.ok(freeFloor(end, items, []));
  assert.ok(!freeFloor(end, items, [end]));
  assert.ok(!freeFloor({ x: 750, y: 430 }, items, []));
  assert.ok(!freeFloor({ x: 20, y: 40 }, items, []));
  const path = walkingRoute({ x: 888, y: 510 }, end, items);
  assert.deepEqual(path.at(-1), end);
  assert.ok(path.length > 1);
});

test("Os oito animais desenham as cinco poses com e sem movimento e restauram o canvas", () => {
  assert.equal(new Set(agents.map((a) => a.animalId)).size, 8);
  for (const { animalId } of agents) {
    for (const pose of ["sleeping", "working", "reading_cabinet", "waiting", "walking"]) {
      for (const motionPaused of [true, false]) {
        let stack = 0, pixels = 0;
        const ctx = {
          save() { stack++; }, restore() { stack--; },
          fillRect(...args) { assert.ok(args.every(Number.isFinite)); pixels++; },
          strokeRect() {}, fillText() {}, translate() {}, scale() {},
        };
        drawPixelAnimalCharacter(ctx, { x: 200, y: 200, tick: 50, stepPhase: 1, animalId, pose,
          facingLeft: true, motionPaused, isSelected: true });
        assert.ok(pixels > 10, animalId + " " + pose);
        assert.equal(stack, 0);
      }
    }
  }
});
