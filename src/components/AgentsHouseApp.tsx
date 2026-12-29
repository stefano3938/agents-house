"use client";

import React, { useEffect, useState } from "react";
import { MotionConfig } from "motion/react";
import type {
  AgentProfile,
  CabinetFile,
  HouseState,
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
import { LandingScreen } from "./LandingScreen";
import { LoginScreen } from "./LoginScreen";
import { HouseSetupWizard } from "./HouseSetupWizard";
import { HouseCanvas } from "./HouseCanvas";
import { CabinetWardrobeModal } from "./CabinetWardrobeModal";
import { TaskDelegationPanel } from "./TaskDelegationPanel";
import { AgentsManagerPanel } from "./AgentsManagerPanel";
import { IntegrationsPanel } from "./IntegrationsPanel";
import {
  BrandLogo,
  IconAgents,
  IconCabinet,
  IconDelegate,
  IconLogout,
  IconPlug,
  IconWizard,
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

  function handleLogin(session: UserSession, quickDemo: boolean) {
    if (quickDemo) {
      const demoAgents = [
        createAgentFromTemplate(ROLE_TEMPLATES[0], 0, SIGNATURE_HOUSE_FURNITURE),
        createAgentFromTemplate(ROLE_TEMPLATES[1], 1, SIGNATURE_HOUSE_FURNITURE),
        createAgentFromTemplate(ROLE_TEMPLATES[2], 2, SIGNATURE_HOUSE_FURNITURE),
      ];
      setHouse((prev) => ({
        ...prev,
        user: session,
        houseName: session.organization.toLowerCase().startsWith("casa") ? session.organization : `Casa de ${session.organization}`,
        rooms: SIGNATURE_HOUSE_ROOMS.map((r) => ({ ...r })),
        furniture: SIGNATURE_HOUSE_FURNITURE.map((f) => ({ ...f })),
        agents: demoAgents,
        setupComplete: true,
      }));
      setSelectedAgentId(demoAgents[0].id);
      setScreen("house");
      notify("Casa aberta com 3 agentes prontos.");
      return;
    }

    setHouse((prev) => ({ ...prev, user: session }));
    setScreen("wizard");
  }

  function handleUpdateCabinet(next: CabinetFile[]) {
    setCabinet(next);
    void saveCabinetFiles(next);
  }

  function handleUpdateWardrobe(next: WardrobeItem[]) {
    setWardrobe(next);
    void saveWardrobeItems(next);
  }

  function handleApplyWardrobe(agentId: string, item: WardrobeItem) {
    setHouse((prev) => ({
      ...prev,
      agents: prev.agents.map((a) => {
        if (a.id !== agentId) return a;
        return {
          ...a,
          systemPrompt: `${a.systemPrompt}\n\n[${item.name}]: ${item.content}`,
          skills: Array.from(new Set([...a.skills, item.name])).slice(0, 8),
        };
      }),
    }));
    notify(`"${item.name}" aplicado ao agente.`);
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
            ? { ...a, status: "error", currentAction: "Erro na execução" }
            : a
        ),
      }));
      return failedRun;
    }

    const completedRun: TaskRun = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title,
      prompt,
      agentId: agent.id,
      agentName: agent.name,
      chainGroupId,
      status: "completed",
      mode: data.mode,
      provider: data.provider,
      model: data.model,
      attachedFileIds: fileIds,
      output: data.output,
      tokensReported: data.tokensReported ?? null,
      latencyMs: data.latencyMs ?? null,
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
          : `${agent.name} finalizou "${params.title}".`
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
      notify(`Cadeia multi-agente "${params.title}" finalizada.`);
    } finally {
      setIsRunningTask(false);
    }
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
    notify(`Entrega salva em Entregas/${file.name}.`);
  }

  function handleLogout() {
    clearHouseState();
    setHouse(createInitialHouseState());
    setSelectedAgentId(null);
    setScreen("home");
    notify("Sessão local encerrada.");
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
          onStart={() => setScreen("login")}
        />
      )}

      {screen === "login" && (
        <LoginScreen
          onGoHome={() => setScreen("home")}
          onLogin={handleLogin}
        />
      )}

      {screen === "wizard" && house.user && (
        <HouseSetupWizard
          user={house.user}
          onGoHome={() => setScreen("home")}
          onBackToLogin={() => setScreen("login")}
          onComplete={(cfg) => {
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

              {/* Structured architectural status ledger */}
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
                <div className="px-3 py-1.5 flex items-center gap-2">
                  <span className="w-2 h-2" style={{ background: "var(--status-idle)" }} />
                  <span>Descansando</span>
                  <strong>
                    {house.agents.filter((a) => a.status !== "working" && a.status !== "reading_cabinet").length}
                  </strong>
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
                  onClick={() => setScreen("wizard")}
                  className="ah-btn-secondary !min-h-[36px] !px-3 text-xs"
                >
                  <IconWizard size={15} />
                  Equipe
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
            <section className="lg:col-span-7" aria-label="Planta interativa da casa">
              <HouseCanvas
                houseName={house.houseName}
                pauseMotion={house.pauseMotion}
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
                onToggleMotion={() =>
                  setHouse((prev) => ({ ...prev, pauseMotion: !prev.pauseMotion }))
                }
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

              {activeTab === "delegate" && (
                <TaskDelegationPanel
                  agents={house.agents}
                  selectedAgentId={selectedAgentId}
                  cabinetFiles={cabinet}
                  tasks={house.tasks}
                  providers={house.providers}
                  isRunning={isRunningTask}
                  onDelegateSingle={handleDelegateSingle}
                  onDelegateChain={handleDelegateChain}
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
                  onAddAgent={(agent) =>
                    setHouse((prev) => ({ ...prev, agents: [...prev.agents, agent] }))
                  }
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

              {activeTab === "connections" && (
                <IntegrationsPanel
                  providers={house.providers}
                  onChangeProviders={(next) =>
                    setHouse((prev) => ({ ...prev, providers: next }))
                  }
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