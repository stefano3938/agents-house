"use client";

import React, { useEffect, useState } from "react";
import {
  Archive,
  Home,
  KeyRound,
  LogOut,
  PlayCircle,
  Settings2,
  ShieldCheck,
  Users,
} from "lucide-react";
import type {
  AgentProfile,
  AuditEntry,
  CabinetFile,
  HouseState,
  TaskRun,
  UserSession,
  WardrobeItem,
} from "@/types/house";
import {
  HOUSE_LAYOUTS,
  ROLE_TEMPLATES,
  createAgentFromTemplate,
  createInitialHouseState,
} from "@/lib/house-presets";
import {
  clearHouseState,
  exportFullBackupJson,
  loadCabinetFiles,
  loadHouseState,
  loadWardrobeItems,
  saveCabinetFiles,
  saveHouseState,
  saveWardrobeItems,
} from "@/lib/storage";
import { LoginScreen } from "./LoginScreen";
import { HouseSetupWizard } from "./HouseSetupWizard";
import { HouseCanvas } from "./HouseCanvas";
import { CabinetWardrobeModal } from "./CabinetWardrobeModal";
import { TaskDelegationPanel } from "./TaskDelegationPanel";
import { AgentsManagerPanel } from "./AgentsManagerPanel";
import { IntegrationsPanel } from "./IntegrationsPanel";
import { GovernancePanel } from "./GovernancePanel";

