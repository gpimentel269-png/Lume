"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCheck,
  Clock,
  FilePlus2,
  MessageCircle,
  Thermometer,
  X,
} from "lucide-react";
import {
  Activity,
  NotificationCategory,
  NotificationItem,
  Reminder,
  daysUntil,
  formatDate,
  getWeekBuckets,
} from "@/lib/data";
import { Badge } from "@/components/ui";

interface NotificationsDrawerProps {
  open: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  activities: Activity[];
  reminders: Reminder[];
  userRole: "student" | "teacher";
  userClassName: string;
  whatsappNumber: string;
  whatsappEnabled: boolean;
  onSaveWhatsapp: (num: string, enabled: boolean) => void;
  onMarkRead: (id: number) => void;
  onMarkAllRead: () => void;
  onOpenActivityById: (activityId: number) => void;
}

const CATEGORY_META: Record<
  NotificationCategory,
  { label: string; color: string; icon: any }
> = {
  prazo_proximo: { label: "Entregas próximas", color: "pink", icon: Clock },
  nova_atividade: { label: "Nova atividade", color: "violet", icon: FilePlus2 },
  alteracao_prazo: { label: "Alteração de prazo", color: "amber", icon: CalendarClock },
  lembrete: { label: "Lembrete", color: "cyan", icon: Bell },
  concentracao: { label: "Concentração", color: "red", icon: Thermometer },
};

