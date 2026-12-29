"use client";

import React, { useEffect, useRef, useState } from "react";
import { runErrors } from "@/lib/run-safety";
import type { HandoffRules } from "@/lib/chain-review";
import { MotionConfig } from "motion/react";
import type {
  AIProviderId,
  AgentProfile,
  CabinetFile,
  HouseState,
  McpConnectionInfo,
  ProviderConfig,
  TaskRun,
  UserSession,
  WardrobeItem,
} from "@/types/house";
import {
  ROLE_TEMPLATES,
  SIGNATURE_HOUSE_FURNITURE,
  SIGNATURE_HOUSE_ROOMS,
  createAgentFromTemplate,
  createInitialHouseState,
} from "@/lib/house-presets";
import {
  clearHouseState,
  loadCabinetFiles,
  loadHouseState,
  loadWardrobeItems,
  saveCabinetFiles,
  saveHouseState,
  saveWardrobeItems,
} from "@/lib/storage";
import { authClient } from "@/lib/auth-client";
import {
  createCloudAgent,
  deleteCloudAgent,
  deleteCloudApiKey,
  fetchCloudHouse,
  patchCloudAgent,
  patchCloudHouse,
  saveCloudApiKey,
  setupCloudHouse,
  syncCabinetDiff,
  syncWardrobeDiff,
} from "@/lib/house-api-client";
import { LandingScreen } from "./LandingScreen";
import { LoginScreen } from "./LoginScreen";
import { HouseSetupWizard } from "./HouseSetupWizard";
import { HouseCanvas } from "./HouseCanvas";
import { CabinetWardrobeModal } from "./CabinetWardrobeModal";
import { TaskDelegationPanel, type StreamingTaskState } from "./TaskDelegationPanel";
import { AgentsManagerPanel } from "./AgentsManagerPanel";
import { IntegrationsPanel } from "./IntegrationsPanel";
import {
  BrandLogo,
  IconAgents,
  IconCabinet,
  IconDelegate,
  IconLogout,
  IconPlug,
} from "./HouseIcons";

