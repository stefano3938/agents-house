import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { parseAgentMarkdown } from "@/lib/agent-markdown";

const REPO = "msitarzewski/agency-agents";
const BRANCH = "main";

const DIVISION_LABELS: Record<string, string> = {
  engineering: "Engenharia",
  design: "Design",
  marketing: "Marketing",
  product: "Produto",
  "project-management": "Gestão de Projetos",
  research: "Pesquisa",
  sales: "Vendas",
  security: "Segurança",
  testing: "Testes e QA",
  support: "Suporte e Operações",
  finance: "Finanças",
  healthcare: "Saúde",
  "game-development": "Jogos",
  gis: "GIS e Mapas",
  academic: "Acadêmico",
  "paid-media": "Mídia Paga",
  "spatial-computing": "Spatial Computing",
  specialized: "Especializados",
};

const ALLOWED_DIVISIONS = new Set(Object.keys(DIVISION_LABELS));

export interface AgencyCatalogEntry {
  path: string;
  division: string;
  divisionLabel: string;
  title: string;
  rawUrl: string;
}

const FALLBACK_PATHS: string[] = [
  "engineering/engineering-ai-engineer.md",
  "engineering/engineering-frontend-developer.md",
  "engineering/engineering-backend-architect.md",
  "engineering/engineering-rapid-prototyper.md",
  "engineering/engineering-devops-automator.md",
  "engineering/engineering-ai-data-remediation-engineer.md",
  "design/design-ui-designer.md",
  "design/design-ux-researcher.md",
  "design/design-brand-guardian.md",
  "design/design-whimsy-injector.md",
  "marketing/marketing-growth-hacker.md",
  "marketing/marketing-content-creator.md",
  "marketing/marketing-social-media-strategist.md",
  "product/product-manager.md",
  "product/product-feedback-synthesizer.md",
  "project-management/project-management-project-shepherd.md",
  "research/research-synthesist.md",
  "sales/sales-account-strategist.md",
  "security/security-architect.md",
  "testing/testing-accessibility-auditor.md",
  "testing/testing-api-tester.md",
  "support/support-executive-summary-generator.md",
  "finance/finance-financial-analyst.md",
  "specialized/agents-orchestrator.md",
];

function formatTitleFromPath(filePath: string, division: string): string {
  const filename = filePath.split("/").pop()?.replace(/\.md$/i, "") ?? filePath;
  const stripped = filename.startsWith(`${division}-`)
    ? filename.slice(division.length + 1)
    : filename;
  return stripped
    .replace(/[-_]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      if (/^(2d|3d|ai|ui|ux|qa|api|seo|ppc|gis|xr|bim|dx|sre|fpa|aeo|ats|llm|mcp)$/i.test(word)) {
        return word.toUpperCase();
      }
      return word[0].toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function toEntry(filePath: string): AgencyCatalogEntry | null {
  const parts = filePath.split("/");
  if (parts.length < 2) return null;
  const division = parts[0];
  if (!ALLOWED_DIVISIONS.has(division)) return null;
  const fname = parts[parts.length - 1];
  if (!fname.endsWith(".md")) return null;
  if (/^(README|QUICKSTART|EXECUTIVE-BRIEF|LICENSE|CONTRIBUTING)\.md$/i.test(fname)) return null;
  return {
    path: filePath,
    division,
    divisionLabel: DIVISION_LABELS[division] ?? division,
    title: formatTitleFromPath(filePath, division),
    rawUrl: `https://raw.githubusercontent.com/${REPO}/${BRANCH}/${filePath}`,
  };
}

function isValidAgentPath(p: string): boolean {
  if (!/^[a-z0-9/_-]+\.md$/i.test(p)) return false;
  if (p.includes("..") || p.startsWith("/")) return false;
  const division = p.split("/")[0];
  return ALLOWED_DIVISIONS.has(division);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const requestedPath = searchParams.get("path")?.trim() || "";

  // Mode A: Fetch and parse a specific .md agent profile from msitarzewski/agency-agents
  if (requestedPath) {
    if (!isValidAgentPath(requestedPath)) {
      metric("agents_house.agency_import", 1, { action: "fetch_agent", outcome: "invalid_path" });
      return NextResponse.json(
        { ok: false, error: "Caminho de agente inválido no repositório agency-agents." },
        { status: 400 }
      );
    }

    const rawUrl = `https://raw.githubusercontent.com/${REPO}/${BRANCH}/${requestedPath}`;
    try {
      const res = await fetch(rawUrl, {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        metric("agents_house.agency_import", 1, { action: "fetch_agent", outcome: "not_found" });
        return NextResponse.json(
          { ok: false, error: `Não foi possível baixar ${requestedPath} (HTTP ${res.status}).` },
          { status: res.status === 404 ? 404 : 502 }
        );
      }

      const rawMarkdown = await res.text();
      const division = requestedPath.split("/")[0];
      const divisionLabel = DIVISION_LABELS[division] ?? division;
      const parsed = parseAgentMarkdown(rawMarkdown, {
        filename: requestedPath,
        division: divisionLabel,
        sourceLabel: `agency-agents/${requestedPath}`,
      });

      metric("agents_house.agency_import", 1, {
        action: "fetch_agent",
        outcome: "success",
        division,
      });

      return NextResponse.json({
        ok: true,
        path: requestedPath,
        rawUrl,
        rawMarkdown,
        parsed,
      });
    } catch {
      metric("agents_house.agency_import", 1, { action: "fetch_agent", outcome: "error" });
      return NextResponse.json(
        { ok: false, error: "Erro de rede ao importar perfil do GitHub (agency-agents)." },
        { status: 502 }
      );
    }
  }

  // Mode B: List catalog of available agents from msitarzewski/agency-agents
  try {
    const res = await fetch(
      `https://api.github.com/repos/${REPO}/git/trees/${BRANCH}?recursive=1`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "agents-house",
        },
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(8000),
      }
    );

    if (res.ok) {
      const data = (await res.json()) as {
        tree?: Array<{ path: string; type: string }>;
      };
      const entries: AgencyCatalogEntry[] = [];
      for (const item of data.tree ?? []) {
        if (item.type !== "blob") continue;
        const entry = toEntry(item.path);
        if (entry) entries.push(entry);
      }
      entries.sort((a, b) => a.title.localeCompare(b.title));

      metric("agents_house.agency_import", 1, { action: "list_catalog", outcome: "github_live" });
      return NextResponse.json({
        ok: true,
        source: "github",
        repo: `https://github.com/${REPO}`,
        total: entries.length,
        divisions: Object.entries(DIVISION_LABELS).map(([id, label]) => ({ id, label })),
        agents: entries,
      });
    }
  } catch {
    // Fall through gracefully to curated fallback list (raw downloads still work directly)
  }

  const fallbackEntries = FALLBACK_PATHS.map(toEntry).filter(
    (e): e is AgencyCatalogEntry => e !== null
  );
  metric("agents_house.agency_import", 1, { action: "list_catalog", outcome: "fallback" });

  return NextResponse.json({
    ok: true,
    source: "curated",
    repo: `https://github.com/${REPO}`,
    total: fallbackEntries.length,
    divisions: Object.entries(DIVISION_LABELS).map(([id, label]) => ({ id, label })),
    agents: fallbackEntries,
  });
}