export function NotificationsDrawer({
  open,
  onClose,
  notifications,
  activities,
  reminders,
  userRole,
  userClassName,
  whatsappNumber,
  whatsappEnabled,
  onSaveWhatsapp,
  onMarkRead,
  onMarkAllRead,
  onOpenActivityById,
}: NotificationsDrawerProps) {
  const [filter, setFilter] = useState<"todas" | NotificationCategory>("todas");
  const [showWhatsapp, setShowWhatsapp] = useState(false);
  const [phone, setPhone] = useState(whatsappNumber);
  const [waEnabled, setWaEnabled] = useState(whatsappEnabled);

  // Merge DB notifications with live computed deadline & high-concentration alerts
  const combined = useMemo<NotificationItem[]>(() => {
    const list: NotificationItem[] = [];

    // 1. Live upcoming / overdue deadline alerts
    const scoped =
      userRole === "student"
        ? activities.filter((a) => a.className === userClassName)
        : activities;

    scoped
      .filter((a) => a.status !== "concluida" && daysUntil(a.dueDate) <= 2)
      .slice(0, 5)
      .forEach((a) => {
        const d = daysUntil(a.dueDate);
        list.push({
          id: -1000 - a.id,
          category: "prazo_proximo",
          title:
            d < 0
              ? `Atividade atrasada: ${a.title}`
              : d === 0
              ? `Vence hoje: ${a.title}`
              : `Entrega em ${d} dia(s): ${a.title}`,
          message: `${a.discipline} (${a.className}) • Prazo: ${formatDate(a.dueDate)} • ${a.teacherName}`,
          targetRole: "all",
          className: a.className,
          activityId: a.id,
          read: false,
          createdAt: a.dueDate,
          synthetic: true,
        });
      });

    // 2. Live concentration alert if any upcoming week has >= 5 activities
    const highWeek = getWeekBuckets(scoped, 4).find((w) => w.level === "alta");
    if (highWeek) {
      list.push({
        id: -2000 - highWeek.index,
        category: "concentracao",
        title: `Alerta de concentração: ${highWeek.label} (${highWeek.count} entregas)`,
        message: `Disciplinas acumuladas entre ${highWeek.rangeLabel}: ${highWeek.disciplines.join(", ")}.`,
        targetRole: "all",
        className: userClassName,
        activityId: highWeek.activities[0]?.id ?? null,
        read: false,
        createdAt: new Date().toISOString(),
        synthetic: true,
      });
    }

    // 3. Active custom reminders (student)
    if (userRole === "student") {
      reminders
        .filter((r) => r.active)
        .slice(0, 3)
        .forEach((r) => {
          list.push({
            id: -3000 - r.id,
            category: "lembrete",
            title: r.title,
            message: `Lembrete ativo para ${r.remindAt.replace("T", " às ")} (${r.leadTime}).`,
            targetRole: "student",
            className: userClassName,
            activityId: r.activityId ?? null,
            read: true,
            createdAt: new Date().toISOString(),
            synthetic: true,
          });
        });
    }

    // 4. Persisted notifications from DB
    const persisted = notifications.filter(
      (n) =>
        (n.targetRole === "all" || n.targetRole === userRole) &&
        (userRole === "teacher" || n.className === userClassName)
    );

    return [...persisted, ...list];
  }, [activities, notifications, reminders, userClassName, userRole]);

  const filtered =
    filter === "todas" ? combined : combined.filter((n) => n.category === filter);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end"
      onClick={onClose}
    >
      <div
        className="bg-[#0D1330] border-l border-white/10 w-full max-w-md h-full flex flex-col animate-slideIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-600 to-pink-500 flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-extrabold text-base">Central de Notificações</h2>
              <p className="text-[11px] text-white/50">
                Prazos, novas atividades, lembretes e concentração
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Actions + Category Filter */}
        <div className="px-5 pt-4 pb-3 border-b border-white/10 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={onMarkAllRead}
              className="text-xs font-bold text-cyan-300 hover:text-cyan-200 flex items-center gap-1"
            >
              <CheckCheck className="w-4 h-4" /> Marcar todas como lidas
            </button>
            <button
              onClick={() => setShowWhatsapp(!showWhatsapp)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 border transition ${
                showWhatsapp
                  ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                  : "bg-white/5 border-white/10 text-white/70 hover:bg-white/10"
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-300" /> WhatsApp (Futuro)
            </button>
          </div>

          {showWhatsapp && (
            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/30 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-emerald-200 flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4" /> Integração futura com WhatsApp
                </p>
                <Badge color="amber" className="text-[9px] py-0.5">
                  Preparado
                </Badge>
              </div>
              <p className="text-[11px] text-white/65 leading-relaxed">
                Cadastre seu número e preferências agora. Assim que a API oficial do WhatsApp Business for conectada ao LUME, seus alertas serão enviados automaticamente.
              </p>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(71) 99999-0000"
                className="w-full bg-black/25 border border-white/15 rounded-xl px-3 py-2 text-xs outline-none focus:border-emerald-400 placeholder:text-white/35"
              />
              <label className="flex items-center justify-between text-xs text-white/80 cursor-pointer">
                <span>Receber alertas de prazos e concentração</span>
                <input
                  type="checkbox"
                  checked={waEnabled}
                  onChange={(e) => setWaEnabled(e.target.checked)}
                  className="accent-emerald-400 w-4 h-4"
                />
              </label>
              <button
                onClick={() => {
                  onSaveWhatsapp(phone, waEnabled);
                  setShowWhatsapp(false);
                }}
                className="w-full py-2 rounded-full bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-bold hover:bg-emerald-500/35"
              >
                Salvar preferência de WhatsApp
              </button>
            </div>
          )}

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              onClick={() => setFilter("todas")}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 transition ${
                filter === "todas"
                  ? "bg-gradient-to-r from-violet-600 to-pink-500"
                  : "bg-white/5 text-white/60 hover:bg-white/10"
              }`}
            >
              Todas ({combined.length})
            </button>
            {(Object.keys(CATEGORY_META) as NotificationCategory[]).map((cat) => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 transition ${
                  filter === cat
                    ? "bg-gradient-to-r from-violet-600 to-pink-500"
                    : "bg-white/5 text-white/60 hover:bg-white/10"
                }`}
              >
                {CATEGORY_META[cat].label}
              </button>
            ))}
          </div>
        </div>

        {/* Notification List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filtered.map((n) => {
            const meta = CATEGORY_META[n.category] ?? CATEGORY_META.lembrete;
            const Icon = meta.icon;
            return (
              <div
                key={n.id}
                onClick={() => {
                  if (!n.synthetic && !n.read) onMarkRead(n.id);
                  if (n.activityId) {
                    onOpenActivityById(n.activityId);
                    onClose();
                  }
                }}
                className={`rounded-2xl p-3.5 border transition cursor-pointer ${
                  n.read
                    ? "bg-white/[0.03] border-white/5 opacity-75 hover:opacity-100"
                    : "bg-white/[0.07] border-violet-400/30 hover:bg-white/10"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4 text-cyan-300" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <Badge color={meta.color} className="text-[9px] py-0.5 px-2">
                        {meta.label}
                      </Badge>
                      {!n.read && <span className="w-2 h-2 rounded-full bg-pink-400 shrink-0" />}
                    </div>
                    <p className="font-bold text-xs mt-1.5 leading-snug">{n.title}</p>
                    <p className="text-[11px] text-white/60 mt-1 leading-relaxed">{n.message}</p>
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="text-center py-12 text-white/45 text-xs">
              <AlertTriangle className="w-7 h-7 mx-auto mb-2 opacity-40" />
              Nenhuma notificação nesta categoria.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