type SideTab = "delegate" | "agents" | "integrations" | "governance";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function AgentsHouseApp() {
  const [hydrated, setHydrated] = useState(false);
  const [house, setHouse] = useState<HouseState>(() => createInitialHouseState());
  const [cabinet, setCabinet] = useState<CabinetFile[]>([]);
  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>([]);

  const [activeTab, setActiveTab] = useState<SideTab>("delegate");
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [storageModal, setStorageModal] = useState<"closed" | "cabinet" | "wardrobe">("closed");
  const [isRunningTask, setIsRunningTask] = useState(false);
  const [toast, setToast] = useState<string>("");

  useEffect(() => {
    const saved = loadHouseState();
    setHouse(saved);
    if (saved.agents[0]) setSelectedAgentId(saved.agents[0].id);
    Promise.all([loadCabinetFiles(), loadWardrobeItems()]).then(([files, items]) => {
      setCabinet(files);
      setWardrobe(items);
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveHouseState(house);
  }, [house, hydrated]);

  function notify(msg: string) {
    setToast(msg);
  }

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  function appendAudit(
    category: AuditEntry["category"],
    summary: string,
    severity: AuditEntry["severity"] = "info"
  ) {
    const entry: AuditEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      category,
      severity,
      actor: house.user?.name || "Usuário",
      summary,
    };
    setHouse((prev) => ({
      ...prev,
      auditLog: [entry, ...prev.auditLog].slice(0, 120),
    }));
  }

  function handleLogin(session: UserSession, quickDemo: boolean) {
    if (quickDemo) {
      const layout = HOUSE_LAYOUTS.studio;
      const demoAgents = [
        createAgentFromTemplate(ROLE_TEMPLATES[0], 0, layout.furniture),
        createAgentFromTemplate(ROLE_TEMPLATES[1], 1, layout.furniture),
        createAgentFromTemplate(ROLE_TEMPLATES[4], 2, layout.furniture),
      ];
      setHouse((prev) => ({
        ...prev,
        user: session,
        houseName: `Casa de ${session.organization}`,
        layoutId: "studio",
        rooms: layout.rooms.map((r) => ({ ...r })),
        furniture: layout.furniture.map((f) => ({ ...f })),
        agents: demoAgents,
        setupComplete: true,
        auditLog: [
          {
            id: `audit-${Date.now()}`,
            timestamp: new Date().toISOString(),
            category: "auth",
            severity: "info",
            actor: session.name,
            summary: "Sessão local iniciada em Modo Demonstração (3 agentes configurados).",
          },
          ...prev.auditLog,
        ],
      }));
      setSelectedAgentId(demoAgents[0].id);
      notify("Casa Demonstração pronta! Delegue uma tarefa ou abra o Armário.");
      return;
    }

    setHouse((prev) => ({
      ...prev,
      user: session,
      auditLog: [
        {
          id: `audit-${Date.now()}`,
          timestamp: new Date().toISOString(),
          category: "auth",
          severity: "info",
          actor: session.name,
          summary: `Login local realizado (${session.organization}).`,
        },
        ...prev.auditLog,
      ],
    }));
  }

  function handleUpdateCabinet(next: CabinetFile[]) {
    setCabinet(next);
    void saveCabinetFiles(next);
    appendAudit("cabinet", `Armário atualizado (${next.length} documentos no Drive local).`);
  }

  function handleUpdateWardrobe(next: WardrobeItem[]) {
    setWardrobe(next);
    void saveWardrobeItems(next);
    appendAudit("cabinet", `Guarda-Roupa atualizado (${next.length} itens).`);
  }

  function handleApplyWardrobe(agentId: string, item: WardrobeItem) {
    setHouse((prev) => ({
      ...prev,
      agents: prev.agents.map((a) => {
        if (a.id !== agentId) return a;
        if (item.category === "outfit" && item.outfitPalette) {
          return { ...a, avatar: item.outfitPalette };
        }
        return {
          ...a,
          systemPrompt: `${a.systemPrompt}\n\n[${item.name}]: ${item.content}`,
          skills: Array.from(new Set([...a.skills, item.name])).slice(0, 8),
        };
      }),
    }));
    notify(`"${item.name}" aplicado ao agente!`);
    appendAudit("cabinet", `Item "${item.name}" do Guarda-Roupa aplicado a um agente.`);
  }

  async function executeForAgent(params: {
    agent: AgentProfile;
    title: string;
    prompt: string;
    fileIds: string[];
    chainGroupId?: string;
    previousAgentOutput?: string;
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

    // Step 1: Walk to Cabinet if docs are attached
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

    // Step 2: Walk to Desk & work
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

    const res = await fetch("/api/agents/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        agentName: agent.name,
        agentRoleLabel: agent.roleLabel,
        systemPrompt: agent.systemPrompt,
        skills: agent.skills,
        prompt,
        provider,
        model,
        apiKey: house.providers.apiKeys[provider],
        customBaseUrl: house.providers.customBaseUrl,
        opencodeServerUrl: house.providers.opencodeServerUrl,
        opencodeSessionId: house.providers.opencodeSessionId,
        attachedDocs: docs,
        previousAgentOutput,
        governance: {
          piiGuardEnabled: house.governance.piiGuardEnabled,
          redactPiiAutomatically: house.governance.redactPiiAutomatically,
          maxPromptChars: house.governance.maxPromptChars,
        },
      }),
    });

    const data = await res.json();
    const now = new Date().toISOString();

    if (!res.ok || !data.ok) {
      const errMsg = data.error || "Erro ao executar agente.";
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
        governance: { passed: false, hasPii: false, findings: [], redactedApplied: false, warnings: [errMsg] },
        tokensReported: null,
        latencyMs: null,
        createdAt: now,
        completedAt: now,
      };
      setHouse((prev) => ({
        ...prev,
        tasks: [failedRun, ...prev.tasks].slice(0, 40),
        agents: prev.agents.map((a) =>
          a.id === agent.id
            ? { ...a, status: "error", currentAction: "Erro na última execução" }
            : a
        ),
      }));
      appendAudit("task", `Falha na delegação para ${agent.name}: ${errMsg}`, "alert");
      return failedRun;
    }

    const needsApproval = house.governance.humanApprovalForExternal;
    const completedRun: TaskRun = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title,
      prompt,
      agentId: agent.id,
      agentName: agent.name,
      chainGroupId,
      status: needsApproval ? "needs_input" : "completed",
      mode: data.mode,
      provider: data.provider,
      model: data.model,
      attachedFileIds: fileIds,
      output: data.output,
      governance: data.governance,
      tokensReported: data.tokensReported ?? null,
      latencyMs: data.latencyMs ?? null,
      createdAt: now,
      completedAt: now,
      awaitingApproval: needsApproval,
    };

    setHouse((prev) => ({
      ...prev,
      tasks: [completedRun, ...prev.tasks].slice(0, 40),
      agents: prev.agents.map((a) =>
        a.id === agent.id
          ? {
              ...a,
              status: needsApproval ? "needs_input" : "idle",
              currentAction: needsApproval
                ? "Aguardando aprovação na sala"
                : "Entrega concluída · descansando",
              lastOutput: data.output,
              stats: {
                tasksRun: a.stats.tasksRun + 1,
                tokensReported:
                  data.tokensReported !== null
                    ? (a.stats.tokensReported ?? 0) + data.tokensReported
                    : a.stats.tokensReported,
                lastLatencyMs: data.latencyMs ?? null,
              },
            }
          : a
      ),
    }));

    if (data.governance?.hasPii) {
      appendAudit(
        "governance",
        `PII detectado em tarefa para ${agent.name} (anonimização: ${data.governance.redactedApplied ? "aplicada" : "alerta apenas"}).`,
        "warning"
      );
    }
    appendAudit("task", `Tarefa "${title}" concluída por ${agent.name} (${data.mode}).`);
    return completedRun;
  }

  async function handleDelegateSingle(params: {
    agentId: string;
    title: string;
    prompt: string;
    fileIds: string[];
  }) {
    const agent = house.agents.find((a) => a.id === params.agentId);
    if (!agent) return;
    setSelectedAgentId(agent.id);
    setIsRunningTask(true);
    try {
      const run = await executeForAgent({
        agent,
        title: params.title,
        prompt: params.prompt,
        fileIds: params.fileIds,
      });
      notify(
        run.status === "error"
          ? `Erro em ${agent.name}: ${run.errorMessage}`
          : `${agent.name} finalizou "${params.title}"!`
      );
    } finally {
      setIsRunningTask(false);
    }
  }

  async function handleDelegateChain(params: {
    agentIds: string[];
    title: string;
    prompt: string;
    fileIds: string[];
  }) {
    const groupId = `chain-${Date.now()}`;
    setIsRunningTask(true);
    let previousOutput = "";
    try {
      for (let i = 0; i < params.agentIds.length; i++) {
        const agent = house.agents.find((a) => a.id === params.agentIds[i]);
        if (!agent) continue;
        setSelectedAgentId(agent.id);
        const run = await executeForAgent({
          agent,
          title: `[Etapa ${i + 1}/${params.agentIds.length}] ${params.title}`,
          prompt: params.prompt,
          fileIds: params.fileIds,
          chainGroupId: groupId,
          previousAgentOutput: previousOutput || undefined,
        });
        if (run.status === "error") {
          notify(`Cadeia interrompida em ${agent.name}: ${run.errorMessage}`);
          break;
        }
        previousOutput = run.output;
      }
      notify(`Cadeia multi-agente "${params.title}" finalizada!`);
    } finally {
      setIsRunningTask(false);
    }
  }

  function handleApproveTask(taskId: string) {
    const task = house.tasks.find((t) => t.id === taskId);
    if (!task) return;
    setHouse((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, status: "completed", awaitingApproval: false } : t
      ),
      agents: prev.agents.map((a) =>
        a.id === task.agentId
          ? { ...a, status: "idle", currentAction: "Aprovado · descansando" }
          : a
      ),
    }));
    appendAudit("governance", `Aprovação humana concedida para "${task.title}".`);
    notify("Entrega aprovada! O agente voltou para descansar.");
  }

  function handleSaveOutputToCabinet(task: TaskRun) {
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
    notify(`Entrega salva no Armário em Entregas/${file.name}!`);
  }

  function handleExportBackup() {
    const json = exportFullBackupJson(house, cabinet, wardrobe, false);
    const blob = new Blob([json], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `agents-house-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Backup completo (sem chaves de API) exportado em JSON.");
  }

  function handleLogout() {
    clearHouseState();
    setHouse(createInitialHouseState());
    setSelectedAgentId(null);
    notify("Sessão local encerrada.");
  }

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--paper)" }}>
        <p className="text-sm font-medium" style={{ color: "var(--muted)" }}>
          Abrindo a Agents House...
        </p>
      </div>
    );
  }

  if (!house.user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  if (!house.setupComplete) {
    return (
      <HouseSetupWizard
        user={house.user}
        onBackToLogin={() => setHouse((prev) => ({ ...prev, user: null }))}
        onComplete={(cfg) => {
          const layout = HOUSE_LAYOUTS[cfg.layoutId];
          setHouse((prev) => ({
            ...prev,
            houseName: cfg.houseName,
            layoutId: cfg.layoutId,
            theme: cfg.theme,
            rooms: layout.rooms.map((r) => ({ ...r })),
            furniture: layout.furniture.map((f) => ({ ...f })),
            agents: cfg.agents,
            providers: cfg.providers,
            setupComplete: true,
          }));
          if (cfg.agents[0]) setSelectedAgentId(cfg.agents[0].id);
          appendAudit(
            "auth",
            `Casa "${cfg.houseName}" criada (${cfg.layoutId}) com ${cfg.agents.length} agente(s).`
          );
          notify(`Bem-vindo(a) à ${cfg.houseName}!`);
        }}
      />
    );
  }

  const workingCount = house.agents.filter(
    (a) => a.status === "working" || a.status === "reading_cabinet"
  ).length;
  const inputCount = house.agents.filter((a) => a.status === "needs_input").length;
  const idleCount = house.agents.length - workingCount - inputCount;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--paper)" }}>
      {/* Top workspace navigation */}
      <header
        className="w-full border-b px-4 sm:px-6 py-3"
        style={{ borderColor: "var(--line)", background: "var(--paper-bright)" }}
      >
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "var(--green)", color: "#fffef9" }}
              aria-hidden="true"
            >
              <Home className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-base leading-tight">{house.houseName}</h1>
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                {house.user.name} · {house.user.organization}
              </p>
            </div>
          </div>

          {/* Honest status counters */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tabular-nums">
            <span
              className="px-2.5 py-1 rounded-full border inline-flex items-center gap-1.5"
              style={{ background: "var(--tint-sage)", borderColor: "var(--line-card)" }}
            >
              <span className="w-2 h-2 rounded-full" style={{ background: "var(--status-working)" }} />
              Trabalhando: {workingCount}
            </span>
            <span
              className={`px-2.5 py-1 rounded-full border inline-flex items-center gap-1.5 ${
                inputCount > 0 ? "ah-badge-halo" : ""
              }`}
              style={{ background: "var(--tint-sand)", borderColor: "var(--tint-sand-line)" }}
            >
              <span className="w-2 h-2 rounded-full" style={{ background: "var(--status-input)" }} />
              Aguardando: {inputCount}
            </span>
            <span
              className="px-2.5 py-1 rounded-full border inline-flex items-center gap-1.5"
              style={{ background: "var(--paper)", borderColor: "var(--line-card)" }}
            >
              <span className="w-2 h-2 rounded-full" style={{ background: "var(--status-idle)" }} />
              Descansando: {idleCount}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStorageModal("cabinet")}
              className="ah-btn-secondary !min-h-[36px] !px-3 text-xs"
            >
              <Archive className="w-3.5 h-3.5" aria-hidden="true" />
              Drive da Casa
            </button>
            <button
              type="button"
              onClick={() => setHouse((prev) => ({ ...prev, setupComplete: false }))}
              className="ah-btn-secondary !min-h-[36px] !px-3 text-xs"
              title="Reconfigurar planta e equipe"
            >
              <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
              Assistente
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="ah-btn-secondary !min-h-[36px] !px-3 text-xs"
              title="Sair e limpar sessão local"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Sair
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main
        id="main-content"
        className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
      >
        {/* Left: Interactive 2D House */}
        <section className="lg:col-span-7 space-y-3" aria-label="Planta interativa da casa">
          <HouseCanvas
            houseName={house.houseName}
            theme={house.theme}
            lightsOn={house.lightsOn}
            pauseMotion={house.pauseMotion}
            rooms={house.rooms}
            furniture={house.furniture}
            agents={house.agents}
            selectedAgentId={selectedAgentId}
            cabinetCount={cabinet.length}
            wardrobeCount={wardrobe.length}
            onSelectAgent={(id) => {
              setSelectedAgentId(id);
              const found = house.agents.find((a) => a.id === id);
              if (found) notify(`Agente selecionado: ${found.name} (${found.roleLabel}).`);
            }}
            onOpenCabinet={() => setStorageModal("cabinet")}
            onOpenWardrobe={() => setStorageModal("wardrobe")}
            onOpenTasks={() => setActiveTab("delegate")}
            onToggleLights={() => {
              setHouse((prev) => ({ ...prev, lightsOn: !prev.lightsOn }));
              notify(house.lightsOn ? "Luzes em modo aconchego noturno." : "Luzes da casa acesas.");
            }}
            onToggleMotion={() =>
              setHouse((prev) => ({ ...prev, pauseMotion: !prev.pauseMotion }))
            }
            onToggleTheme={() =>
              setHouse((prev) => ({
                ...prev,
                theme: prev.theme === "oak" ? "slate" : "oak",
              }))
            }
            onFurnitureChange={(next) =>
              setHouse((prev) => ({ ...prev, furniture: next }))
            }
            onNotify={notify}
          />
        </section>

        {/* Right: Operational Tabs */}
        <aside className="lg:col-span-5 space-y-3" aria-label="Painel de controle da casa">
          <div
            role="tablist"
            aria-label="Seções do painel"
            className="grid grid-cols-4 gap-1.5 p-1.5 rounded-xl border"
            style={{ background: "var(--paper-deep)", borderColor: "var(--line)" }}
          >
            {(
              [
                { id: "delegate", label: "Delegar", Icon: PlayCircle },
                { id: "agents", label: "Agentes", Icon: Users },
                { id: "integrations", label: "APIs / MCP", Icon: KeyRound },
                { id: "governance", label: "Ética", Icon: ShieldCheck },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(id)}
                  className="py-2 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  style={{
                    background: active ? "var(--green)" : "transparent",
                    color: active ? "#fffef9" : "var(--ink)",
                  }}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === "delegate" && (
            <TaskDelegationPanel
              agents={house.agents}
              selectedAgentId={selectedAgentId}
              cabinetFiles={cabinet}
              tasks={house.tasks}
              governance={house.governance}
              providers={house.providers}
              isRunning={isRunningTask}
              onDelegateSingle={handleDelegateSingle}
              onDelegateChain={handleDelegateChain}
              onApproveTask={handleApproveTask}
              onSaveOutputToCabinet={handleSaveOutputToCabinet}
              onNotify={notify}
            />
          )}

          {activeTab === "agents" && (
            <AgentsManagerPanel
              agents={house.agents}
              selectedAgentId={selectedAgentId}
              furniture={house.furniture}
              onSelectAgent={setSelectedAgentId}
              onUpdateAgent={(id, patch) =>
                setHouse((prev) => ({
                  ...prev,
                  agents: prev.agents.map((a) => (a.id === id ? { ...a, ...patch } : a)),
                }))
              }
              onAddAgent={(agent) => {
                setHouse((prev) => ({ ...prev, agents: [...prev.agents, agent] }));
                appendAudit("task", `Novo agente adicionado à casa: ${agent.name} (${agent.roleLabel}).`);
              }}
              onRemoveAgent={(id) => {
                setHouse((prev) => ({
                  ...prev,
                  agents: prev.agents.filter((a) => a.id !== id),
                }));
                notify("Agente removido da casa.");
              }}
              onNotify={notify}
            />
          )}

          {activeTab === "integrations" && (
            <IntegrationsPanel
              providers={house.providers}
              onChangeProviders={(next) =>
                setHouse((prev) => ({ ...prev, providers: next }))
              }
              onLogAudit={(summary, sev) => appendAudit("connection", summary, sev)}
              onNotify={notify}
            />
          )}

          {activeTab === "governance" && (
            <GovernancePanel
              governance={house.governance}
              auditLog={house.auditLog}
              onChangeGovernance={(next) =>
                setHouse((prev) => ({ ...prev, governance: next }))
              }
              onExportBackup={handleExportBackup}
              onNotify={notify}
            />
          )}
        </aside>
      </main>

      {/* Cabinet & Wardrobe Modal */}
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

      {/* Accessible Live Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-xs font-semibold border max-w-sm"
          style={{
            background: "var(--forest)",
            color: "#fffef9",
            borderColor: "var(--gold)",
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
