import type { TaskRun } from "@/types/house";

const dollars = new Intl.NumberFormat("pt-BR", {
  style: "currency", currency: "USD", maximumFractionDigits: 6,
});

function price(value?: number | null) {
  if (value == null) return "Indisponível";
  if (value > 0 && value < 0.000001) return "< " + dollars.format(0.000001);
  return dollars.format(value);
}

export function ExecutionSummary({ task, tasks, onSelect }: {
  task: TaskRun;
  tasks: TaskRun[];
  onSelect: (id: string) => void;
}) {
  const runs = task.chainGroupId
    ? tasks.filter((row) => row.chainGroupId === task.chainGroupId).reverse()
    : [task];
  const total = runs.every((row) => row.details?.estimatedUsd != null)
    ? runs.reduce((sum, row) => sum + (row.details?.estimatedUsd ?? 0), 0) : null;
  const tokens = runs.every((row) => row.tokensReported != null)
    ? runs.reduce((sum, row) => sum + (row.tokensReported ?? 0), 0) : null;
  const source = task.details?.priceSource;
  const review = task.details?.review;

  return (
    <div className="border border-[var(--line)] bg-white text-xs tabular-nums">
      <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 gap-y-2 p-3">
        <strong>Agente</strong><strong>Tokens</strong><strong>Estimativa</strong>
        {runs.map((row, i) => (
          <button key={row.id} type="button" aria-pressed={task.id === row.id}
            onClick={() => onSelect(row.id)}
            className="col-span-3 grid grid-cols-subgrid cursor-pointer text-left hover:underline aria-pressed:text-[var(--brand-red)]">
            <span className="truncate font-semibold">{task.chainGroupId && `${i + 1}. `}{row.agentName}</span>
            <span>{row.tokensReported?.toLocaleString("pt-BR") ?? "—"}</span>
            <span>{row.status === "error" ? "Falha" : price(row.details?.estimatedUsd)}</span>
          </button>
        ))}
        {runs.length > 1 && <>
          <strong>Subtotal</strong><strong>{tokens?.toLocaleString("pt-BR") ?? "—"}</strong>
          <strong>{price(total)}</strong>
        </>}
      </div>
      <p className="px-3 py-2 border-t border-[var(--line)] text-[var(--muted)]">
        {task.details?.inputTokens != null && task.details.outputTokens != null &&
          `${task.details.inputTokens} de entrada · ${task.details.outputTokens} de saída. `}
        {source === "included" ? "Motor incluído, sem custo para você."
          : source === "simulation" ? "Simulação sem consumo de tokens."
          : source ? `Estimativa por token via ${source}. A cobrança do provedor pode variar.`
          : "Sem tarifa de referência ou dados de consumo suficientes."}
      </p>
      {review && (
        <div className="bg-[var(--plaster)] px-3 py-2 border-t border-[var(--line)]">
          <strong className={review.issues.length ? "text-[var(--brand-red)]" : ""}>
            {review.issues.length ? "Cadeia interrompida" : "Critérios atendidos"}
          </strong>
          <p>Mínimo de {review.minChars} caracteres{review.requiredTerms.length > 0 &&
            ` · ${review.requiredTerms.join(" · ")}`}</p>
          {review.issues.map((issue) => <p key={issue} className="break-words">{issue}</p>)}
        </div>
      )}
    </div>
  );
}
