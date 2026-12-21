"use client";

import React, { useMemo, useState } from "react";
import {
  Bell,
  CalendarDays,
  Check,
  Clock,
  Flag,
  ListChecks,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  Activity,
  ActivityStep,
  DISCIPLINES,
  Priority,
  Reminder,
  StudyPlan,
  addDays,
  daysUntil,
  formatDate,
  suggestStepsForActivity,
  toISODate,
} from "@/lib/data";
import { Badge, PriorityBadge, TypeIcon } from "@/components/ui";

interface SmartPlanningViewProps {
  activities: Activity[];
  plans: StudyPlan[];
  reminders: Reminder[];
  weekDays: Date[];
  pomoSec: number;
  pomoRunning: boolean;
  onTogglePomo: () => void;
  onResetPomo: () => void;
  onSetPomoMin: (min: number) => void;
  onOpenNewPlan: () => void;
  onCreatePlan: (data: {
    activityId?: number | null;
    title: string;
    discipline: string;
    date: string;
    time: string;
    duration: number;
    type: string;
  }) => Promise<void> | void;
  onTogglePlan: (p: StudyPlan) => void;
  onDeletePlan: (id: number) => void;
  onAddStep: (activityId: number, title: string, dueDate?: string) => Promise<void>;
  onBulkAddSteps: (activityId: number, steps: { title: string; dueDate: string }[]) => Promise<void>;
  onToggleStep: (step: ActivityStep) => Promise<void>;
  onDeleteStep: (step: ActivityStep) => Promise<void>;
  onChangePriority: (a: Activity, p: Priority) => void;
  onSelectActivity: (a: Activity) => void;
  onCreateReminder: (data: {
    activityId?: number | null;
    title: string;
    remindAt: string;
    leadTime: string;
    channel: "app" | "whatsapp_future" | "both";
  }) => Promise<void> | void;
  onToggleReminder: (r: Reminder) => void;
  onDeleteReminder: (id: number) => void;
}

type PlanTab = "etapas" | "prioridades" | "agenda" | "lembretes";

