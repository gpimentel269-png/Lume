"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, CalendarDays, CheckCircle2, Eye, Info, X } from "lucide-react";
import {
  Activity,
  CLASSES_LIST,
  DISCIPLINES,
  DISCIPLINE_LIST,
  addDays,
  classifyConcentration,
  formatDate,
  getConcentrationMeta,
  getMonday,
  toISODate,
} from "@/lib/data";
import { Badge, ConcentrationBadge, TypeIcon } from "@/components/ui";

interface ActivityFormModalProps {
  existingActivities: Activity[];
  editing?: Activity | null;
  defaultTeacherName: string;
  defaultClassName?: string;
  isTeacher: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    id?: number;
    title: string;
    description: string;
    discipline: string;
    className: string;
    teacherName: string;
    publishDate: string;
    dueDate: string;
    type: string;
    priority: string;
    points: number;
  }) => Promise<void> | void;
}

export function ActivityFormModal({
  existingActivities,
  editing,
  defaultTeacherName,
  defaultClassName = "2º Ano A",
  isTeacher,
  onClose,
  onSubmit,
}: ActivityFormModalProps) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [discipline, setDiscipline] = useState(editing?.discipline ?? DISCIPLINE_LIST[0]);
  const [className, setClassName] = useState(editing?.className ?? defaultClassName);
  const [type, setType] = useState<string>(editing?.type ?? "trabalho");
  const [priority, setPriority] = useState<string>(editing?.priority ?? "media");
  const [publishDate, setPublishDate] = useState(
    editing?.publishDate ? toISODate(new Date(editing.publishDate)) : toISODate(new Date())
  );
  const [dueDate, setDueDate] = useState(
    editing?.dueDate ? toISODate(new Date(editing.dueDate)) : toISODate(addDays(new Date(), 4))
  );
  const [points, setPoints] = useState(editing?.points ?? 10);
  const [saving, setSaving] = useState(false);

  // Live consultation of existing deadlines in the chosen class around the chosen dueDate
  const consultation = useMemo(() => {
    const chosen = new Date(dueDate + "T12:00:00");
    const mon = getMonday(chosen);
    const sun = addDays(mon, 6);
    const weekStartIso = toISODate(mon);
    const weekEndIso = toISODate(sun);

    const nearbyStartIso = toISODate(addDays(chosen, -5));
    const nearbyEndIso = toISODate(addDays(chosen, 5));

    const classActs = existingActivities.filter(
      (a) => a.className === className && a.id !== editing?.id
    );

    const sameWeekActs = classActs.filter((a) => {
      const iso = toISODate(new Date(a.dueDate));
      return iso >= weekStartIso && iso <= weekEndIso;
    });

    const nearbyActs = classActs
      .filter((a) => {
        const iso = toISODate(new Date(a.dueDate));
        return iso >= nearbyStartIso && iso <= nearbyEndIso;
      })
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

    const sameDayActs = classActs.filter((a) => toISODate(new Date(a.dueDate)) === dueDate);
    const projectedWeekCount = sameWeekActs.length + 1;
    const projectedLevel = classifyConcentration(projectedWeekCount);
    const otherDisciplinesCount = sameWeekActs.filter((a) => a.discipline !== discipline).length;

    return {
      weekStartLabel: mon.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
      weekEndLabel: sun.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
      sameWeekActs,
      nearbyActs,
      sameDayActs,
      projectedWeekCount,
      projectedLevel,
      otherDisciplinesCount,
    };
  }, [existingActivities, className, dueDate, discipline, editing?.id]);

  const projectedMeta = getConcentrationMeta(consultation.projectedLevel);

  const handleSave = async () => {
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      await onSubmit({
        id: editing?.id,
        title: title.trim(),
        description: description.trim() || "Sem descrição adicional.",
        discipline,
        className,
        teacherName: editing?.teacherName ?? defaultTeacherName,
        publishDate: new Date(publishDate + "T09:00:00").toISOString(),
        dueDate: new Date(dueDate + "T23:00:00").toISOString(),
        type,
        priority,
        points: Number(points) || 10,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#0D1330] border border-white/10 rounded-t-[1.8rem] sm:rounded-[1.8rem] w-full max-w-4xl p-6 animate-fadeUp max-h-[94vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display font-extrabold text-xl">
              {editing ? "Editar atividade" : isTeacher ? "Cadastrar nova atividade" : "Nova atividade pessoal"}
            </h2>
            <p className="text-xs text-white/50 mt-0.5">
              {isTeacher
                ? "Ao salvar, a atividade entra automaticamente no calendário compartilhado e na lista dos estudantes da turma."
                : "Adicione uma atividade ao seu calendário e organize seus prazos."}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid lg:grid-cols-5 gap-6">
          {/* LEFT: Form fields */}
          <div className="lg:col-span-3 space-y-3.5">
            <div>
              <label className="text-xs text-white/55 font-semibold block mb-1.5">Nome da atividade *</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Projeto Prático de Consultas SQL"
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none focus:border-violet-400 placeholder:text-white/35"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-white/55 font-semibold block mb-1.5">Disciplina</label>
                <select
                  value={discipline}
                  onChange={(e) => setDiscipline(e.target.value)}
                  className="w-full bg-[#151B3D] border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none focus:border-violet-400"
                >
                  {DISCIPLINE_LIST.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-white/55 font-semibold block mb-1.5">Turma</label>
                <select
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="w-full bg-[#151B3D] border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none focus:border-violet-400"
                >
                  {CLASSES_LIST.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs text-white/55 font-semibold block mb-1.5">Descrição e orientações</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva o objetivo, formato de entrega, critérios de avaliação..."
                rows={3}
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none focus:border-violet-400 placeholder:text-white/35 resize-none"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-white/55 font-semibold block mb-1.5">Data de publicação</label>
                <input
                  type="date"
                  value={publishDate}
                  onChange={(e) => setPublishDate(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none focus:border-violet-400"
                />
              </div>
              <div>
                <label className="text-xs text-white/55 font-semibold block mb-1.5">Prazo de entrega *</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-white/55 font-semibold block mb-1.5">Tipo</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full bg-[#151B3D] border border-white/10 rounded-2xl px-3 py-3 text-sm outline-none"
                >
                  <option value="trabalho">📄 Trabalho</option>
                  <option value="prova">📝 Prova</option>
                  <option value="exercicio">✏️ Exercício</option>
                  <option value="projeto">🚀 Projeto</option>
                  <option value="leitura">📚 Leitura</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-white/55 font-semibold block mb-1.5">Prioridade</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full bg-[#151B3D] border border-white/10 rounded-2xl px-3 py-3 text-sm outline-none"
                >
                  <option value="alta">Alta</option>
                  <option value="media">Média</option>
                  <option value="baixa">Baixa</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-white/55 font-semibold block mb-1.5">Pontos</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={points}
                  onChange={(e) => setPoints(Number(e.target.value))}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-3 py-3 text-sm outline-none"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-3.5 rounded-full bg-white/5 border border-white/10 text-sm font-bold hover:bg-white/10"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!title.trim() || saving}
                onClick={handleSave}
                className="flex-1 py-3.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-500 font-bold text-sm disabled:opacity-40 hover:opacity-90 transition shadow-lg shadow-purple-500/25"
              >
                {saving
                  ? "Salvando..."
                  : editing
                  ? "Salvar alterações"
                  : "Publicar atividade para a turma"}
              </button>
            </div>
          </div>

          {/* RIGHT: Live Deadline Consultation Panel */}
          <div className="lg:col-span-2 bg-white/[0.04] border border-white/10 rounded-3xl p-4 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-cyan-300" />
                <h3 className="font-display font-bold text-sm">Prazos existentes • {className}</h3>
              </div>
              <ConcentrationBadge level={consultation.projectedLevel} />
            </div>

            <div
              className="rounded-2xl p-3.5 border mb-3"
              style={{
                background: `${projectedMeta.color}14`,
                borderColor: `${projectedMeta.color}40`,
              }}
            >
              <div className="flex items-start gap-2">
                {consultation.projectedLevel === "alta" ? (
                  <AlertTriangle className="w-4 h-4 text-pink-300 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                )}
                <div className="text-xs leading-relaxed">
                  <p className="font-bold text-white">
                    Semana {consultation.weekStartLabel} – {consultation.weekEndLabel}:{" "}
                    <span style={{ color: projectedMeta.color }}>
                      {consultation.projectedWeekCount} entrega(s) com esta atividade
                    </span>
                  </p>
                  <p className="text-white/65 mt-1">
                    {consultation.sameDayActs.length > 0
                      ? `Há ${consultation.sameDayActs.length} atividade(s) exatamente no mesmo dia.`
                      : "Nenhuma outra entrega no mesmo dia."}
                    {consultation.otherDisciplinesCount > 0 &&
                      ` (${consultation.otherDisciplinesCount} de outras disciplinas na semana).`}
                  </p>
                </div>
              </div>
            </div>

            <p className="text-[11px] font-bold uppercase tracking-wider text-white/45 mb-2 flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5" /> Entregas próximas (±5 dias)
            </p>

            <div className="space-y-2 flex-1 max-h-60 overflow-y-auto pr-1">
              {consultation.nearbyActs.map((a) => {
                const isSameDay = toISODate(new Date(a.dueDate)) === dueDate;
                const isOtherDisc = a.discipline !== discipline;
                return (
                  <div
                    key={a.id}
                    className={`rounded-2xl p-3 border text-xs ${
                      isSameDay
                        ? "bg-pink-500/15 border-pink-400/35"
                        : "bg-white/5 border-white/5"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold truncate">
                        <TypeIcon type={a.type} /> {a.title}
                      </span>
                      <span className="text-[10px] font-bold text-cyan-300 shrink-0">
                        {formatDate(a.dueDate)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-1.5 text-[11px] text-white/55">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          DISCIPLINES[a.discipline]?.dot || "bg-violet-400"
                        }`}
                      />
                      <span className="truncate">{a.discipline}</span>
                      {isOtherDisc && <Badge color="cyan" className="py-0.5 px-2 text-[9px]">Outra disciplina</Badge>}
                    </div>
                    <p className="text-[10px] text-white/40 mt-1">{a.teacherName}</p>
                  </div>
                );
              })}
              {consultation.nearbyActs.length === 0 && (
                <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/20 p-4 text-center">
                  <p className="text-xs font-semibold text-emerald-300">
                    Período livre de conflitos!
                  </p>
                  <p className="text-[11px] text-white/55 mt-1">
                    Nenhuma outra atividade cadastrada para {className} nos 5 dias anteriores ou posteriores.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-3 pt-3 border-t border-white/10 flex items-start gap-2 text-[11px] text-white/50">
              <Info className="w-3.5 h-3.5 text-cyan-300 shrink-0 mt-0.5" />
              <span>
                Indicador apenas informativo: o LUME dá visibilidade sobre prazos de outras disciplinas sem impor bloqueios automáticos aos professores.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
