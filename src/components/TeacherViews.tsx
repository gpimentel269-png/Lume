"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Edit3,
  Eye,
  FileText,
  Info,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Activity,
  CLASSES_LIST,
  DISCIPLINES,
  STUDENTS_TEACHER,
  daysUntil,
  formatDate,
  formatDateFull,
  getConcentrationMeta,
  getWeekBuckets,
} from "@/lib/data";
import { Badge, ConcentrationBadge, PriorityBadge, TypeIcon } from "@/components/ui";

interface TeacherDashboardProps {
  teacherName: string;
  greeting: string;
  activities: Activity[];
  selectedClass: string;
  onSelectClass: (c: string) => void;
  onOpenNewActivity: () => void;
  onSelectActivity: (a: Activity) => void;
  onEditActivity: (a: Activity) => void;
  onDeleteActivity: (id: number) => void;
  onGoToCalendar: () => void;
  onGoToThermometer: () => void;
  onGoToClassList: () => void;
  onSwitchToStudentDemo: () => void;
}

export function TeacherDashboard({
  teacherName,
  greeting,
  activities,
  selectedClass,
  onSelectClass,
  onOpenNewActivity,
  onSelectActivity,
  onEditActivity,
  onDeleteActivity,
  onGoToCalendar,
  onGoToThermometer,
  onGoToClassList,
  onSwitchToStudentDemo,
}: TeacherDashboardProps) {
  const classActivities = useMemo(
    () =>
      activities
        .filter((a) => a.className === selectedClass)
        .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()),
    [activities, selectedClass]
  );

  const myActivities = classActivities.filter((a) => a.teacherName === teacherName);
  const otherDisciplineActivities = classActivities.filter(
    (a) => a.teacherName !== teacherName && a.status !== "concluida"
  );
  const buckets = useMemo(() => getWeekBuckets(classActivities, 5), [classActivities]);
  const highWeeks = buckets.filter((b) => b.level === "alta");
  const maxCount = Math.max(5, ...buckets.map((b) => b.count));

  return (
    <div className="space-y-6 animate-fadeUp">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-cyan-600/35 via-blue-600/25 to-violet-600/30 border border-cyan-400/25 rounded-[1.8rem] p-6 md:p-8 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-52 h-52 bg-cyan-400/15 rounded-full blur-3xl" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge color="cyan">Painel Docente SENAI</Badge>
              <Badge color="violet">Turma {selectedClass}</Badge>
            </div>
            <p className="text-white/70 text-sm mt-3">{greeting},</p>
            <h2 className="font-display font-extrabold text-2xl md:text-3xl mt-0.5">
              {teacherName}
            </h2>
            <p className="text-white/65 text-sm mt-2 max-w-xl">
              Consulte o calendário compartilhado da turma, veja os prazos de outras disciplinas e identifique semanas com maior concentração antes de cadastrar novas atividades.
            </p>
            <div className="flex flex-wrap gap-2.5 mt-5">
              <button
                onClick={onOpenNewActivity}
                className="px-5 py-2.5 rounded-full bg-white text-[#0A0F2E] text-sm font-bold hover:scale-[1.02] transition flex items-center gap-2 shadow-lg"
              >
                <Plus className="w-4 h-4" /> Cadastrar nova atividade
              </button>
              <button
                onClick={onGoToCalendar}
                className="px-5 py-2.5 rounded-full bg-white/15 border border-white/25 text-sm font-bold hover:bg-white/25 transition flex items-center gap-2"
              >
                <CalendarDays className="w-4 h-4" /> Calendário compartilhado
              </button>
              <button
                onClick={onSwitchToStudentDemo}
                className="px-4 py-2.5 rounded-full bg-violet-500/20 border border-violet-400/35 text-violet-200 text-xs font-bold hover:bg-violet-500/30 transition flex items-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" /> Testar visão do Estudante
              </button>
            </div>
          </div>

          <div className="shrink-0 bg-[#0A0F2E]/60 border border-white/15 rounded-2xl p-4 min-w-[200px]">
            <label className="text-[11px] font-bold uppercase tracking-wider text-white/50 block mb-2">
              Turma selecionada
            </label>
            <select
              value={selectedClass}
              onChange={(e) => onSelectClass(e.target.value)}
              className="w-full bg-[#151B3D] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm font-bold outline-none"
            >
              {CLASSES_LIST.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <p className="text-[11px] text-white/50 mt-2">
              {classActivities.length} atividades no calendário desta turma
            </p>
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Atividades da turma",
            value: classActivities.length,
            sub: `${myActivities.length} cadastradas por você`,
            icon: FileText,
            grad: "from-violet-600 to-purple-500",
          },
          {
            label: "Outras disciplinas",
            value: otherDisciplineActivities.length,
            sub: "prazos pendentes de colegas",
            icon: Eye,
            grad: "from-cyan-500 to-blue-500",
          },
          {
            label: "Semanas sobrecarregadas",
            value: highWeeks.length,
            sub: "5+ entregas na mesma semana",
            icon: AlertTriangle,
            grad: "from-pink-500 to-rose-500",
          },
          {
            label: "Alunos acompanhados",
            value: STUDENTS_TEACHER.filter((s) => s.className === selectedClass).length || 6,
            sub: `Turma ${selectedClass}`,
            icon: Users,
            grad: "from-emerald-500 to-teal-500",
          },
        ].map((c) => (
          <div key={c.label} className="glass rounded-3xl p-5">
            <div
              className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${c.grad} flex items-center justify-center mb-3`}
            >
              <c.icon className="w-5 h-5" />
            </div>
            <p className="font-display font-extrabold text-3xl">{c.value}</p>
            <p className="text-sm font-semibold mt-0.5">{c.label}</p>
            <p className="text-xs text-white/50">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Concentration Overview + Other Disciplines Deadlines */}
      <div className="grid lg:grid-cols-5 gap-5">
        {/* Concentration by week */}
        <div className="lg:col-span-3 glass rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display font-bold text-lg">
                Concentração de entregas — {selectedClass}
              </h3>
              <p className="text-xs text-white/50">
                Identificação visual das semanas mais cheias (todas as disciplinas)
              </p>
            </div>
            <button
              onClick={onGoToThermometer}
              className="text-xs font-bold text-cyan-300 flex items-center gap-1 hover:gap-2 transition-all"
            >
              Termômetro completo <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-5 gap-2.5 items-end h-44">
            {buckets.map((b) => {
              const meta = getConcentrationMeta(b.level);
              const pct = Math.max(14, Math.round((b.count / maxCount) * 100));
              return (
                <div
                  key={b.index}
                  className="flex flex-col items-center h-full justify-end bg-white/[0.03] rounded-2xl p-2 border border-white/5"
                >
                  <span className="font-display font-extrabold text-sm mb-1" style={{ color: meta.color }}>
                    {b.count}
                  </span>
                  <div className="w-full max-w-[48px] flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-xl transition-all"
                      style={{ height: `${pct}%`, background: meta.bar }}
                    />
                  </div>
                  <span className="text-[11px] font-bold mt-2 truncate max-w-full">{b.label}</span>
                  <span className="text-[10px] text-white/45">{b.rangeLabel}</span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 rounded-2xl bg-white/5 border border-white/10 p-3.5 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
            <p className="text-xs text-white/65 leading-relaxed">
              O LUME apenas destaca períodos de alta concentração para apoiar decisões pedagógicas — você mantém total autonomia para definir as datas das suas atividades.
            </p>
          </div>
        </div>

        {/* Prazos de outras disciplinas */}
        <div className="lg:col-span-2 glass rounded-3xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h3 className="font-display font-bold text-lg">Prazos de outras disciplinas</h3>
            <Badge color="cyan">{otherDisciplineActivities.length}</Badge>
          </div>
          <p className="text-xs text-white/50 mb-4">
            Entregas agendadas por outros docentes para {selectedClass}
          </p>
          <div className="space-y-2.5 flex-1 max-h-64 overflow-y-auto pr-1">
            {otherDisciplineActivities.map((a) => (
              <div
                key={a.id}
                onClick={() => onSelectActivity(a)}
                className="flex items-center gap-3 bg-white/5 hover:bg-white/10 rounded-2xl p-3 border border-white/5 cursor-pointer transition"
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    DISCIPLINES[a.discipline]?.dot || "bg-cyan-400"
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold truncate">
                    <TypeIcon type={a.type} /> {a.title}
                  </p>
                  <p className="text-[11px] text-white/50 truncate">
                    {a.discipline} • {a.teacherName}
                  </p>
                </div>
                <Badge color={daysUntil(a.dueDate) <= 2 ? "pink" : "cyan"}>
                  {formatDate(a.dueDate)}
                </Badge>
              </div>
            ))}
            {otherDisciplineActivities.length === 0 && (
              <p className="text-xs text-white/45 text-center py-8">
                Nenhum prazo pendente de outras disciplinas nesta turma.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Teacher Registered Activities + Students needing attention */}
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 glass rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display font-bold text-lg">Atividades cadastradas ({classActivities.length})</h3>
              <p className="text-xs text-white/50">Clique para inspecionar, editar prazos ou remover</p>
            </div>
            <button
              onClick={onOpenNewActivity}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-violet-600 to-pink-500 text-xs font-bold flex items-center gap-1.5 hover:opacity-90"
            >
              <Plus className="w-3.5 h-3.5" /> Adicionar
            </button>
          </div>
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {classActivities.map((a) => (
              <div
                key={a.id}
                className="flex items-center gap-3 bg-white/5 hover:bg-white/10 rounded-2xl p-3.5 border border-white/5 transition"
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    DISCIPLINES[a.discipline]?.dot || "bg-violet-400"
                  }`}
                />
                <div className="flex-1 min-w-0 cursor-pointer" onClick={() => onSelectActivity(a)}>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm truncate">
                      <TypeIcon type={a.type} /> {a.title}
                    </p>
                    {a.teacherName === teacherName && (
                      <Badge color="violet" className="py-0.5 px-2 text-[9px]">
                        Sua
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-white/50 mt-0.5">
                    {a.discipline} • {a.teacherName} • Publicada em {formatDate(a.publishDate)} • Entrega:{" "}
                    <b className="text-white/80">{formatDate(a.dueDate)}</b>
                  </p>
                </div>
                <button
                  onClick={() => onEditActivity(a)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-violet-500/30 flex items-center justify-center shrink-0"
                  title="Editar atividade"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onDeleteActivity(a.id)}
                  className="w-8 h-8 rounded-full bg-white/5 hover:bg-red-500/20 hover:text-red-300 flex items-center justify-center shrink-0"
                  title="Excluir atividade"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="glass rounded-3xl p-6 flex flex-col">
          <h3 className="font-display font-bold text-lg mb-1">Atenção na turma</h3>
          <p className="text-xs text-white/50 mb-4">Estudantes com maior carga de entregas</p>
          <div className="space-y-3 flex-1">
            {STUDENTS_TEACHER.filter((s) => s.thermometer >= 60).map((s) => (
              <div
                key={s.name}
                className="flex items-center gap-3 bg-white/5 rounded-2xl p-3.5 border border-white/5"
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center font-bold shrink-0"
                  style={{ background: s.avatar }}
                >
                  {s.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{s.name}</p>
                  <div className="h-1.5 rounded-full bg-white/10 mt-1.5 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-violet-500 to-pink-500 rounded-full"
                      style={{ width: `${s.progress}%` }}
                    />
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p
                    className="font-display font-extrabold text-sm"
                    style={{ color: s.thermometer > 80 ? "#EF4444" : "#EC4899" }}
                  >
                    {s.thermometer}°
                  </p>
                  <p className="text-[10px] text-white/45">{s.overdue} atrasos</p>
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={onGoToClassList}
            className="mt-4 w-full py-3 rounded-full bg-white/10 border border-white/15 text-xs font-bold hover:bg-white/15 transition"
          >
            Ver todos os estudantes
          </button>
        </div>
      </div>
    </div>
  );
}

interface TeacherActivitiesManagerProps {
  teacherName: string;
  activities: Activity[];
  selectedClass: string;
  onSelectClass: (c: string) => void;
  onOpenNewActivity: () => void;
  onSelectActivity: (a: Activity) => void;
  onEditActivity: (a: Activity) => void;
  onDeleteActivity: (id: number) => void;
}

export function TeacherActivitiesManager({
  teacherName,
  activities,
  selectedClass,
  onSelectClass,
  onOpenNewActivity,
  onSelectActivity,
  onEditActivity,
  onDeleteActivity,
}: TeacherActivitiesManagerProps) {
  const [scope, setScope] = useState<"todas" | "minhas" | "outras">("todas");
  const [search, setSearch] = useState("");

  const list = activities
    .filter((a) => {
      if (selectedClass !== "Todas" && a.className !== selectedClass) return false;
      if (scope === "minhas" && a.teacherName !== teacherName) return false;
      if (scope === "outras" && a.teacherName === teacherName) return false;
      if (
        search &&
        !a.title.toLowerCase().includes(search.toLowerCase()) &&
        !a.discipline.toLowerCase().includes(search.toLowerCase()) &&
        !a.teacherName.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

  return (
    <div className="space-y-5 animate-fadeUp">
      <div className="glass rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-extrabold text-xl">Atividades cadastradas</h2>
          <p className="text-xs text-white/55 mt-0.5">
            Gerencie suas entregas e consulte os prazos de outras disciplinas na mesma turma.
          </p>
        </div>
        <button
          onClick={onOpenNewActivity}
          className="px-5 py-3 rounded-full bg-gradient-to-r from-violet-600 to-pink-500 font-bold text-sm flex items-center gap-2 hover:opacity-90 shrink-0 shadow-lg shadow-purple-500/25"
        >
          <Plus className="w-4 h-4" /> Cadastrar atividade
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por título, disciplina ou professor..."
            className="w-full bg-white/5 border border-white/10 rounded-full pl-11 pr-4 py-3 text-sm outline-none focus:border-violet-400 placeholder:text-white/35"
          />
        </div>
        <select
          value={selectedClass}
          onChange={(e) => onSelectClass(e.target.value)}
          className="bg-[#151B3D] border border-white/10 rounded-full px-4 py-3 text-sm outline-none"
        >
          <option value="Todas">Todas as turmas</option>
          {CLASSES_LIST.map((c) => (
            <option key={c} value={c}>
              Turma {c}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: "todas" as const, label: "Todas as disciplinas" },
          { id: "minhas" as const, label: "Minhas atividades" },
          { id: "outras" as const, label: "Outras disciplinas" },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setScope(f.id)}
            className={`px-4 py-2 rounded-full text-sm font-bold transition ${
              scope === f.id
                ? "bg-gradient-to-r from-violet-600 to-pink-500"
                : "bg-white/5 border border-white/10 text-white/60 hover:bg-white/10"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {list.map((a) => (
          <div
            key={a.id}
            className="glass rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-white/10 transition"
          >
            <div
              className="flex-1 min-w-0 cursor-pointer"
              onClick={() => onSelectActivity(a)}
            >
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-base">
                  <TypeIcon type={a.type} /> {a.title}
                </span>
                <Badge color="slate">{a.className}</Badge>
                {a.teacherName === teacherName ? (
                  <Badge color="violet">Sua atividade</Badge>
                ) : (
                  <Badge color="cyan">Outra disciplina</Badge>
                )}
              </div>
              <p className="text-xs text-white/55 mt-1.5 flex flex-wrap gap-x-2 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      DISCIPLINES[a.discipline]?.dot || "bg-violet-400"
                    }`}
                  />
                  {a.discipline}
                </span>
                <span>• {a.teacherName}</span>
                <span>• Publicada: {formatDate(a.publishDate)}</span>
                <span className="text-white/85 font-semibold">
                  • Entrega: {formatDateFull(a.dueDate)}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <PriorityBadge p={a.priority} />
              <button
                onClick={() => onEditActivity(a)}
                className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-violet-500/30 text-xs font-bold flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" /> Editar
              </button>
              <button
                onClick={() => onDeleteActivity(a.id)}
                className="w-9 h-9 rounded-full bg-white/5 hover:bg-red-500/20 hover:text-red-300 flex items-center justify-center"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
        {list.length === 0 && (
          <div className="glass rounded-3xl p-10 text-center text-white/50 text-sm">
            Nenhuma atividade encontrada com esses filtros.
          </div>
        )}
      </div>
    </div>
  );
}