export function SmartPlanningView({
  activities,
  plans,
  reminders,
  weekDays,
  pomoSec,
  pomoRunning,
  onTogglePomo,
  onResetPomo,
  onSetPomoMin,
  onOpenNewPlan,
  onCreatePlan,
  onTogglePlan,
  onDeletePlan,
  onAddStep,
  onBulkAddSteps,
  onToggleStep,
  onDeleteStep,
  onChangePriority,
  onSelectActivity,
  onCreateReminder,
  onToggleReminder,
  onDeleteReminder,
}: SmartPlanningViewProps) {
  const [tab, setTab] = useState<PlanTab>("etapas");
  const pending = useMemo(
    () =>
      activities
        .filter((a) => a.status !== "concluida")
        .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()),
    [activities]
  );

  const [selectedActId, setSelectedActId] = useState<number>(pending[0]?.id ?? 0);
  const activeActivity =
    pending.find((a) => a.id === selectedActId) ?? pending[0] ?? null;

  const [stepTitle, setStepTitle] = useState("");
  const [stepDate, setStepDate] = useState(toISODate(addDays(new Date(), 1)));

  // Reminder form state
  const [remActivityId, setRemActivityId] = useState<string>(pending[0] ? String(pending[0].id) : "");
  const [remTitle, setRemTitle] = useState("");
  const [remDateTime, setRemDateTime] = useState(`${toISODate(addDays(new Date(), 1))}T18:00`);
  const [remLeadTime, setRemLeadTime] = useState("24h antes");
  const [remChannel, setRemChannel] = useState<"app" | "whatsapp_future" | "both">("app");

  const pomoDisplay = `${String(Math.floor(pomoSec / 60)).padStart(2, "0")}:${String(
    pomoSec % 60
  ).padStart(2, "0")}`;

  const totalSteps = activities.reduce((sum, a) => sum + (a.steps?.length ?? 0), 0);
  const completedSteps = activities.reduce(
    (sum, a) => sum + (a.steps?.filter((s) => s.done).length ?? 0),
    0
  );

  const handleAddStep = async () => {
    if (!activeActivity || !stepTitle.trim()) return;
    await onAddStep(activeActivity.id, stepTitle.trim(), stepDate);
    setStepTitle("");
  };

  const handleSaveReminder = async () => {
    const linked = activities.find((a) => String(a.id) === remActivityId);
    const finalTitle = remTitle.trim() || (linked ? `Lembrete: ${linked.title}` : "");
    if (!finalTitle) return;
    await onCreateReminder({
      activityId: linked ? linked.id : null,
      title: finalTitle,
      remindAt: remDateTime,
      leadTime: remLeadTime,
      channel: remChannel,
    });
    setRemTitle("");
  };

  return (
    <div className="space-y-5 animate-fadeUp">
      {/* Summary bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass rounded-2xl p-4">
          <p className="text-xs text-white/50">Trabalhos em andamento</p>
          <p className="font-display font-extrabold text-2xl mt-1">{pending.length}</p>
          <p className="text-[11px] text-violet-300 font-semibold">Atividades pendentes</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-xs text-white/50">Etapas concluídas</p>
          <p className="font-display font-extrabold text-2xl mt-1">
            {completedSteps}/{totalSteps}
          </p>
          <p className="text-[11px] text-cyan-300 font-semibold">Microentregas no controle</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-xs text-white/50">Sessões planejadas</p>
          <p className="font-display font-extrabold text-2xl mt-1">{plans.length}</p>
          <p className="text-[11px] text-emerald-300 font-semibold">
            {plans.filter((p) => p.done).length} concluídas
          </p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-xs text-white/50">Lembretes ativos</p>
          <p className="font-display font-extrabold text-2xl mt-1">
            {reminders.filter((r) => r.active).length}
          </p>
          <p className="text-[11px] text-pink-300 font-semibold">Alertas personalizados</p>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "etapas" as PlanTab, label: "Dividir em Etapas", icon: ListChecks },
          { id: "prioridades" as PlanTab, label: "Organizar Prioridades", icon: Flag },
          { id: "agenda" as PlanTab, label: "Agenda & Pomodoro", icon: CalendarDays },
          { id: "lembretes" as PlanTab, label: "Lembretes", icon: Bell },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 rounded-full text-sm font-bold flex items-center gap-2 transition ${
              tab === t.id
                ? "bg-gradient-to-r from-violet-600 to-pink-500 shadow-lg shadow-purple-500/25"
                : "bg-white/5 border border-white/10 text-white/65 hover:bg-white/10"
            }`}
          >
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: DIVIDIR TRABALHOS EM ETAPAS + ANDAMENTO */}
      {tab === "etapas" && (
        <div className="grid lg:grid-cols-5 gap-5">
          {/* Activity selector with progress bars */}
          <div className="lg:col-span-2 glass rounded-3xl p-5 space-y-2.5">
            <h3 className="font-display font-bold text-base mb-1">Escolha uma atividade</h3>
            <p className="text-xs text-white/50 mb-3">
              Acompanhe o andamento de cada entrega e quebre trabalhos grandes em passos menores.
            </p>
            <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
              {pending.map((a) => {
                const st = a.steps ?? [];
                const doneSt = st.filter((s) => s.done).length;
                const pct = st.length ? Math.round((doneSt / st.length) * 100) : 0;
                const isSel = activeActivity?.id === a.id;
                return (
                  <button
                    key={a.id}
                    onClick={() => setSelectedActId(a.id)}
                    className={`w-full text-left rounded-2xl p-3.5 border transition ${
                      isSel
                        ? "border-violet-400 bg-violet-500/15"
                        : "border-white/5 bg-white/[0.04] hover:bg-white/10"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm truncate">
                        <TypeIcon type={a.type} /> {a.title}
                      </span>
                      <PriorityBadge p={a.priority} />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-white/50 mt-1.5">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            DISCIPLINES[a.discipline]?.dot || "bg-violet-400"
                          }`}
                        />
                        {a.discipline}
                      </span>
                      <span className="shrink-0">{formatDate(a.dueDate)}</span>
                    </div>
                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-cyan-300 shrink-0">
                        {st.length ? `${doneSt}/${st.length} etapas` : "Sem etapas"}
                      </span>
                    </div>
                  </button>
                );
              })}
              {pending.length === 0 && (
                <p className="text-center text-white/50 text-sm py-8">
                  Todas as atividades estão concluídas!
                </p>
              )}
            </div>
          </div>

          {/* Steps editor for selected activity */}
          <div className="lg:col-span-3 glass rounded-3xl p-6">
            {activeActivity ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge color="violet">{activeActivity.discipline}</Badge>
                      <PriorityBadge p={activeActivity.priority} />
                      <Badge color={daysUntil(activeActivity.dueDate) <= 2 ? "pink" : "cyan"}>
                        Prazo: {formatDate(activeActivity.dueDate)}
                      </Badge>
                    </div>
                    <h3
                      className="font-display font-extrabold text-xl mt-2 cursor-pointer hover:text-violet-200 transition"
                      onClick={() => onSelectActivity(activeActivity)}
                    >
                      {activeActivity.title}
                    </h3>
                    <p className="text-xs text-white/55 mt-1">{activeActivity.description}</p>
                  </div>
                  <button
                    onClick={() =>
                      onBulkAddSteps(activeActivity.id, suggestStepsForActivity(activeActivity))
                    }
                    className="px-4 py-2.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-xs font-bold hover:bg-cyan-500/25 flex items-center gap-1.5 shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Gerar etapas sugeridas
                  </button>
                </div>

                {/* Progress indicator */}
                {(() => {
                  const st = activeActivity.steps ?? [];
                  const doneSt = st.filter((s) => s.done).length;
                  const pct = st.length ? Math.round((doneSt / st.length) * 100) : 0;
                  return (
                    <div className="mt-5 bg-white/5 rounded-2xl p-4 border border-white/10">
                      <div className="flex justify-between text-xs mb-2">
                        <span className="text-white/65 font-semibold">Andamento da tarefa</span>
                        <span className="font-display font-bold text-cyan-300">
                          {doneSt} de {st.length} etapas ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-violet-500 via-pink-500 to-cyan-400 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })()}

                {/* Steps list */}
                <div className="mt-4 space-y-2.5">
                  {(activeActivity.steps ?? []).map((s, idx) => (
                    <div
                      key={s.id}
                      className={`flex items-center gap-3 rounded-2xl p-3.5 border transition ${
                        s.done
                          ? "bg-emerald-500/10 border-emerald-400/20 opacity-75"
                          : "bg-white/5 border-white/10"
                      }`}
                    >
                      <button
                        onClick={() => onToggleStep(s)}
                        className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition ${
                          s.done
                            ? "bg-emerald-500 border-emerald-500"
                            : "border-white/30 hover:border-violet-400"
                        }`}
                      >
                        {s.done && <Check className="w-3.5 h-3.5" />}
                      </button>
                      <span className="text-xs font-display font-bold text-white/35 w-5">
                        {idx + 1}.
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-semibold ${s.done ? "line-through text-white/50" : ""}`}>
                          {s.title}
                        </p>
                        {s.dueDate && (
                          <p className="text-[11px] text-white/45 mt-0.5">
                            Meta sugerida: {new Date(s.dueDate + "T12:00:00").toLocaleDateString("pt-BR")}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() =>
                          onCreatePlan({
                            activityId: activeActivity.id,
                            title: s.title,
                            discipline: activeActivity.discipline,
                            date: s.dueDate || toISODate(new Date()),
                            time: "19:00",
                            duration: 45,
                            type: "Estudo",
                          })
                        }
                        className="px-2.5 py-1.5 rounded-full bg-white/10 hover:bg-violet-500/30 text-[11px] font-bold shrink-0"
                        title="Adicionar etapa à agenda semanal"
                      >
                        + Agendar
                      </button>
                      <button
                        onClick={() => onDeleteStep(s)}
                        className="w-8 h-8 rounded-full bg-white/5 hover:bg-red-500/20 hover:text-red-300 flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {(activeActivity.steps ?? []).length === 0 && (
                    <div className="rounded-2xl border border-dashed border-white/15 p-6 text-center">
                      <p className="text-sm font-semibold text-white/75">
                        Nenhuma etapa criada ainda para esta atividade.
                      </p>
                      <p className="text-xs text-white/45 mt-1">
                        Clique em &quot;Gerar etapas sugeridas&quot; ou adicione seus próprios passos abaixo.
                      </p>
                    </div>
                  )}
                </div>

                {/* Add custom step */}
                <div className="mt-5 pt-4 border-t border-white/10 flex flex-col sm:flex-row gap-2.5">
                  <input
                    value={stepTitle}
                    onChange={(e) => setStepTitle(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddStep()}
                    placeholder="Ex.: Revisar documentação e subir repositório..."
                    className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none focus:border-violet-400 placeholder:text-white/35"
                  />
                  <input
                    type="date"
                    value={stepDate}
                    onChange={(e) => setStepDate(e.target.value)}
                    className="bg-white/5 border border-white/10 rounded-2xl px-3.5 py-3 text-sm outline-none"
                  />
                  <button
                    onClick={handleAddStep}
                    disabled={!stepTitle.trim()}
                    className="px-5 py-3 rounded-2xl bg-gradient-to-r from-violet-600 to-pink-500 font-bold text-sm disabled:opacity-40 hover:opacity-90 flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-4 h-4" /> Adicionar etapa
                  </button>
                </div>
              </>
            ) : (
              <p className="text-center text-white/50 py-12">Nenhuma atividade pendente para dividir.</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ORGANIZAR PRIORIDADES */}
      {tab === "prioridades" && (
        <div className="grid lg:grid-cols-3 gap-4">
          {(
            [
              {
                key: "alta" as Priority,
                title: "Alta Prioridade",
                subtitle: "Fazer primeiro — impacto alto ou prazo próximo",
                accent: "border-pink-400/35 bg-pink-500/[0.06]",
                dot: "bg-pink-400",
              },
              {
                key: "media" as Priority,
                title: "Média Prioridade",
                subtitle: "Agendar blocos de estudo ao longo da semana",
                accent: "border-amber-400/35 bg-amber-500/[0.06]",
                dot: "bg-amber-400",
              },
              {
                key: "baixa" as Priority,
                title: "Baixa Prioridade",
                subtitle: "Leituras leves ou entregas com folga de prazo",
                accent: "border-emerald-400/35 bg-emerald-500/[0.06]",
                dot: "bg-emerald-400",
              },
            ] as const
          ).map((col) => {
            const items = pending.filter((a) => a.priority === col.key);
            return (
              <div key={col.key} className={`rounded-3xl p-5 border ${col.accent}`}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${col.dot}`} />
                    <h3 className="font-display font-bold">{col.title}</h3>
                  </div>
                  <Badge color="slate">{items.length}</Badge>
                </div>
                <p className="text-xs text-white/50 mb-4">{col.subtitle}</p>
                <div className="space-y-3">
                  {items.map((a) => {
                    const st = a.steps ?? [];
                    const doneSt = st.filter((s) => s.done).length;
                    return (
                      <div
                        key={a.id}
                        className="bg-[#0D1330]/85 border border-white/10 rounded-2xl p-4 hover:border-violet-400/40 transition"
                      >
                        <p
                          className="font-semibold text-sm cursor-pointer hover:text-violet-200"
                          onClick={() => onSelectActivity(a)}
                        >
                          <TypeIcon type={a.type} /> {a.title}
                        </p>
                        <p className="text-xs text-white/50 mt-1">
                          {a.discipline} • {formatDate(a.dueDate)}
                        </p>
                        {st.length > 0 && (
                          <p className="text-[11px] text-cyan-300 font-semibold mt-1.5">
                            Etapas: {doneSt}/{st.length}
                          </p>
                        )}
                        <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-white/10">
                          <span className="text-[10px] text-white/45 mr-auto">Mover para:</span>
                          {(["alta", "media", "baixa"] as Priority[])
                            .filter((p) => p !== col.key)
                            .map((target) => (
                              <button
                                key={target}
                                onClick={() => onChangePriority(a, target)}
                                className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-violet-500/30 text-[10px] font-bold capitalize transition"
                              >
                                {target === "media" ? "Média" : target}
                              </button>
                            ))}
                        </div>
                      </div>
                    );
                  })}
                  {items.length === 0 && (
                    <p className="text-xs text-white/40 text-center py-6">
                      Nenhuma atividade nesta prioridade.
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: AGENDA SEMANAL & POMODORO */}
      {tab === "agenda" && (
        <div className="space-y-5">
          <div className="grid lg:grid-cols-3 gap-5">
            <div className="bg-gradient-to-br from-violet-600/35 to-pink-500/25 border border-violet-400/30 rounded-3xl p-6 text-center">
              <p className="text-xs font-bold tracking-widest text-white/60">POMODORO • FOCO</p>
              <p className="font-display font-extrabold text-6xl mt-3 tabular-nums">{pomoDisplay}</p>
              <p className="text-sm text-white/60 mt-1">Blocos curtos contra a procrastinação</p>
              <div className="flex justify-center gap-2 mt-5">
                <button
                  onClick={onTogglePomo}
                  className="px-6 py-3 rounded-full bg-white text-[#0A0F2E] font-bold text-sm flex items-center gap-2 hover:scale-105 transition"
                >
                  {pomoRunning ? (
                    <>
                      <Pause className="w-4 h-4" /> Pausar
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" /> Iniciar foco
                    </>
                  )}
                </button>
                <button
                  onClick={onResetPomo}
                  className="w-12 h-12 rounded-full bg-white/15 border border-white/25 flex items-center justify-center hover:bg-white/25"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              </div>
              <div className="flex justify-center gap-2 mt-4">
                {[15, 25, 50].map((m) => (
                  <button
                    key={m}
                    onClick={() => onSetPomoMin(m)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                      pomoSec === m * 60 ? "bg-white text-black" : "bg-white/10"
                    }`}
                  >
                    {m}min
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2 glass rounded-3xl p-6">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-5 h-5 text-cyan-300" />
                <h3 className="font-display font-bold">Plano sugerido pelos seus prazos</h3>
              </div>
              <p className="text-sm text-white/60 mb-4">
                Agende rapidamente blocos de estudo para as próximas entregas críticas:
              </p>
              <div className="space-y-2.5">
                {pending.slice(0, 3).map((a, i) => (
                  <div
                    key={a.id}
                    className="flex items-center gap-3 bg-white/5 rounded-2xl p-3.5 border border-white/5"
                  >
                    <span className="font-display font-extrabold text-white/30 text-lg w-7">
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{a.title}</p>
                      <p className="text-xs text-white/50">
                        {a.discipline} • vence {formatDate(a.dueDate)}
                      </p>
                    </div>
                    <Badge color="cyan">{i === 0 ? "Hoje" : i === 1 ? "Amanhã" : "Em 2 dias"}</Badge>
                    <button
                      onClick={() =>
                        onCreatePlan({
                          activityId: a.id,
                          title: `Estudo: ${a.title}`,
                          discipline: a.discipline,
                          date: toISODate(addDays(new Date(), i)),
                          time: "19:00",
                          duration: 50,
                          type: "Estudo",
                        })
                      }
                      className="px-3 py-2 rounded-full bg-violet-600 text-xs font-bold hover:bg-violet-500 shrink-0"
                    >
                      + Agendar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="glass rounded-3xl p-6">
            <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
              <h3 className="font-display font-bold text-lg">Minha agenda semanal</h3>
              <button
                onClick={onOpenNewPlan}
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-500 text-sm font-bold flex items-center gap-2 hover:opacity-90"
              >
                <Plus className="w-4 h-4" /> Nova sessão
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {weekDays.map((day, i) => {
                const iso = toISODate(day);
                const dayPlans = plans.filter((p) => p.date === iso);
                const isToday = iso === toISODate(new Date());
                return (
                  <div
                    key={i}
                    className={`rounded-2xl p-2.5 min-h-[170px] border ${
                      isToday
                        ? "border-pink-400/50 bg-pink-500/10"
                        : "border-white/5 bg-white/[0.03]"
                    }`}
                  >
                    <p className="text-center text-xs font-bold text-white/50 uppercase">
                      {day.toLocaleDateString("pt-BR", { weekday: "short" })}
                    </p>
                    <p
                      className={`text-center font-display font-extrabold text-xl mt-0.5 ${
                        isToday ? "text-pink-300" : ""
                      }`}
                    >
                      {day.getDate()}
                    </p>
                    <div className="space-y-1.5 mt-3">
                      {dayPlans.map((p) => (
                        <div
                          key={p.id}
                          className={`rounded-xl p-2 text-[11px] ${p.done ? "opacity-50" : ""}`}
                          style={{
                            background: `${DISCIPLINES[p.discipline]?.color || "#8B5CF6"}25`,
                            border: `1px solid ${DISCIPLINES[p.discipline]?.color || "#8B5CF6"}40`,
                          }}
                        >
                          <p className={`font-bold leading-tight ${p.done ? "line-through" : ""}`}>
                            {p.title}
                          </p>
                          <p className="text-white/55 mt-0.5">
                            {p.time} • {p.duration}min
                          </p>
                          <div className="flex gap-1 mt-1.5">
                            <button
                              onClick={() => onTogglePlan(p)}
                              className="flex-1 py-1 rounded-lg bg-white/15 text-[10px] font-bold hover:bg-emerald-500/40"
                            >
                              {p.done ? "Feito" : "Concluir"}
                            </button>
                            <button
                              onClick={() => onDeletePlan(p.id)}
                              className="px-1.5 py-1 rounded-lg bg-white/10 hover:bg-red-500/30"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CONFIGURAR LEMBRETES */}
      {tab === "lembretes" && (
        <div className="grid lg:grid-cols-5 gap-5">
          <div className="lg:col-span-2 glass rounded-3xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Bell className="w-5 h-5 text-pink-300" />
              <h3 className="font-display font-bold text-lg">Configurar novo lembrete</h3>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-white/55 font-semibold block mb-1.5">
                  Vincular a uma atividade (opcional)
                </label>
                <select
                  value={remActivityId}
                  onChange={(e) => {
                    setRemActivityId(e.target.value);
                    const found = activities.find((a) => String(a.id) === e.target.value);
                    if (found && !remTitle) setRemTitle(`Revisar: ${found.title}`);
                  }}
                  className="w-full bg-[#151B3D] border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none"
                >
                  <option value="">Lembrete livre (sem vínculo)</option>
                  {pending.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title} ({formatDate(a.dueDate)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-white/55 font-semibold block mb-1.5">
                  Descrição do lembrete
                </label>
                <input
                  value={remTitle}
                  onChange={(e) => setRemTitle(e.target.value)}
                  placeholder="Ex.: Finalizar slides e revisar entrega"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none focus:border-violet-400 placeholder:text-white/35"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-white/55 font-semibold block mb-1.5">
                    Data e hora
                  </label>
                  <input
                    type="datetime-local"
                    value={remDateTime}
                    onChange={(e) => setRemDateTime(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-3 py-3 text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-white/55 font-semibold block mb-1.5">
                    Antecedência
                  </label>
                  <select
                    value={remLeadTime}
                    onChange={(e) => setRemLeadTime(e.target.value)}
                    className="w-full bg-[#151B3D] border border-white/10 rounded-2xl px-3 py-3 text-sm outline-none"
                  >
                    <option>48h antes</option>
                    <option>24h antes</option>
                    <option>2h antes</option>
                    <option>Na hora marcada</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs text-white/55 font-semibold block mb-1.5">
                  Canal de aviso
                </label>
                <select
                  value={remChannel}
                  onChange={(e) => setRemChannel(e.target.value as any)}
                  className="w-full bg-[#151B3D] border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none"
                >
                  <option value="app">Central de Notificações LUME</option>
                  <option value="both">LUME + WhatsApp (integração preparada)</option>
                  <option value="whatsapp_future">WhatsApp (integração preparada)</option>
                </select>
              </div>
              <button
                onClick={handleSaveReminder}
                className="w-full mt-2 py-3.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-500 font-bold text-sm hover:opacity-90 transition shadow-lg shadow-purple-500/25"
              >
                Salvar lembrete
              </button>
            </div>
          </div>

          <div className="lg:col-span-3 glass rounded-3xl p-6">
            <h3 className="font-display font-bold text-lg mb-4">
              Meus lembretes configurados ({reminders.length})
            </h3>
            <div className="space-y-3">
              {reminders.map((r) => (
                <div
                  key={r.id}
                  className={`flex items-center gap-3 rounded-2xl p-4 border transition ${
                    r.active
                      ? "bg-white/5 border-white/10"
                      : "bg-white/[0.02] border-white/5 opacity-55"
                  }`}
                >
                  <div className="w-10 h-10 rounded-2xl bg-pink-500/15 border border-pink-400/25 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-pink-300" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{r.title}</p>
                    <p className="text-xs text-white/50 mt-0.5">
                      {r.remindAt.replace("T", " às ")} • {r.leadTime}
                    </p>
                    <div className="flex gap-1.5 mt-1.5">
                      <Badge color="cyan">App LUME</Badge>
                      {r.channel !== "app" && <Badge color="emerald">WhatsApp (preparado)</Badge>}
                    </div>
                  </div>
                  <button
                    onClick={() => onToggleReminder(r)}
                    className={`w-11 h-6 rounded-full p-0.5 transition shrink-0 ${
                      r.active ? "bg-gradient-to-r from-violet-600 to-pink-500" : "bg-white/15"
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transition-transform ${
                        r.active ? "translate-x-5" : ""
                      }`}
                    />
                  </button>
                  <button
                    onClick={() => onDeleteReminder(r.id)}
                    className="w-9 h-9 rounded-full bg-white/5 hover:bg-red-500/20 hover:text-red-300 flex items-center justify-center shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {reminders.length === 0 && (
                <p className="text-center text-white/45 text-sm py-8">
                  Nenhum lembrete configurado ainda. Crie um ao lado para não perder nenhum prazo!
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
