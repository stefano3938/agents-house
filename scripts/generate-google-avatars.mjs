/**
 * Script opcional para gerar retratos dos agentes usando o modelo de imagem do Google
 * (google/gemini-3.1-flash-image) via Vercel AI Gateway ou GOOGLE_GENERATIVE_AI_API_KEY.
 *
 * Requisitos:
 *  - Ter créditos ativos no Vercel AI Gateway (AI_GATEWAY_API_KEY ou VERCEL_OIDC_TOKEN)
 *    OU configurar GOOGLE_GENERATIVE_AI_API_KEY no .env.local.
 *
 * Execução: node scripts/generate-google-avatars.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { generateText } from "ai";

const SPECIES = [
  { id: "raposa", prompt: "Editorial illustrated red fox researcher wearing glasses and crisp white shirt with red tie pin, square portrait on pure white background, sharp ink lines, no text" },
  { id: "coruja", prompt: "Editorial illustrated owl writer wearing red studio blazer and white collar, square portrait on pure white background, sharp ink lines, no text" },
  { id: "guaxinim", prompt: "Editorial illustrated raccoon software engineer wearing charcoal sweater and red headset, square portrait on pure white background, sharp ink lines, no text" },
  { id: "urso", prompt: "Editorial illustrated brown bear operations analyst wearing white sweater with red lapel badge, square portrait on pure white background, sharp ink lines, no text" },
  { id: "lobo", prompt: "Editorial illustrated grey wolf ethics auditor wearing sharp dark blazer and red tie, square portrait on pure white background, sharp ink lines, no text" },
  { id: "gato", prompt: "Editorial illustrated ginger cat coordinator wearing white shirt and red neckerchief, square portrait on pure white background, sharp ink lines, no text" },
];

for (const item of SPECIES) {
  const res = await generateText({
    model: "google/gemini-3.1-flash-image",
    prompt: item.prompt,
  });
  if (res.files && res.files.length > 0) {
    const out = path.resolve("public/agents", `${item.id}.png`);
    fs.writeFileSync(out, Buffer.from(res.files[0].uint8Array));
    console.log("Generated:", out);
  }
}