"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Battery,
  CalendarDays,
  CheckCircle2,
  Info,
  Sparkles,
  Thermometer,
} from "lucide-react";
import {
  Activity,
  CLASSES_LIST,
  DISCIPLINES,
  daysUntil,
  formatDate,
  getConcentrationMeta,
  getCongestedWindows,
  getWeekBuckets,
} from "@/lib/data";
import { Badge, ConcentrationBadge, PriorityBadge, TypeIcon } from "@/components/ui";

interface ThermometerViewProps {
  activities: Activity[];
  isTeacher: boolean;
  defaultClassName: string;
  mood: string | null;
  energy: number;
  onSetMood: (m: string) => void;
  onSetEnergy: (e: number) => void;
  onSelectActivity: (a: Activity) => void;
  onGoToPlanning: () => void;
  onGoToAssistant: () => void;
}

export function ThermometerView({
  activities,
  isTeacher,
  defaultClassName,
  mood,
  energy,
  onSetMood,
  onSetEnergy,
  onSelectActivity,
  onGoToPlanning,
  onGoToAssistant,
}: ThermometerViewProps) {
  const [selectedClass, setSelectedClass] = useState(defaultClassName);
  const [selectedWeekIdx, setSelectedWeekIdx] = useState(0);

  const scopedActivities = useMemo(
    () => activities.filter((a) => a.className === selectedClass),
    [activities, selectedClass]
  );

  const buckets = useMemo(() => getWeekBuckets(scopedActivities, 5), [scopedActivities]);
  const activeBucket = buckets[selectedWeekIdx] ?? buckets[0];
  const activeMeta = getConcentrationMeta(activeBucket?.level || "baixa");

  const highWeeks = buckets.filter((b) => b.level === "alta");
  const mediumWeeks = buckets.filter((b) => b.level === "media");
  const lowWeeks = buckets.filter((b) => b.level === "baixa");
  const congestedClusters = useMemo(() => getCongestedWindows(scopedActivities), [scopedActivities]);

  const maxWeekCount = Math.max(6, ...buckets.map((b) => b.count));

  const pending = scopedActivities.filter((a) => a.status !== "concluida");
  const upcoming48 = pending.filter((a) => {
    const d = daysUntil(a.dueDate);
    return d >= 0 && d <= 2;
  });

  // Overall score 0-100 reflecting current + next week accumulation
  const overallScore = useMemo(() => {
    const w0 = buckets[0]?.count ?? 0;
    const w1 = buckets[1]?.count ?? 0;
    let score = Math.min(100, w0 * 12 + w1 * 6 + upcoming48.length * 8);
    if (!isTeacher) {
      if (mood === "estressado") score += 10;
      if (mood === "tranquilo") score -= 8;
    }
    return Math.max(8, Math.min(98, score));
  }, [buckets, upcoming48.length, isTeacher, mood]);

  const overallLevel = overallScore >= 68 ? "alta" : overallScore >= 38 ? "media" : "baixa";
  const overallMeta = getConcentrationMeta(overallLevel);

  return (
    <div className="space-y-5 animate-fadeUp">
      {/* Header strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass rounded-3xl p-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge color="cyan">Funcionalidade Principal LUME</Badge>
            <ConcentrationBadge level={overallLevel} />
          </div>
          <h2 className="font-display font-extrabold text-xl md:text-2xl mt-2">
            Termômetro de Acúmulo — Turma {selectedClass}
          </h2>
          <p className="text-xs md:text-sm text-white/55 mt-1">
            Visualize a concentração semanal de provas e trabalhos de todas as disciplinas para prevenir acúmulos antes que aconteçam.
          </p>
        </div>

        {isTeacher && (
          <div className="shrink-0">
            <label className="text-[11px] text-white/50 font-semibold block mb-1">Filtrar turma</label>
            <select
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                setSelectedWeekIdx(0);
              }}
              className="bg-[#151B3D] border border-white/15 rounded-full px-4 py-2.5 text-sm font-bold outline-none"
            >
              {CLASSES_LIST.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Concentration level indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-3xl p-5 bg-emerald-500/10 border border-emerald-400/25">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">Baixa concentração</span>
            <span className="w-3 h-3 rounded-full bg-emerald-400" />
          </div>
          <p className="font-display font-extrabold text-3xl mt-2">{lowWeeks.length} semana(s)</p>
          <p className="text-xs text-white/55 mt-1">0 a 2 entregas na semana • Ritmo leve</p>
        </div>
        <div className="rounded-3xl p-5 bg-amber-500/10 border border-amber-400/25">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">Média concentração</span>
            <span className="w-3 h-3 rounded-full bg-amber-400" />
          </div>
          <p className="font-display font-extrabold text-3xl mt-2">{mediumWeeks.length} semana(s)</p>
          <p className="text-xs text-white/55 mt-1">3 a 4 entregas na semana • Planeje com antecedência</p>
        </div>
        <div className="rounded-3xl p-5 bg-pink-500/10 border border-pink-400/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-pink-300 uppercase tracking-wider">Alta concentração</span>
            <span className="w-3 h-3 rounded-full bg-pink-400 animate-pulse" />
          </div>
          <p className="font-display font-extrabold text-3xl mt-2">{highWeeks.length} semana(s)</p>
          <p className="text-xs text-white/55 mt-1">5 ou mais entregas • Atenção redobrada</p>
        </div>
      </div>

      {/* Main chart + Gauge */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Gauge + Transparency banner */}
        <div className="glass rounded-3xl p-6 flex flex-col justify-between">
          <div className="text-center">
            <h3 className="font-display font-bold mb-1">Índice de Acúmulo Atual</h3>
            <p className="text-xs text-white/45">Baseado na semana atual + prazos em 48h</p>
            <div className="relative w-44 h-44 mx-auto my-5">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="11" />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke={overallMeta.color}
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeDasharray={`${(overallScore / 100) * 264} 264`}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <Thermometer className="w-6 h-6 mb-1" style={{ color: overallMeta.color }} />
                <span className="font-display font-extrabold text-4xl">{overallScore}°</span>
                <span className="font-bold text-xs mt-0.5" style={{ color: overallMeta.color }}>
                  {overallMeta.short} concentração
                </span>
              </div>
            </div>
            <p className="text-xs text-white/65 leading-relaxed">{overallMeta.description}</p>
          </div>

          <div className="mt-5 rounded-2xl bg-cyan-500/10 border border-cyan-400/25 p-3.5 flex items-start gap-2.5 text-left">
            <Info className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
            <p className="text-[11px] text-white/70 leading-relaxed">
              <b className="text-white">Visibilidade sem bloqueios:</b> o Termômetro sinaliza picos de entregas para apoiar o planejamento de alunos e docentes, sem impor limites automáticos aos professores.
            </p>
          </div>
        </div>

        {/* Interactive Weekly Concentration Chart */}
        <div className="lg:col-span-2 glass rounded-3xl p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="font-display font-bold text-lg">Concentração de atividades por semana</h3>
              <p className="text-xs text-white/50">
                Clique em uma barra para inspecionar os prazos e disciplinas da semana
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="flex items-center gap-1 text-emerald-300">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Baixa
              </span>
              <span className="flex items-center gap-1 text-amber-300">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Média
              </span>
              <span className="flex items-center gap-1 text-pink-300">
                <span className="w-2.5 h-2.5 rounded-full bg-pink-400" /> Alta
              </span>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-3 items-end h-52 px-1">
            {buckets.map((b) => {
              const meta = getConcentrationMeta(b.level);
              const pct = Math.max(12, Math.round((b.count / maxWeekCount) * 100));
              const isSelected = b.index === selectedWeekIdx;
              return (
                <button
                  key={b.index}
                  onClick={() => setSelectedWeekIdx(b.index)}
                  className={`flex flex-col items-center h-full justify-end rounded-2xl p-2 transition border ${
                    isSelected
                      ? "bg-white/10 border-violet-400/60"
                      : "bg-white/[0.02] border-transparent hover:bg-white/[0.06]"
                  }`}
                >
                  <span className="font-display font-extrabold text-sm mb-1" style={{ color: meta.color }}>
                    {b.count}
                  </span>
                  <div className="w-full max-w-[54px] flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-2xl transition-all duration-500 shadow-lg"
                      style={{
                        height: `${pct}%`,
                        background: meta.bar,
                      }}
                    />
                  </div>
                  <span className="text-[11px] font-bold mt-2 truncate max-w-full">{b.label}</span>
                  <span className="text-[10px] text-white/45">{b.rangeLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Selected week breakdown */}
          {activeBucket && (
            <div className="mt-5 pt-5 border-t border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-cyan-300" />
                  <h4 className="font-display font-bold text-sm">
                    {activeBucket.label} ({activeBucket.rangeLabel}) — {activeBucket.count} atividade(s)
                  </h4>
                </div>
                <ConcentrationBadge level={activeBucket.level} />
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5 max-h-48 overflow-y-auto pr-1">
                {activeBucket.activities.map((a) => (
                  <div
                    key={a.id}
                    onClick={() => onSelectActivity(a)}
                    className="flex items-center gap-3 bg-white/5 hover:bg-white/10 rounded-2xl p-3 border border-white/5 cursor-pointer transition"
                  >
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        DISCIPLINES[a.discipline]?.dot || "bg-violet-400"
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate">
                        <TypeIcon type={a.type} /> {a.title}
                      </p>
                      <p className="text-[11px] text-white/50 truncate">
                        {a.discipline} • {formatDate(a.dueDate)}
                      </p>
                    </div>
                    <PriorityBadge p={a.priority} />
                  </div>
                ))}
                {activeBucket.activities.length === 0 && (
                  <div className="sm:col-span-2 rounded-2xl bg-emerald-500/10 border border-emerald-400/20 p-4 text-center text-xs text-emerald-300 font-semibold">
                    Nenhuma entrega agendada para esta semana.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Congestion alerts + Actionable suggestions */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="glass rounded-3xl p-6">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-pink-300" />
            <h3 className="font-display font-bold text-lg">Alertas de períodos sobrecarregados</h3>
          </div>
          {highWeeks.length === 0 && congestedClusters.length === 0 ? (
            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/25 p-5 flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-300 shrink-0" />
              <div>
                <p className="font-bold text-sm text-emerald-200">Nenhum gargalo crítico detectado</p>
                <p className="text-xs text-white/60 mt-0.5">
                  Os prazos da turma {selectedClass} estão bem distribuídos nas próximas semanas.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {highWeeks.map((w) => (
                <div
                  key={w.index}
                  className="rounded-2xl bg-pink-500/10 border border-pink-400/30 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-sm text-pink-200">
                      {w.label} ({w.rangeLabel}) com {w.count} entregas
                    </p>
                    <Badge color="pink">Alta concentração</Badge>
                  </div>
                  <p className="text-xs text-white/65 mt-1.5">
                    Disciplinas concentradas: <b>{w.disciplines.join(", ")}</b>.
                  </p>
                </div>
              ))}
              {congestedClusters.map((c, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-amber-500/10 border border-amber-400/30 p-4"
                >
                  <p className="font-bold text-sm text-amber-200">
                    Janela apertada: {c.activities.length} entregas entre {formatDate(c.startDate)} e{" "}
                    {formatDate(c.endDate)}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {c.activities.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => onSelectActivity(a)}
                        className="text-[11px] bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded-full font-semibold transition"
                      >
                        {a.discipline}: {a.title.slice(0, 26)}...
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Suggestions + Student Check-in */}
        <div className="space-y-5">
          <div className="bg-gradient-to-br from-violet-600/25 to-pink-500/20 border border-violet-400/25 rounded-3xl p-6">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-5 h-5 text-cyan-300" />
              <h3 className="font-display font-bold text-lg">Sugestões de organização</h3>
            </div>
            <ul className="space-y-2.5 text-sm text-white/80">
              {highWeeks.length > 0 ? (
                <>
                  <li>
                    • <b>Antecipe entregas da {highWeeks[0].label}:</b> aproveite dias livres para concluir leituras e listas menores antes da prova.
                  </li>
                  <li>
                    • <b>Divida projetos grandes em microetapas:</b> faça 1 etapa de 45 min por dia em vez de deixar tudo para a véspera.
                  </li>
                  <li>
                    • <b>Ative lembretes com 48h de antecedência</b> para atividades de alta prioridade.
                  </li>
                </>
              ) : (
                <>
                  <li>
                    • <b>Aproveite a semana equilibrada:</b> adiante projetos que vencem na próxima semana.
                  </li>
                  <li>
                    • <b>Mantenha 1 bloco Pomodoro por dia</b> para manter seu ritmo leve e sem acúmulo.
                  </li>
                </>
              )}
            </ul>
            {!isTeacher && (
              <div className="flex flex-wrap gap-2 mt-4">
                <button
                  onClick={onGoToPlanning}
                  className="px-4 py-2.5 rounded-full bg-white text-[#0A0F2E] text-xs font-bold flex items-center gap-1.5 hover:scale-[1.02] transition"
                >
                  Dividir em etapas <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={onGoToAssistant}
                  className="px-4 py-2.5 rounded-full bg-white/15 border border-white/25 text-xs font-bold hover:bg-white/25 transition"
                >
                  Abrir Assistente LUME IA
                </button>
              </div>
            )}
          </div>

          {!isTeacher && (
            <div className="glass rounded-3xl p-5">
              <h3 className="font-display font-bold text-sm mb-1">Check-in emocional do estudante</h3>
              <p className="text-xs text-white/50 mb-3">
                Como você está se sentindo em relação à sua rotina hoje?
              </p>
              <div className="grid grid-cols-4 gap-2 mb-4">
                {[
                  { id: "tranquilo", label: "Tranquilo", icon: "😌" },
                  { id: "focado", label: "Focado", icon: "🎯" },
                  { id: "cansado", label: "Cansado", icon: "😴" },
                  { id: "estressado", label: "Sobrecarregado", icon: "😰" },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => onSetMood(m.id)}
                    className={`rounded-2xl p-2.5 border text-center transition ${
                      mood === m.id
                        ? "border-violet-400 bg-violet-500/20"
                        : "border-white/10 bg-white/5 hover:bg-white/10"
                    }`}
                  >
                    <span className="text-xl block">{m.icon}</span>
                    <span className="text-[11px] font-bold mt-1 block truncate">{m.label}</span>
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3">
                <Battery className="w-4 h-4 text-cyan-300 shrink-0" />
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={energy}
                  onChange={(e) => onSetEnergy(Number(e.target.value))}
                  className="flex-1 accent-violet-500"
                />
                <span className="font-display font-bold text-sm w-10 text-right">{energy}/10</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