type ViewScreen = "home" | "login" | "wizard" | "house";
type SideTab = "delegate" | "agents" | "connections";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function AgentsHouseApp() {
  const [hydrated, setHydrated] = useState(false);
  const [screen, setScreen] = useState<ViewScreen>("home");
  const [house, setHouse] = useState<HouseState>(() => createInitialHouseState());
  const [cabinet, setCabinet] = useState<CabinetFile[]>([]);
  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>([]);

  const [activeTab, setActiveTab] = useState<SideTab>("delegate");
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [storageModal, setStorageModal] = useState<"closed" | "cabinet" | "wardrobe">("closed");
  const [isRunningTask, setIsRunningTask] = useState(false);
  const [streamingRun, setStreamingRun] = useState<StreamingTaskState | null>(null);
  const [toast, setToast] = useState<string>("");

  const providerSyncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isCloudMode = house.user?.mode === "cloud";

  // Initial hydration: check Better Auth cloud session first, fallback to guest localStorage
  useEffect(() => {
    let active = true;
    (async () => {
      const sessionRes = await authClient.getSession().catch(() => null);
      const cloud = sessionRes?.data?.user ? await fetchCloudHouse() : null;
      if (!active) return;
      if (cloud) {
        setHouse(cloud.house);
        setCabinet(cloud.cabinet);
        setWardrobe(cloud.wardrobe);
        if (cloud.house.agents[0]) setSelectedAgentId(cloud.house.agents[0].id);
        setScreen(cloud.house.setupComplete ? "house" : "wizard");
        setHydrated(true);
        return;
      }

      const saved = loadHouseState();
      if (saved.user) saved.user = { ...saved.user, mode: "guest" };
      setHouse(saved);
      if (saved.agents[0]) setSelectedAgentId(saved.agents[0].id);
      const [files, items] = await Promise.all([loadCabinetFiles(), loadWardrobeItems()]);
      if (!active) return;
      setCabinet(files);
      setWardrobe(items);
      setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Persist guest sessions locally only (never write cloud sessions to localStorage)
  useEffect(() => {
    if (!hydrated || isCloudMode) return;
    if (house.user?.mode === "guest") {
      saveHouseState(house);
    }
  }, [house, hydrated, isCloudMode]);

  // Background MCP sync polling in cloud mode so external MCP tool calls reflect live on canvas
  useEffect(() => {
    if (!isCloudMode || screen !== "house" || isRunningTask) return;
    let cancelled = false;
    const interval = setInterval(async () => {
      const fresh = await fetchCloudHouse();
      if (cancelled || !fresh) return;
      setHouse((prev) => ({
        ...fresh.house,
        tasks: [
          ...prev.tasks.filter((t) => t.status === "error" && !fresh.house.tasks.some((r) => r.id === t.id)),
          ...fresh.house.tasks,
        ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 40),
        mcp: {
          hasToken: fresh.house.mcp?.hasToken ?? prev.mcp?.hasToken ?? true,
          tokenHint: fresh.house.mcp?.tokenHint ?? prev.mcp?.tokenHint ?? null,
          revealedToken: prev.mcp?.revealedToken,
        },
      }));
      setCabinet(fresh.cabinet);
      setWardrobe(fresh.wardrobe);
    }, 8000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [isCloudMode, screen, isRunningTask]);

  function notify(msg: string) {
    setToast(msg);
  }

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  async function handleCloudAuthSuccess(isNewAccount: boolean) {
    const bundle = await fetchCloudHouse();
    if (!bundle) {
      notify("Sessão criada, mas não foi possível carregar sua casa.");
      return;
    }
    setHouse(bundle.house);
    setCabinet(bundle.cabinet);
    setWardrobe(bundle.wardrobe);
    setSelectedAgentId(bundle.house.agents[0]?.id ?? null);
    if (isNewAccount || !bundle.house.setupComplete) {
      setScreen("wizard");
      notify("Conta criada. Monte sua casa e sua equipe de agentes.");
    } else {
      setScreen("house");
      notify(`${bundle.house.houseName} carregada da nuvem.`);
    }
  }

  async function handleGuestDemo(session: UserSession) {
    const demoAgents = [
      createAgentFromTemplate(ROLE_TEMPLATES[0], 0, SIGNATURE_HOUSE_FURNITURE),
      createAgentFromTemplate(ROLE_TEMPLATES[1], 1, SIGNATURE_HOUSE_FURNITURE),
      createAgentFromTemplate(ROLE_TEMPLATES[2], 2, SIGNATURE_HOUSE_FURNITURE),
    ];
    const [files, items] = await Promise.all([loadCabinetFiles(), loadWardrobeItems()]);
    setCabinet(files);
    setWardrobe(items);
    setHouse((prev) => ({
      ...prev,
      user: { ...session, mode: "guest" },
      houseName: session.organization.toLowerCase().startsWith("casa")
        ? session.organization
        : `Casa de ${session.organization}`,
      rooms: SIGNATURE_HOUSE_ROOMS.map((r) => ({ ...r })),
      furniture: SIGNATURE_HOUSE_FURNITURE.map((f) => ({ ...f })),
      agents: demoAgents,
      setupComplete: true,
    }));
    setSelectedAgentId(demoAgents[0].id);
    setScreen("house");
    notify("Casa aberta no modo visitante com 3 agentes prontos.");
  }

  function handleUpdateCabinet(next: CabinetFile[]) {
    const prev = cabinet;
    setCabinet(next);
    if (isCloudMode) {
      void syncCabinetDiff(prev, next).then((reconciled) => setCabinet(reconciled));
    } else {
      void saveCabinetFiles(next);
    }
  }

  function handleUpdateWardrobe(next: WardrobeItem[]) {
    const prev = wardrobe;
    setWardrobe(next);
    if (isCloudMode) {
      void syncWardrobeDiff(prev, next).then((reconciled) => setWardrobe(reconciled));
    } else {
      void saveWardrobeItems(next);
    }
  }

  function handleApplyWardrobe(agentId: string, item: WardrobeItem) {
    let nextPrompt = "";
    let nextSkills: string[] = [];
    setHouse((prev) => ({
      ...prev,
      agents: prev.agents.map((a) => {
        if (a.id !== agentId) return a;
        nextPrompt = `${a.systemPrompt}\n\n[${item.name}]: ${item.content}`;
        nextSkills = Array.from(new Set([...a.skills, item.name])).slice(0, 8);
        return { ...a, systemPrompt: nextPrompt, skills: nextSkills };
      }),
    }));
    if (isCloudMode && nextPrompt) {
      void patchCloudAgent(agentId, { systemPrompt: nextPrompt, skills: nextSkills });
    }
    notify(`"${item.name}" aplicado ao agente.`);
  }

  function handleChangeProviders(next: ProviderConfig) {
    setHouse((prev) => ({ ...prev, providers: next }));
    if (isCloudMode) {
      if (providerSyncTimer.current) clearTimeout(providerSyncTimer.current);
      providerSyncTimer.current = setTimeout(() => {
        void patchCloudHouse({
          defaultProvider: next.defaultProvider,
          models: next.models,
          customBaseUrl: next.customBaseUrl,
        });
      }, 450);
    }
  }

  async function handleSaveApiKey(
    provider: AIProviderId,
    apiKey: string
  ): Promise<{ ok: boolean; msg: string }> {
    const res = await saveCloudApiKey(provider, apiKey);
    if (!res.ok) {
      return { ok: false, msg: res.error || "Não foi possível salvar a chave." };
    }
    setHouse((prev) => ({
      ...prev,
      providers: {
        ...prev.providers,
        savedKeyHints: {
          ...(prev.providers.savedKeyHints ?? {}),
          [provider]: res.keyHint || "salva",
        },
      },
    }));
    notify(`Chave de ${provider} criptografada e salva no banco.`);
    return { ok: true, msg: `Chave salva criptografada (${res.keyHint}).` };
  }

  async function handleDeleteApiKey(provider: AIProviderId) {
    const ok = await deleteCloudApiKey(provider);
    if (!ok) {
      notify("Não foi possível remover a chave.");
      return;
    }
    setHouse((prev) => {
      const hints = { ...(prev.providers.savedKeyHints ?? {}) };
      delete hints[provider];
      return {
        ...prev,
        providers: { ...prev.providers, savedKeyHints: hints },
      };
    });
    notify(`Chave de ${provider} removida do cofre.`);
  }

  function handleUpdateMcpInfo(next: McpConnectionInfo) {
    setHouse((prev) => ({ ...prev, mcp: next }));
  }

  async function executeForAgent(params: {
    agent: AgentProfile;
    title: string;
    prompt: string;
    fileIds: string[];
    chainGroupId?: string;
    previousAgentOutput?: string;
    handoff?: HandoffRules;
  }): Promise<TaskRun> {
    const { agent, title, prompt, fileIds, chainGroupId, previousAgentOutput } = params;
    const docs = cabinet
      .filter((f) => fileIds.includes(f.id))
      .map((f) => ({
        name: f.name,
        folder: f.folder,
        content: f.content,
        externalUrl: f.externalUrl,
      }));

    if (docs.length > 0) {
      setHouse((prev) => ({
        ...prev,
        agents: prev.agents.map((a) =>
          a.id === agent.id
            ? { ...a, status: "reading_cabinet", currentAction: `Lendo ${docs.length} arquivo(s) no Armário` }
            : a
        ),
      }));
      await sleep(house.pauseMotion ? 120 : 850);
    }

    setHouse((prev) => ({
      ...prev,
      agents: prev.agents.map((a) =>
        a.id === agent.id
          ? { ...a, status: "working", currentAction: `Trabalhando: ${title}` }
          : a
      ),
    }));
    await sleep(house.pauseMotion ? 100 : 650);

    const provider = agent.providerOverride ?? house.providers.defaultProvider;
    const model = agent.modelOverride ?? house.providers.models[provider];

    setStreamingRun({
      agentId: agent.id,
      agentName: agent.name,
      title,
      provider,
      model,
      statusText: "Conectando ao modelo...",
      activeTool: null,
      toolsUsed: [],
      text: "",
    });

    const res = await fetch("/api/agents/run", {
      signal: AbortSignal.timeout(180000),
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        agentId: agent.id,
        title,
        chainGroupId,
        attachedFileIds: fileIds,
        agentName: agent.name,
        agentRoleLabel: agent.roleLabel,
        systemPrompt: agent.systemPrompt,
        skills: agent.skills,
        prompt,
        provider,
        model,
        apiKey: isCloudMode ? undefined : house.providers.apiKeys[provider],
        customBaseUrl: house.providers.customBaseUrl,
        attachedDocs: docs,
        previousAgentOutput,
        handoff: params.handoff,
        stream: true,
      }),
    }).catch(() => Response.json({ ok: false, error: "Não foi possível conectar ao servidor. Confira sua conexão e tente novamente." }, { status: 503 }));

    let data: {
      ok?: boolean;
      error?: string;
      taskId?: string;
      mode?: "real" | "simulation";
      provider?: AIProviderId;
      model?: string;
      output?: string;
      tokensReported?: number | null;
      details?: TaskRun["details"];
      latencyMs?: number | null;
      toolsUsed?: string[];
      sources?: Array<{ title: string; url: string; publishedAt?: string }>;
    } = {};

    const contentType = res.headers.get("content-type") || "";
    if (res.ok && contentType.includes("text/event-stream") && res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      const TOOL_ACTIONS: Record<string, string> = {
        search_live_ai_models: "Pesquisando modelos de IA ao vivo",
        search_live_web: "Pesquisando fontes na web",
        fetch_public_url: "Lendo referência externa",
        search_house_cabinet: "Consultando trechos no Armário",
      };

      let writing = false;
      const processFrame = (frame: string) => {
        const line = frame
          .split("\n")
          .map((l) => l.trim())
          .find((l) => l.startsWith("data:"));
        if (!line) return;
        let ev: Record<string, unknown>;
        try {
          ev = JSON.parse(line.slice(5).trim()) as Record<string, unknown>;
        } catch {
          return;
        }

        if (ev.type === "status") {
          setStreamingRun((prev) =>
            prev
              ? {
                  ...prev,
                  statusText: String(ev.message || prev.statusText),
                  model: typeof ev.model === "string" ? ev.model : prev.model,
                }
              : prev
          );
        } else if (ev.type === "tool_start" && typeof ev.toolName === "string") {
          writing = false;
          const toolName = ev.toolName;
          setStreamingRun((prev) =>
            prev
              ? {
                  ...prev,
                  activeTool: toolName,
                  toolsUsed: prev.toolsUsed.includes(toolName)
                    ? prev.toolsUsed
                    : [...prev.toolsUsed, toolName],
                }
              : prev
          );
          setHouse((prev) => ({
            ...prev,
            agents: prev.agents.map((a) =>
              a.id === agent.id
                ? {
                    ...a,
                    status: toolName === "search_house_cabinet" ? "reading_cabinet" : "working",
                    currentAction: TOOL_ACTIONS[toolName] || `Executando ${toolName}`,
                  }
                : a
            ),
          }));
        } else if (ev.type === "tool_end") {
          setStreamingRun((prev) => (prev ? { ...prev, activeTool: null, statusText: "Redigindo resposta..." } : prev));
          setHouse((prev) => ({
            ...prev,
            agents: prev.agents.map((a) => a.id === agent.id
              ? { ...a, status: "working", currentAction: "Analisando o resultado" } : a),
          }));
        } else if (ev.type === "text_delta" && typeof ev.delta === "string") {
          const delta = ev.delta;
          setStreamingRun((prev) =>
            prev
              ? {
                  ...prev,
                  activeTool: null,
                  statusText: "Transmitindo resposta ao vivo...",
                  text: prev.text + delta,
                }
              : prev
          );
          if (writing) return;
          writing = true;
          setHouse((prev) => ({
            ...prev,
            agents: prev.agents.map((a) =>
              a.id === agent.id
                ? { ...a, status: "working", currentAction: `Redigindo: ${title}` }
                : a
            ),
          }));
        } else if (ev.type === "done") {
          data = ev as typeof data;
        } else if (ev.type === "error") {
          data = { ok: false, error: String(ev.error || "Erro durante o streaming.") };
        }
      };

      while (true) {
        const { done, value } = await reader.read().catch(() => ({ done: true, value: undefined }));
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";
        for (const frame of parts) {
          processFrame(frame);
        }
      }
      if (buffer.trim()) processFrame(buffer);
    } else {
      data = await res.json().catch(() => ({ ok: false, error: "Resposta inválida do servidor." }));
    }

    setStreamingRun(null);
    const now = new Date().toISOString();

    if (!res.ok || !data.ok || !data.output?.trim() || /^no output generated/i.test(data.output.trim())) {
      const errMsg = data.error || (data.ok ? runErrors.empty : "Conexão interrompida. Confira o histórico antes de tentar novamente.");
      const failedRun: TaskRun = {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title,
        prompt,
        agentId: agent.id,
        agentName: agent.name,
        chainGroupId,
        status: "error",
        mode: provider === "simulation" ? "simulation" : "real",
        provider,
        model,
        attachedFileIds: fileIds,
        output: "",
        errorMessage: errMsg,
        tokensReported: null,
        latencyMs: null,
        createdAt: now,
        completedAt: now,
      };
      setHouse((prev) => ({
        ...prev,
        tasks: [failedRun, ...prev.tasks].slice(0, 40),
        agents: prev.agents.map((a) =>
          a.id === agent.id ? { ...a, status: "error", currentAction: "Erro na execução" } : a
        ),
      }));
      return failedRun;
    }

    const completedRun: TaskRun = {
      id: data.taskId || `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title,
      prompt,
      agentId: agent.id,
      agentName: agent.name,
      chainGroupId,
      status: "completed",
      mode: data.mode ?? (provider === "simulation" ? "simulation" : "real"),
      provider: data.provider ?? provider,
      model: data.model ?? model,
      attachedFileIds: fileIds,
      output: data.output ?? "",
      tokensReported: data.tokensReported ?? null,
      details: data.details,
      latencyMs: data.latencyMs ?? null,
      toolsUsed: Array.isArray(data.toolsUsed) ? data.toolsUsed : [],
      sources: Array.isArray(data.sources) ? data.sources : [],
      createdAt: now,
      completedAt: now,
    };

    setHouse((prev) => ({
      ...prev,
      tasks: [completedRun, ...prev.tasks].slice(0, 40),
      agents: prev.agents.map((a) =>
        a.id === agent.id
          ? {
              ...a,
              status: "idle",
              currentAction: "Entrega concluída",
              lastOutput: data.output ?? "",
              stats: {
                tasksRun: a.stats.tasksRun + 1,
                tokensReported:
                  typeof data.tokensReported === "number"
                    ? (a.stats.tokensReported ?? 0) + data.tokensReported
                    : a.stats.tokensReported,
                lastLatencyMs: data.latencyMs ?? null,
              },
            }
          : a
      ),
    }));

    return completedRun;
  }

  async function handleDelegateSingle(params: {
    agentId: string;
    title: string;
    prompt: string;
    fileIds: string[];
  }): Promise<boolean> {
    const agent = house.agents.find((a) => a.id === params.agentId);
    if (!agent) return false;
    setSelectedAgentId(agent.id);
    setIsRunningTask(true);
    try {
      const run = await executeForAgent({
        agent,
        title: params.title,
        prompt: params.prompt,
        fileIds: params.fileIds,
      });
      if (run.status === "error") {
        if (activeTab !== "delegate") notify("Confira o erro na aba Delegar.");
        return false;
      }
      notify(`${agent.name} finalizou "${params.title}".`);
      return true;
    } finally {
      setIsRunningTask(false);
    }
  }

  async function handleDelegateChain(params: {
    agentIds: string[];
    rules: HandoffRules;
    title: string;
    prompt: string;
    fileIds: string[];
  }): Promise<boolean> {
    const groupId = `chain-${Date.now()}`;
    setIsRunningTask(true);
    let previousOutput = "";
    try {
      for (let i = 0; i < params.agentIds.length; i++) {
        const agent = house.agents.find((a) => a.id === params.agentIds[i]);
        if (!agent) return false;
        const intermediate = i < params.agentIds.length - 1;
        setSelectedAgentId(agent.id);
        const run = await executeForAgent({
          agent,
          title: `[Etapa ${i + 1}/${params.agentIds.length}] ${params.title}`,
          prompt: params.prompt,
          fileIds: params.fileIds,
          chainGroupId: groupId,
          handoff: intermediate ? params.rules : undefined,
          previousAgentOutput: previousOutput || undefined,
        });
        if (run.status === "error") {
          if (activeTab !== "delegate") notify("Cadeia interrompida. Confira a aba Delegar.");
          return false;
        }
        if (intermediate && run.details?.review?.issues.length !== 0) {
          const reason = run.details?.review?.issues[0] ?? "Verificação indisponível.";
          notify(`Cadeia interrompida na etapa ${i + 1} (${agent.name}). ${reason}`);
          return false;
        }
        previousOutput = run.output;
      }
      notify(`Cadeia multi-agente "${params.title}" concluída (${params.agentIds.length} etapas).`);
      return true;
    } finally {
      setIsRunningTask(false);
    }
  }

  function handleSaveOutputToCabinet(task: TaskRun) {
    if (task.status !== "completed" || !task.output.trim()) return;
    const now = new Date().toISOString();
    const safeName = `${task.agentName}_${task.title}`
      .replace(/[^a-zA-Z0-9À-ÿ_-]+/g, "_")
      .slice(0, 48);
    const file: CabinetFile = {
      id: `delivery-${Date.now()}`,
      name: `${safeName}.md`,
      folder: "Entregas",
      kind: "markdown",
      mimeType: "text/markdown",
      sizeBytes: new Blob([task.output]).size,
      content: `# ${task.title}\n\n- **Agente:** ${task.agentName}\n- **Modelo:** ${task.model}\n- **Data:** ${new Date(now).toLocaleString("pt-BR")}\n\n---\n\n${task.output}`,
      tags: ["entrega", task.agentName.toLowerCase()],
      pinnedForContext: true,
      createdAt: now,
      updatedAt: now,
      createdBy: task.agentName,
    };
    handleUpdateCabinet([file, ...cabinet]);
    notify(`Entrega salva em Entregas/${file.name}.`);
  }

  async function handleLogout() {
    if (isCloudMode) {
      await authClient.signOut().catch(() => {});
    }
    clearHouseState();
    setHouse(createInitialHouseState());
    setSelectedAgentId(null);
    setScreen("home");
    notify("Sessão encerrada.");
  }

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--surface-page)" }}>
        <p className="text-sm font-medium" style={{ color: "var(--muted)" }}>
          Carregando Agents House...
        </p>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      {screen === "home" && (
        <LandingScreen
          onGoHome={() => setScreen("home")}
          onStart={() => {
            if (house.user) {
              setScreen(house.setupComplete ? "house" : "wizard");
            } else {
              setScreen("login");
            }
          }}
        />
      )}

      {screen === "login" && (
        <LoginScreen
          onGoHome={() => setScreen("home")}
          onCloudAuthSuccess={handleCloudAuthSuccess}
          onGuestDemo={handleGuestDemo}
        />
      )}

      {screen === "wizard" && house.user && (
        <HouseSetupWizard
          user={house.user}
          onGoHome={() => setScreen("home")}
          onBackToLogin={() => setScreen(house.setupComplete ? "house" : "login")}
          onComplete={async (cfg) => {
            if (isCloudMode) {
              const bundle = await setupCloudHouse(cfg);
              if (bundle) {
                setHouse(bundle.house);
                setCabinet(bundle.cabinet);
                setWardrobe(bundle.wardrobe);
                if (bundle.house.agents[0]) setSelectedAgentId(bundle.house.agents[0].id);
                setScreen("house");
                notify(`${bundle.house.houseName} salva no banco.`);
                return;
              }
            }
            setHouse((prev) => ({
              ...prev,
              houseName: cfg.houseName,
              rooms: SIGNATURE_HOUSE_ROOMS.map((r) => ({ ...r })),
              furniture: SIGNATURE_HOUSE_FURNITURE.map((f) => ({ ...f })),
              agents: cfg.agents,
              providers: cfg.providers,
              setupComplete: true,
            }));
            if (cfg.agents[0]) setSelectedAgentId(cfg.agents[0].id);
            setScreen("house");
            notify(`${cfg.houseName} aberta.`);
          }}
        />
      )}

      {screen === "house" && house.user && (
        <div className="min-h-screen flex flex-col" style={{ background: "var(--surface-page)" }}>
          <header
            className="w-full border-b px-4 sm:px-6 py-3"
            style={{ borderColor: "var(--line)", background: "var(--white)" }}
          >
            <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setScreen("home")}
                className="flex items-center gap-3 cursor-pointer"
                aria-label="Agents House — Voltar para a página inicial"
              >
                <BrandLogo size={32} />
                <span className="font-bold text-lg tracking-tight">Agents House</span>
              </button>

              <div
                className="flex items-stretch border text-xs font-semibold tabular-nums bg-white"
                style={{ borderColor: "var(--line-strong)" }}
              >
                <div
                  className="px-3 py-1.5 border-r flex items-center gap-2"
                  style={{ borderColor: "var(--line)" }}
                >
                  <span className="w-2 h-2" style={{ background: "var(--status-working)" }} />
                  <span>Trabalhando</span>
                  <strong>
                    {house.agents.filter((a) => a.status === "working" || a.status === "reading_cabinet").length}
                  </strong>
                </div>
                <div
                  className="px-3 py-1.5 border-r flex items-center gap-2"
                  style={{ borderColor: "var(--line)" }}
                >
                  <span className="w-2 h-2" style={{ background: "var(--status-idle)" }} />
                  <span>Descansando</span>
                  <strong>
                    {house.agents.filter((a) => a.status !== "working" && a.status !== "reading_cabinet").length}
                  </strong>
                </div>
                <div
                  className="px-2.5 py-1.5 font-mono text-[11px] flex items-center"
                  style={{
                    background: isCloudMode ? "var(--red-50)" : "var(--surface-page)",
                    color: isCloudMode ? "var(--brand-red)" : "var(--muted)",
                  }}
                >
                  {isCloudMode ? "Nuvem" : "Visitante"}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStorageModal("cabinet")}
                  className="ah-btn-secondary !min-h-[36px] !px-3 text-xs"
                >
                  <IconCabinet size={15} />
                  Drive da Casa
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="ah-btn-secondary !min-h-[36px] !px-3 text-xs"
                >
                  <IconLogout size={15} />
                  Sair
                </button>
              </div>
            </div>
          </header>

          <main
            id="main-content"
            className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
          >
            <section className="lg:col-span-7 lg:sticky lg:top-4" aria-label="Planta interativa da casa">
              <HouseCanvas
                houseName={house.houseName}
                pauseMotion={house.pauseMotion}
                furniture={house.furniture}
                agents={house.agents}
                selectedAgentId={selectedAgentId}
                live={streamingRun}
                cabinetCount={cabinet.length}
                wardrobeCount={wardrobe.length}
                onSelectAgent={(id) => {
                  setSelectedAgentId(id);
                  const found = house.agents.find((a) => a.id === id);
                  if (found) notify(`Agente selecionado: ${found.name} (${found.roleLabel}).`);
                }}
                onOpenCabinet={() => setStorageModal("cabinet")}
                onOpenWardrobe={() => setStorageModal("wardrobe")}
                onToggleMotion={() => {
                  const nextPause = !house.pauseMotion;
                  setHouse((prev) => ({ ...prev, pauseMotion: nextPause }));
                  if (isCloudMode) void patchCloudHouse({ pauseMotion: nextPause });
                }}
                onNotify={notify}
              />
            </section>

            <aside className="lg:col-span-5 space-y-3" aria-label="Painel da casa">
              <div
                role="tablist"
                aria-label="Seções do painel"
                className="grid grid-cols-3 border bg-white"
                style={{ borderColor: "var(--line-strong)" }}
              >
                {(
                  [
                    { id: "delegate", label: "Delegar", Icon: IconDelegate },
                    { id: "agents", label: "Agentes", Icon: IconAgents },
                    { id: "connections", label: "Conexões", Icon: IconPlug },
                  ] as const
                ).map(({ id, label, Icon }, idx) => {
                  const active = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(id)}
                      className={`py-2.5 px-2 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                        idx < 2 ? "border-r" : ""
                      }`}
                      style={{
                        borderColor: "var(--line)",
                        background: active ? "var(--brand-red)" : "var(--white)",
                        color: active ? "var(--white)" : "var(--ink)",
                      }}
                    >
                      <Icon size={15} />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>

              <div hidden={activeTab !== "delegate"}>
                <TaskDelegationPanel
                  agents={house.agents}
                  selectedAgentId={selectedAgentId}
                  onSelectAgent={setSelectedAgentId}
                  cabinetFiles={cabinet}
                  tasks={house.tasks}
                  providers={house.providers}
                  isRunning={isRunningTask}
                  streamingRun={streamingRun}
                  onDelegateSingle={handleDelegateSingle}
                  onDelegateChain={handleDelegateChain}
                  onSaveOutputToCabinet={handleSaveOutputToCabinet}
                  onNotify={notify}
                />
              </div>

              {activeTab === "agents" && (
                <AgentsManagerPanel
                  agents={house.agents}
                  selectedAgentId={selectedAgentId}
                  furniture={house.furniture}
                  onSelectAgent={setSelectedAgentId}
                  onUpdateAgent={(id, patch) => {
                    setHouse((prev) => ({
                      ...prev,
                      agents: prev.agents.map((a) => (a.id === id ? { ...a, ...patch } : a)),
                    }));
                    if (isCloudMode) void patchCloudAgent(id, patch);
                  }}
                  onAddAgent={(agent) => {
                    setHouse((prev) => ({ ...prev, agents: [...prev.agents, agent] }));
                    if (isCloudMode) {
                      void createCloudAgent(agent).then((saved) => {
                        if (!saved) return;
                        setHouse((prev) => ({
                          ...prev,
                          agents: prev.agents.map((a) => (a.id === agent.id ? saved : a)),
                        }));
                        setSelectedAgentId((cur) => (cur === agent.id ? saved.id : cur));
                      });
                    }
                  }}
                  onRemoveAgent={(id) => {
                    setHouse((prev) => ({
                      ...prev,
                      agents: prev.agents.filter((a) => a.id !== id),
                    }));
                    if (isCloudMode) void deleteCloudAgent(id);
                    notify("Agente removido da casa.");
                  }}
                  onNotify={notify}
                />
              )}

              {activeTab === "connections" && (
                <IntegrationsPanel
                  isCloudMode={isCloudMode}
                  providers={house.providers}
                  mcpInfo={house.mcp}
                  onChangeProviders={handleChangeProviders}
                  onSaveApiKey={handleSaveApiKey}
                  onDeleteApiKey={handleDeleteApiKey}
                  onUpdateMcpInfo={handleUpdateMcpInfo}
                  onNotify={notify}
                />
              )}
            </aside>
          </main>

          {storageModal !== "closed" && (
            <CabinetWardrobeModal
              mode={storageModal}
              onChangeMode={(m) => setStorageModal(m)}
              onClose={() => setStorageModal("closed")}
              files={cabinet}
              wardrobe={wardrobe}
              agents={house.agents}
              userName={house.user.name}
              onUpdateFiles={handleUpdateCabinet}
              onUpdateWardrobe={handleUpdateWardrobe}
              onApplyWardrobeToAgent={handleApplyWardrobe}
              onNotify={notify}
            />
          )}

          {toast && (
            <div
              role="status"
              aria-live="polite"
              className="fixed bottom-4 right-4 z-50 px-4 py-3 text-xs font-semibold border-l-4 border max-w-sm shadow-md"
              style={{
                background: "var(--charcoal)",
                color: "var(--white)",
                borderColor: "var(--charcoal)",
                borderLeftColor: "var(--brand-red)",
              }}
            >
              {toast}
            </div>
          )}
        </div>
      )}
    </MotionConfig>
  );
}
