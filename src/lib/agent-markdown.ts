import type {
  AgentProfile,
  AgentRolePreset,
  AnimalAvatarId,
  FurnitureItem,
} from "@/types/house";
import { SIGNATURE_HOUSE_FURNITURE } from "./house-presets";

export const MAX_AGENT_INSTRUCTION_CHARS = 48000;

export interface ParsedMarkdownAgent {
  name: string;
  roleLabel: string;
  role: AgentRolePreset;
  animalId: AnimalAvatarId;
  description: string;
  systemPrompt: string;
  skills: string[];
  sourceLabel?: string;
}

const EMOJI_STRIP_RE = /[\p{Extended_Pictographic}\uFE0F\u200D]/gu;

function stripEmojis(text: string): string {
  return text.replace(EMOJI_STRIP_RE, "").replace(/\s{2,}/g, " ").trim();
}

function unquoteYaml(val: string): string {
  const trimmed = val.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'").trim();
  }
  return trimmed;
}

function titleFromFilename(filename?: string): string {
  if (!filename) return "Agente Importado";
  const base = filename
    .split(/[\\/]/)
    .pop()
    ?.replace(/\.(md|markdown|txt)$/i, "") ?? "Agente Importado";
  // Strip duplicated agency-agents division prefixes like "engineering-ai-engineer" -> "Ai Engineer"
  const cleaned = base
    .replace(
      /^(engineering|design|marketing|product|project-management|research|sales|security|testing|support|finance|healthcare|game-development|gis|academic|paid-media|spatial-computing|specialized)-/i,
      ""
    )
    .replace(/[-_]+/g, " ")
    .trim();
  if (!cleaned) return "Agente Importado";
  return cleaned
    .split(/\s+/)
    .map((w) => (w.length <= 2 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(" ");
}

function inferRoleAndAnimal(
  textHint: string,
  divisionHint?: string
): { role: AgentRolePreset; animalId: AnimalAvatarId } {
  const combined = `${divisionHint ?? ""} ${textHint}`.toLowerCase();

  if (/(engineer|dev|code|frontend|backend|fullstack|architect|api|devops|cloud|data|sql|mobile|game|spatial|gis)/.test(combined)) {
    return { role: "developer", animalId: "raposa" };
  }
  if (/(security|audit|test|qa|review|accessibility|performance|checker|compliance)/.test(combined)) {
    return { role: "reviewer", animalId: "lobo" };
  }
  if (/(design|brand|ui|ux|visual|creative|copy|whimsy|art|audio|story|narrative)/.test(combined)) {
    return { role: "creative", animalId: "corvo" };
  }
  if (/(write|content|social|marketing|seo|editorial|docs|newsletter|reddit|community)/.test(combined)) {
    return { role: "writer", animalId: "coruja" };
  }
  if (/(product|project|manager|scrum|jira|sprint|orchestrat|shepherd|lead|strategy|sales|deal)/.test(combined)) {
    return { role: "manager", animalId: "gato" };
  }
  if (/(finance|analyst|kpi|metric|accounting|fpa|paid-media|ppc|tracker|support|ops)/.test(combined)) {
    return { role: "analyst", animalId: "urso" };
  }
  if (/(automat|workflow|pipeline|integration|bot|agentic|nudge)/.test(combined)) {
    return { role: "automation", animalId: "polvo" };
  }
  return { role: "researcher", animalId: "orca" };
}

/**
 * Parses an agent Markdown file (supports YAML frontmatter from msitarzewski/agency-agents
 * as well as plain Markdown agent specifications) into an Agents House profile.
 */
export function parseAgentMarkdown(
  rawMarkdown: string,
  opts?: { filename?: string; division?: string; sourceLabel?: string }
): ParsedMarkdownAgent {
  const normalized = rawMarkdown.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").trim();
  const frontmatter: Record<string, string> = {};
  let body = normalized;

  const fmMatch = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (fmMatch) {
    const yamlBlock = fmMatch[1];
    body = fmMatch[2].trim();
    const lines = yamlBlock.split("\n");
    for (const line of lines) {
      const kv = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/);
      if (kv) {
        frontmatter[kv[1].toLowerCase()] = unquoteYaml(kv[2]);
      }
    }
  }

  // Extract first H1 heading if present
  const h1Match = body.match(/^#\s+(.+)$/m);
  const headingTitle = h1Match ? stripEmojis(h1Match[1]).replace(/\s+Agent$/i, "").trim() : "";

  const rawRoleTitle =
    stripEmojis(frontmatter.name || "") ||
    headingTitle ||
    titleFromFilename(opts?.filename);

  // Short display name for house nameplate (first 2 words, <= 20 chars) while full role goes in roleLabel
  const cleanRoleLabel = rawRoleTitle.slice(0, 72) || "Especialista Importado";
  const explicitName = stripEmojis(frontmatter.agent_name || "").slice(0, 20);
  const words = cleanRoleLabel.split(/\s+/).filter((w) => w && !/^[&\/-]+$/.test(w));
  let shortName = explicitName || words.slice(0, 2).join(" ");
  if (shortName.length > 20) shortName = words[0].slice(0, 20);
  if (!shortName) shortName = "Agente";

  // Extract description from frontmatter or first non-heading paragraph
  let description = stripEmojis(frontmatter.description || frontmatter.vibe || "");
  if (!description) {
    const firstPara = body
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .find((p) => p.length > 15 && !p.startsWith("#") && !p.startsWith("---") && !p.startsWith("```"));
    if (firstPara) {
      description = stripEmojis(firstPara.replace(/\*\*/g, "")).slice(0, 180);
    }
  }
  if (!description) {
    description = `Perfil importado de ${opts?.sourceLabel || opts?.filename || "arquivo .md"}.`;
  }

  // Extract skills from frontmatter tools/skills/tags or H2 section headings
  const skillsSet = new Set<string>();
  const rawList = frontmatter.skills || frontmatter.tags || frontmatter.tools || "";
  if (rawList) {
    rawList
      .replace(/^\[|\]$/g, "")
      .split(",")
      .map((s) => stripEmojis(unquoteYaml(s)))
      .filter((s) => s.length >= 2 && s.length <= 40)
      .forEach((s) => skillsSet.add(s));
  }
  if (opts?.division) {
    skillsSet.add(opts.division);
  }
  const h2Matches = body.matchAll(/^##\s+(.+)$/gm);
  for (const m of h2Matches) {
    const cleanH2 = stripEmojis(m[1]).replace(/^Your\s+/i, "").trim();
    if (cleanH2.length >= 3 && cleanH2.length <= 36 && skillsSet.size < 6) {
      skillsSet.add(cleanH2);
    }
  }
  if (skillsSet.size === 0) {
    skillsSet.add("Contexto Markdown");
  }

  // Keep the full rich instruction body (capped safely at MAX_AGENT_INSTRUCTION_CHARS)
  const fullInstruction = (body || normalized).slice(0, MAX_AGENT_INSTRUCTION_CHARS);

  const inferred = inferRoleAndAnimal(
    `${cleanRoleLabel} ${description}`,
    opts?.division
  );
  const validAnimals = new Set<AnimalAvatarId>(["orca", "raposa", "coruja", "lobo", "gato", "corvo", "urso", "polvo"]);
  const explicitAnimal = (frontmatter.animal || "").toLowerCase() as AnimalAvatarId;
  const role = inferred.role;
  const animalId = validAnimals.has(explicitAnimal) ? explicitAnimal : inferred.animalId;

  return {
    name: shortName,
    roleLabel: cleanRoleLabel,
    role,
    animalId,
    description: description.slice(0, 220),
    systemPrompt: fullInstruction,
    skills: Array.from(skillsSet).slice(0, 8),
    sourceLabel: opts?.sourceLabel || opts?.filename,
  };
}

export function createAgentFromParsedMarkdown(
  parsed: ParsedMarkdownAgent,
  index: number,
  furniture: FurnitureItem[] = SIGNATURE_HOUSE_FURNITURE
): AgentProfile {
  const desks = furniture.filter((f) => f.kind === "desk");
  const beds = furniture.filter((f) => f.kind === "bed");

  return {
    id: `agent-md-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: parsed.name,
    role: parsed.role,
    roleLabel: parsed.roleLabel,
    description: parsed.description,
    systemPrompt: parsed.systemPrompt,
    skills: parsed.skills,
    animalId: parsed.animalId,
    preferredDeskId: desks[index % Math.max(desks.length, 1)]?.id,
    preferredBedId: beds[index % Math.max(beds.length, 1)]?.id,
    status: "idle",
    currentAction: "Descansando no dormitório",
    stats: {
      tasksRun: 0,
      tokensReported: null,
      lastLatencyMs: null,
    },
    createdAt: new Date().toISOString(),
  };
}

function quoteYaml(val: string): string {
  const clean = val.replace(/\r?\n/g, " ").replace(/"/g, '\\"').trim();
  return `"${clean}"`;
}

/**
 * Exports any Agents House agent as a portable Markdown file with YAML frontmatter
 * fully compatible with parseAgentMarkdown() and agency-agents conventions.
 */
export function serializeAgentToMarkdown(agent: AgentProfile): string {
  const skillsYaml = agent.skills.map((s) => quoteYaml(s)).join(", ");
  const frontmatter = [
    "---",
    `name: ${quoteYaml(agent.roleLabel || agent.name)}`,
    `agent_name: ${quoteYaml(agent.name)}`,
    `role: ${quoteYaml(agent.role)}`,
    `animal: ${quoteYaml(agent.animalId)}`,
    `description: ${quoteYaml(agent.description || agent.roleLabel)}`,
    `skills: [${skillsYaml}]`,
    `exported_by: "Agents House"`,
    `version: "0.5.0"`,
    "---",
  ].join("\n");

  const body = (agent.systemPrompt || "").trim();
  const hasH1 = /^#\s+/m.test(body);
  const heading = hasH1 ? "" : `# ${agent.name} — ${agent.roleLabel}\n\n`;

  return `${frontmatter}\n\n${heading}${body}\n`;
}

export function buildAgentMarkdownFilename(agent: AgentProfile): string {
  const slug = `${agent.name}-${agent.roleLabel}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `${slug || "agente-house"}.md`;
}