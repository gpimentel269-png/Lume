"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Bot,
  CalendarPlus,
  Check,
  CheckCircle2,
  Cpu,
  Flag,
  Info,
  ListChecks,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { Activity, DISCIPLINES, formatDate } from "@/lib/data";
import {
  AIStatusInfo,
  AcademicNoticeDraft,
  buildStepBreakdown,
  buildWeeklyOrganization,
  getLocalAssistantStatus,
  getNoticeWorkflowExamples,
  rankPriorities,
} from "@/lib/ai-assistant";
import { Badge, PriorityBadge, TypeIcon } from "@/components/ui";

interface LumeAssistantViewProps {
  activities: Activity[];
  studentName: string;
  studentClass: string;
  onApplyWeeklyPlan: (
    slots: {
      activityId: number;
      title: string;
      discipline: string;
      date: string;
      time: string;
      duration: number;
      type: string;
    }[]
  ) => Promise<void>;
  onConfirmSteps: (activityId: number, steps: { title: string; dueDate: string }[]) => Promise<void>;
  onConfirmNoticeActivity: (draft: AcademicNoticeDraft) => Promise<void>;
  onSelectActivity: (a: Activity) => void;
}

type ToolMode = "semana" | "prioridades" | "etapas" | "avisos";

interface ChatEntry {
  id: number;
  sender: "user" | "assistant";
  text: string;
  note?: string;
}

