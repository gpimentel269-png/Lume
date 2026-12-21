"use client";

import React, { useState } from "react";
import {
  Bell,
  CalendarDays,
  Check,
  Edit3,
  ListChecks,
  Plus,
  Sparkles,
  Target,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  Activity,
  ActivityStep,
  DISCIPLINES,
  Priority,
  daysUntil,
  formatDateFull,
  suggestStepsForActivity,
} from "@/lib/data";
import { Badge, PriorityBadge, TypeIcon } from "@/components/ui";

interface ActivityDetailModalProps {
  activity: Activity;
  isTeacher: boolean;
  onClose: () => void;
  onToggleStatus: (a: Activity) => void;
  onChangePriority: (a: Activity, priority: Priority) => void;
  onEdit: (a: Activity) => void;
  onDelete: (id: number) => void;
  onAddStep: (activityId: number, title: string, dueDate?: string) => Promise<void>;
  onBulkAddSteps: (activityId: number, steps: { title: string; dueDate: string }[]) => Promise<void>;
  onToggleStep: (step: ActivityStep) => Promise<void>;
  onDeleteStep: (step: ActivityStep) => Promise<void>;
  onQuickReminder: (a: Activity) => void;
}

export function ActivityDetailModal({
  activity,
  isTeacher,
  onClose,
  onToggleStatus,
  onChangePriority,
  onEdit,
  onDelete,
  onAddStep,
  onBulkAddSteps,
  onToggleStep,
  onDeleteStep,
  onQuickReminder,
}: ActivityDetailModalProps) {
  const [newStep, setNewStep] = useState("");
  const steps = activity.steps ?? [];
  const doneSteps = steps.filter((s) => s.done).length;
  const stepPct = steps.length ? Math.round((doneSteps / steps.length) * 100) : 0;
  const d = daysUntil(activity.dueDate);

  const handleAddStep = async () => {
    if (!newStep.trim()) return;
    await onAddStep(activity.id, newStep.trim());
    setNewStep("");
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#0D1330] border border-white/10 rounded-t-[1.8rem] sm:rounded-[1.8rem] w-full max-w-xl p-6 animate-fadeUp max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge color="violet">
              <TypeIcon type={activity.type} /> {activity.type}
            </Badge>
            <PriorityBadge p={activity.priority} />
            <Badge color={activity.status === "concluida" ? "emerald" : "cyan"}>
              {activity.status === "concluida" ? "Concluída" : "Pendente"}
            </Badge>
            <Badge color="slate">
              <Users className="w-3 h-3" /> {activity.className}
            </Badge>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h2 className="font-display font-extrabold text-xl leading-snug">{activity.title}</h2>

        <div className="flex items-center flex-wrap gap-2 mt-3">
          <span
            className={`w-3 h-3 rounded-full ${DISCIPLINES[activity.discipline]?.dot || "bg-violet-400"}`}
          />
          <span className="font-semibold text-sm">{activity.discipline}</span>
          <span className="text-white/40">•</span>
          <span className="text-sm text-white/60">{activity.teacherName}</span>
        </div>

        <p className="text-sm text-white/70 leading-relaxed mt-4 bg-white/5 rounded-2xl p-4 border border-white/5">
          {activity.description}
        </p>

        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="bg-white/5 rounded-2xl p-3.5 border border-white/5">
            <p className="text-[11px] text-white/50 flex items-center gap-1">
              <CalendarDays className="w-3.5 h-3.5" /> Publicação
            </p>
            <p className="font-bold text-xs mt-1">{formatDateFull(activity.publishDate)}</p>
          </div>
          <div className="bg-white/5 rounded-2xl p-3.5 border border-white/5">
            <p className="text-[11px] text-white/50 flex items-center gap-1">
              <CalendarDays className="w-3.5 h-3.5 text-pink-300" /> Prazo
            </p>
            <p className="font-bold text-xs mt-1">{formatDateFull(activity.dueDate)}</p>
            <p
              className={`text-[11px] font-bold mt-0.5 ${
                d < 0 ? "text-red-300" : d <= 2 ? "text-pink-300" : "text-cyan-300"
              }`}
            >
              {d < 0 ? `${Math.abs(d)}d atrasada` : d === 0 ? "Vence hoje!" : `em ${d}d`}
            </p>
          </div>
          <div className="bg-white/5 rounded-2xl p-3.5 border border-white/5">
            <p className="text-[11px] text-white/50 flex items-center gap-1">
              <Target className="w-3.5 h-3.5 text-cyan-300" /> Valor
            </p>
            <p className="font-display font-extrabold text-lg mt-1">{activity.points} pts</p>
          </div>
        </div>

        {/* Quick priority organizer */}
        {!isTeacher && (
          <div className="mt-4 flex items-center justify-between gap-3 bg-white/[0.04] border border-white/10 rounded-2xl px-4 py-3">
            <span className="text-xs font-semibold text-white/65">Organizar prioridade:</span>
            <div className="flex gap-1.5">
              {(["alta", "media", "baixa"] as Priority[]).map((p) => (
                <button
                  key={p}
                  onClick={() => onChangePriority(activity, p)}
                  className={`px-3 py-1 rounded-full text-xs font-bold capitalize transition ${
                    activity.priority === p
                      ? "bg-gradient-to-r from-violet-600 to-pink-500 text-white"
                      : "bg-white/5 text-white/55 hover:bg-white/10"
                  }`}
                >
                  {p === "media" ? "Média" : p}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Etapas / Subtasks */}
        {!isTeacher && (
          <div className="mt-4 bg-white/[0.04] border border-white/10 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-violet-300" />
                <h3 className="font-display font-bold text-sm">Etapas da tarefa</h3>
                {steps.length > 0 && (
                  <span className="text-xs text-cyan-300 font-bold">
                    {doneSteps}/{steps.length} ({stepPct}%)
                  </span>
                )}
              </div>
              {steps.length === 0 && (
                <button
                  onClick={() => onBulkAddSteps(activity.id, suggestStepsForActivity(activity))}
                  className="text-xs font-bold text-cyan-300 hover:text-cyan-200 flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Sugerir etapas
                </button>
              )}
            </div>

            {steps.length > 0 && (
              <div className="h-2 rounded-full bg-white/10 overflow-hidden mb-3">
                <div
                  className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 rounded-full transition-all duration-500"
                  style={{ width: `${stepPct}%` }}
                />
              </div>
            )}

            <div className="space-y-2 max-h-44 overflow-y-auto">
              {steps.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-2.5 bg-white/5 rounded-xl px-3 py-2 text-xs"
                >
                  <button
                    onClick={() => onToggleStep(s)}
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                      s.done
                        ? "bg-emerald-500 border-emerald-500"
                        : "border-white/30 hover:border-violet-400"
                    }`}
                  >
                    {s.done && <Check className="w-3 h-3" />}
                  </button>
                  <span className={`flex-1 ${s.done ? "line-through text-white/45" : "text-white/90"}`}>
                    {s.title}
                  </span>
                  {s.dueDate && (
                    <span className="text-[10px] text-white/45 shrink-0">{s.dueDate.slice(5)}</span>
                  )}
                  <button
                    onClick={() => onDeleteStep(s)}
                    className="text-white/35 hover:text-red-300 transition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {steps.length === 0 && (
                <p className="text-xs text-white/45 py-1">
                  Divida esta atividade em etapas menores para combater a procrastinação.
                </p>
              )}
            </div>

            <div className="flex gap-2 mt-3">
              <input
                value={newStep}
                onChange={(e) => setNewStep(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddStep()}
                placeholder="Adicionar nova etapa..."
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs outline-none focus:border-violet-400 placeholder:text-white/35"
              />
              <button
                onClick={handleAddStep}
                disabled={!newStep.trim()}
                className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Etapa
              </button>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-wrap gap-2 mt-6">
          {!isTeacher ? (
            <>
              <button
                onClick={() => onToggleStatus(activity)}
                className={`flex-1 py-3.5 rounded-full font-bold text-sm transition ${
                  activity.status === "concluida"
                    ? "bg-white/10 border border-white/20 hover:bg-white/15"
                    : "bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-90"
                }`}
              >
                {activity.status === "concluida" ? "Marcar como pendente" : "Marcar como concluída"}
              </button>
              <button
                onClick={() => onQuickReminder(activity)}
                className="px-4 py-3.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 font-bold text-sm hover:bg-cyan-500/25 flex items-center gap-1.5"
                title="Criar lembrete para esta atividade"
              >
                <Bell className="w-4 h-4" /> Lembrete
              </button>
            </>
          ) : (
            <button
              onClick={() => onEdit(activity)}
              className="flex-1 py-3.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-500 font-bold text-sm hover:opacity-90 flex items-center justify-center gap-2"
            >
              <Edit3 className="w-4 h-4" /> Editar atividade / prazo
            </button>
          )}
          <button
            onClick={() => onDelete(activity.id)}
            className="px-5 py-3.5 rounded-full bg-red-500/15 border border-red-400/30 text-red-300 font-bold text-sm hover:bg-red-500/25 flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