export function LumeAssistantView({
  activities,
  studentName,
  studentClass,
  onApplyWeeklyPlan,
  onConfirmSteps,
  onConfirmNoticeActivity,
  onSelectActivity,
}: LumeAssistantViewProps) {
  const [status, setStatus] = useState<AIStatusInfo>(getLocalAssistantStatus());
  const [tool, setTool] = useState<ToolMode>("semana");
  const [pending] = [useMemo(() => activities.filter((a) => a.status !== "concluida"), [activities])];
  const [selectedActId, setSelectedActId] = useState<number>(pending[0]?.id ?? 0);
  const [noticeDrafts, setNoticeDrafts] = useState<AcademicNoticeDraft[]>(() =>
    getNoticeWorkflowExamples()
  );
  const [appliedWeek, setAppliedWeek] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: 1,
      sender: "assistant",
      text: `Olá, ${studentName.split(" ")[0]}! Posso ajudar você a organizar a semana, priorizar prazos e dividir trabalhos grandes em etapas menores.`,
      note: "Operando com motor local de regras acadêmicas (integração com IA externa ainda não conectada).",
    },
  ]);

  useEffect(() => {
    fetch("/api/ai/status")
      .then((r) => r.json())
      .then((d) => {
        if (d && typeof d.configured === "boolean") setStatus(d);
      })
      .catch(() => {});
  }, []);

  const ranked = useMemo(() => rankPriorities(activities), [activities]);
  const weeklySlots = useMemo(() => buildWeeklyOrganization(activities), [activities]);
  const targetActivity = pending.find((a) => a.id === selectedActId) ?? pending[0] ?? null;
  const stepPreview = useMemo(
    () => (targetActivity ? buildStepBreakdown(targetActivity) : []),
    [targetActivity]
  );

  const runQuickPrompt = (promptText: string) => {
    const q = promptText.trim();
    if (!q) return;
    const lower = q.toLowerCase();
    let reply = "";

    if (lower.includes("prioridade") || lower.includes("primeiro") || lower.includes("urgente")) {
      const top = ranked.slice(0, 3);
      reply = top.length
        ? `Com base nos seus prazos reais, sua ordem de prioridade é:\n1) ${top[0].activity.title} (${top[0].reason})${
            top[1] ? `\n2) ${top[1].activity.title} (${top[1].reason})` : ""
          }${top[2] ? `\n3) ${top[2].activity.title} (${top[2].reason})` : ""}`
        : "Você não possui atividades pendentes no momento!";
      setTool("prioridades");
    } else if (lower.includes("semana") || lower.includes("organizar") || lower.includes("planej")) {
      reply = weeklySlots.length
        ? `Montei uma proposta com ${weeklySlots.length} blocos de foco distribuídos antes dos seus prazos. Revise no painel "Organizar semana" e confirme se quiser aplicar à sua agenda.`
        : "Sua semana está livre! Ótimo momento para revisar conteúdos passados.";
      setTool("semana");
    } else if (lower.includes("etapa") || lower.includes("divid") || lower.includes("grande")) {
      reply = targetActivity
        ? `Preparei ${stepPreview.length} microetapas sugeridas para "${targetActivity.title}". Você pode revisar e confirmar o salvamento no painel "Dividir em etapas".`
        : "Não há atividades pendentes para dividir em etapas.";
      setTool("etapas");
    } else if (lower.includes("aviso") || lower.includes("email") || lower.includes("ava")) {
      reply =
        "A leitura automática de avisos acadêmicos autorizados está arquiteturalmente preparada para integração futura com IA. Veja abaixo o fluxo obrigatório de confirmação antes de adicionar qualquer item ao calendário.";
      setTool("avisos");
    } else {
      reply = `Você tem ${pending.length} atividade(s) pendente(s) na turma ${studentClass}. Use os botões rápidos acima para organizar a semana, ranquear prioridades ou dividir um trabalho em etapas.`;
    }

    setMessages((prev) => [
      ...prev,
      { id: Date.now(), sender: "user", text: q },
      {
        id: Date.now() + 1,
        sender: "assistant",
        text: reply,
        note: "Resposta gerada por regras determinísticas locais sobre suas atividades salvas.",
      },
    ]);
    setInput("");
  };

  return (
    <div className="space-y-5 animate-fadeUp">
      {/* Status / Architecture Banner */}
      <div className="bg-gradient-to-r from-violet-600/30 via-purple-600/20 to-cyan-500/20 border border-violet-400/30 rounded-[1.8rem] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 via-pink-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-purple-500/30 shrink-0">
              <Bot className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display font-extrabold text-xl md:text-2xl">Assistente LUME IA</h2>
                <Badge color={status.configured ? "emerald" : "amber"}>
                  <Cpu className="w-3 h-3" />
                  {status.configured
                    ? `Conectado (${status.providerName})`
                    : "Modo Regras Locais • IA Externa Não Configurada"}
                </Badge>
              </div>
              <p className="text-xs md:text-sm text-white/70 mt-1.5 max-w-2xl leading-relaxed">
                {status.message}
              </p>
            </div>
          </div>

          <div className="bg-[#0A0F2E]/70 border border-white/10 rounded-2xl px-4 py-3 text-xs shrink-0 max-w-xs">
            <p className="font-bold text-cyan-300 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" /> Confirmação obrigatória
            </p>
            <p className="text-white/55 mt-1">
              Nenhuma atividade, etapa ou sessão é adicionada sem a sua aprovação explícita.
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Assistant Workspace */}
      <div className="grid lg:grid-cols-5 gap-5">
        {/* LEFT: Guided Interaction Panel */}
        <div className="lg:col-span-2 glass rounded-3xl p-5 flex flex-col max-h-[620px]">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-violet-300" />
            <h3 className="font-display font-bold text-sm">Assistente de Organização</h3>
          </div>

          <div className="flex flex-wrap gap-1.5 mb-3">
            {[
              "Organizar minha semana",
              "Quais minhas prioridades?",
              "Dividir trabalho em etapas",
              "Como funciona o leitor de avisos?",
            ].map((chip) => (
              <button
                key={chip}
                onClick={() => runQuickPrompt(chip)}
                className="px-3 py-1.5 rounded-full bg-white/5 hover:bg-violet-500/20 border border-white/10 text-[11px] font-semibold transition"
              >
                {chip}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1 my-2">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-2xl p-3.5 text-xs leading-relaxed whitespace-pre-line ${
                  m.sender === "user"
                    ? "bg-gradient-to-r from-violet-600/40 to-pink-500/30 border border-violet-400/30 ml-6"
                    : "bg-white/5 border border-white/10 mr-4"
                }`}
              >
                <p>{m.text}</p>
                {m.note && (
                  <p className="text-[10px] text-cyan-300/80 mt-2 pt-2 border-t border-white/10 flex items-center gap-1">
                    <Info className="w-3 h-3 shrink-0" /> {m.note}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="flex gap-2 mt-3 pt-3 border-t border-white/10">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && runQuickPrompt(input)}
              placeholder="Pergunte sobre prazos, semana ou etapas..."
              className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2.5 text-xs outline-none focus:border-violet-400 placeholder:text-white/35"
            />
            <button
              onClick={() => runQuickPrompt(input)}
              disabled={!input.trim()}
              className="w-10 h-10 rounded-full bg-gradient-to-r from-violet-600 to-pink-500 flex items-center justify-center disabled:opacity-40 hover:opacity-90 shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* RIGHT: Structured Organization Modules */}
        <div className="lg:col-span-3 space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "semana" as ToolMode, label: "Organizar semana", icon: CalendarPlus },
              { id: "prioridades" as ToolMode, label: "Identificar prioridades", icon: Flag },
              { id: "etapas" as ToolMode, label: "Dividir em etapas", icon: ListChecks },
              { id: "avisos" as ToolMode, label: "Avisos (Futuro IA)", icon: Mail },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTool(t.id)}
                className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition ${
                  tool === t.id
                    ? "bg-gradient-to-r from-violet-600 to-pink-500 shadow-lg shadow-purple-500/25"
                    : "bg-white/5 border border-white/10 text-white/65 hover:bg-white/10"
                }`}
              >
                <t.icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            ))}
          </div>

          {/* MODULE 1: ORGANIZAR SEMANA */}
          {tool === "semana" && (
            <div className="glass rounded-3xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="font-display font-bold text-lg">Sugestão para organizar sua semana</h3>
                  <p className="text-xs text-white/55">
                    Distribuímos blocos de estudo com base na urgência e tipo das suas entregas pendentes.
                  </p>
                </div>
                {weeklySlots.length > 0 && (
                  <button
                    onClick={async () => {
                      await onApplyWeeklyPlan(
                        weeklySlots.map((s) => ({
                          activityId: s.activityId,
                          title: s.title,
                          discipline: s.discipline,
                          date: s.date,
                          time: s.time,
                          duration: s.duration,
                          type: "Estudo",
                        }))
                      );
                      setAppliedWeek(true);
                    }}
                    className="px-4 py-2.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-xs font-bold flex items-center gap-1.5 hover:opacity-90 shrink-0"
                  >
                    <Check className="w-4 h-4" />{" "}
                    {appliedWeek ? "Aplicado ao Planejamento!" : "Confirmar e aplicar à agenda"}
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                {weeklySlots.map((slot, i) => (
                  <div
                    key={`${slot.activityId}-${i}`}
                    className="flex items-center gap-3 bg-white/5 rounded-2xl p-3.5 border border-white/5"
                  >
                    <div className="w-14 rounded-xl bg-violet-500/20 border border-violet-400/30 py-2 text-center shrink-0">
                      <p className="text-[10px] text-violet-200 font-bold uppercase">
                        {new Date(slot.date + "T12:00:00").toLocaleDateString("pt-BR", {
                          weekday: "short",
                        })}
                      </p>
                      <p className="font-display font-extrabold text-sm">{slot.time}</p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{slot.title}</p>
                      <p className="text-xs text-white/50 mt-0.5">
                        {slot.discipline} • {slot.duration} min • {slot.reason}
                      </p>
                    </div>
                  </div>
                ))}
                {weeklySlots.length === 0 && (
                  <p className="text-sm text-white/50 text-center py-6">
                    Sem atividades pendentes para organizar!
                  </p>
                )}
              </div>
            </div>
          )}

          {/* MODULE 2: IDENTIFICAR PRIORIDADES */}
          {tool === "prioridades" && (
            <div className="glass rounded-3xl p-6">
              <h3 className="font-display font-bold text-lg mb-1">Mapa inteligente de prioridades</h3>
              <p className="text-xs text-white/55 mb-4">
                Ordenado automaticamente por proximidade do prazo, peso avaliativo e prioridade cadastrada.
              </p>
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {ranked.map((item, idx) => (
                  <div
                    key={item.activity.id}
                    onClick={() => onSelectActivity(item.activity)}
                    className="flex items-center gap-3 bg-white/5 hover:bg-white/10 rounded-2xl p-3.5 border border-white/5 cursor-pointer transition"
                  >
                    <span className="font-display font-extrabold text-lg text-white/35 w-6 text-center shrink-0">
                      {idx + 1}
                    </span>
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        DISCIPLINES[item.activity.discipline]?.dot || "bg-violet-400"
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">
                        <TypeIcon type={item.activity.type} /> {item.activity.title}
                      </p>
                      <p className="text-xs text-white/50 mt-0.5">{item.reason}</p>
                    </div>
                    <Badge
                      color={
                        item.bucket === "Fazer primeiro"
                          ? "pink"
                          : item.bucket === "Agendar esta semana"
                          ? "amber"
                          : "emerald"
                      }
                    >
                      {item.bucket}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* MODULE 3: DIVIDIR EM ETAPAS */}
          {tool === "etapas" && (
            <div className="glass rounded-3xl p-6">
              <h3 className="font-display font-bold text-lg mb-1">Dividir atividade grande em etapas</h3>
              <p className="text-xs text-white/55 mb-4">
                Selecione uma atividade abaixo para gerar um roteiro de microetapas e confirmar o salvamento.
              </p>

              <select
                value={targetActivity?.id ?? ""}
                onChange={(e) => setSelectedActId(Number(e.target.value))}
                className="w-full bg-[#151B3D] border border-white/15 rounded-2xl px-4 py-3 text-sm outline-none mb-4"
              >
                {pending.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title} ({a.discipline} — {formatDate(a.dueDate)})
                  </option>
                ))}
              </select>

              {targetActivity && (
                <>
                  <div className="space-y-2 mb-4">
                    {stepPreview.map((s, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-3 bg-white/5 rounded-2xl p-3 border border-white/5 text-xs"
                      >
                        <span className="w-6 h-6 rounded-full bg-violet-500/25 text-violet-200 font-bold flex items-center justify-center shrink-0">
                          {i + 1}
                        </span>
                        <span className="flex-1 font-semibold">{s.title}</span>
                        <span className="text-cyan-300 font-bold shrink-0">
                          Meta: {new Date(s.dueDate + "T12:00:00").toLocaleDateString("pt-BR")}
                        </span>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => onConfirmSteps(targetActivity.id, stepPreview)}
                    className="w-full py-3.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-500 font-bold text-sm hover:opacity-90 transition flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Confirmar e adicionar etapas à atividade
                  </button>
                </>
              )}
            </div>
          )}

          {/* MODULE 4: FUTURA INTEGRAÇÃO DE AVISOS ACADÊMICOS AUTORIZADOS */}
          {tool === "avisos" && (
            <div className="glass rounded-3xl p-6 space-y-4">
              <div className="rounded-2xl bg-amber-500/10 border border-amber-400/30 p-4 flex items-start gap-3">
                <Info className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <p className="font-bold text-amber-200">
                    Estrutura preparada para futura integração com IA (não conectada no momento)
                  </p>
                  <p className="text-white/70 mt-1">
                    Quando conectada a um provedor de IA autorizado, esta camada interpretará comunicados oficiais (AVA SENAI / e-mail institucional) e proporá eventos para o calendário —{" "}
                    <b className="text-white">sempre solicitando confirmação do usuário antes de salvar</b>. Abaixo você pode testar o fluxo de aprovação com rascunhos demonstrativos.
                  </p>
                </div>
              </div>

              {noticeDrafts.length === 0 ? (
                <div className="rounded-2xl bg-white/5 border border-white/10 p-6 text-center">
                  <p className="text-sm font-bold text-emerald-300">Todos os rascunhos foram revisados!</p>
                  <button
                    onClick={() => setNoticeDrafts(getNoticeWorkflowExamples())}
                    className="mt-3 px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-bold"
                  >
                    Recarregar exemplos do fluxo
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {noticeDrafts.map((draft) => (
                    <div
                      key={draft.draftId}
                      className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <Badge color="cyan">{draft.source}</Badge>
                        <Badge color="amber">Aguardando confirmação do usuário</Badge>
                      </div>
                      <p className="text-xs text-white/60 italic bg-black/25 rounded-xl p-3 border border-white/5">
                        &ldquo;{draft.rawNotice}&rdquo;
                      </p>
                      <div className="rounded-xl bg-violet-500/10 border border-violet-400/25 p-3 text-xs">
                        <p className="text-[10px] uppercase tracking-wider font-bold text-violet-300 mb-1">
                          Atividade sugerida para o calendário
                        </p>
                        <p className="font-bold text-sm text-white">{draft.suggestedTitle}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-1.5 text-white/70">
                          <span>{draft.suggestedDiscipline}</span>
                          <span>•</span>
                          <span>{draft.suggestedClassName}</span>
                          <span>•</span>
                          <span>Entrega: {formatDate(draft.suggestedDueDate)}</span>
                          <PriorityBadge p={draft.suggestedPriority} />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={async () => {
                            await onConfirmNoticeActivity(draft);
                            setNoticeDrafts((prev) =>
                              prev.filter((x) => x.draftId !== draft.draftId)
                            );
                          }}
                          className="flex-1 py-2.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-xs font-bold flex items-center justify-center gap-1.5 hover:opacity-90"
                        >
                          <Check className="w-3.5 h-3.5" /> Confirmar e adicionar ao calendário
                        </button>
                        <button
                          onClick={() =>
                            setNoticeDrafts((prev) =>
                              prev.filter((x) => x.draftId !== draft.draftId)
                            )
                          }
                          className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-red-500/20 hover:text-red-300 text-xs font-bold flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" /> Descartar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
