"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Award,
  Bell,
  Bot,
  Brain,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  LayoutDashboard,
  ListChecks,
  ListTodo,
  LogOut,
  MessageCircle,
  Moon,
  Plus,
  Search,
  Sparkles,
  Thermometer,
  Trash2,
  TrendingUp,
  User,
  Users,
  X,
} from "lucide-react";
import {
  ACHIEVEMENTS,
  Activity,
  ActivityStep,
  CLASSES_LIST,
  DISCIPLINES,
  DISCIPLINE_LIST,
  NotificationItem,
  Priority,
  Reminder,
  STUDENTS_TEACHER,
  StudyPlan,
  UserProfile,
  addDays,
  daysUntil,
  formatDate,
  formatDateFull,
  getConcentrationMeta,
  getMonday,
  getWeekBuckets,
  seedActivities,
  seedPlans,
  seedReminders,
  toISODate,
} from "@/lib/data";
import { AcademicNoticeDraft } from "@/lib/ai-assistant";
import { Badge, ConcentrationBadge, Logo, PriorityBadge, TypeIcon } from "@/components/ui";
import { LandingAuth } from "@/components/LandingAuth";
import { ActivityFormModal } from "@/components/ActivityFormModal";
import { ActivityDetailModal } from "@/components/ActivityDetailModal";
import { SmartPlanningView } from "@/components/SmartPlanningView";
import { ThermometerView } from "@/components/ThermometerView";
import { TeacherActivitiesManager, TeacherDashboard } from "@/components/TeacherViews";
import { LumeAssistantView } from "@/components/LumeAssistantView";
import { NotificationsDrawer } from "@/components/NotificationsDrawer";
import { SourceDownload } from "@/components/SourceDownload";
import { SiteQr } from "@/components/SiteQr";

type View =
  | "inicio"
  | "calendario"
  | "tarefas"
  | "planejamento"
  | "termometro"
  | "assistente"
  | "perfil";

const STUDENT_USER: UserProfile = {
  name: "Ana Clara Mendes",
  email: "ana.mendes@senai.edu.br",
  role: "student",
  course: "Desenvolvimento de Sistemas",
  className: "2º Ano A",
  avatarColor: "#8B5CF6",
  whatsappNumber: "",
  whatsappEnabled: false,
};

const TEACHER_USER: UserProfile = {
  name: "Prof. Ricardo Almeida",
  email: "ricardo.almeida@senai.edu.br",
  role: "teacher",
  course: "Banco de Dados & Redes",
  className: "2º Ano A",
  avatarColor: "#22D3EE",
  whatsappNumber: "",
  whatsappEnabled: false,
};

export default function Home() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [view, setView] = useState<View>("inicio");
  const [activities, setActivities] = useState<Activity[]>(() => seedActivities());
  const [plans, setPlans] = useState<StudyPlan[]>(() => seedPlans());
  const [reminders, setReminders] = useState<Reminder[]>(() => seedReminders());
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [selectedActivityId, setSelectedActivityId] = useState<number | null>(null);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [showActivityForm, setShowActivityForm] = useState(false);
  const [showNewPlan, setShowNewPlan] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [toast, setToast] = useState("");

  // Calendar & Filters
  const [teacherClass, setTeacherClass] = useState("2º Ano A");
  const [calendarMode, setCalendarMode] = useState<"month" | "week">("month");
  const [calCursor, setCalCursor] = useState(() => new Date());
  const [calDisciplineFilter, setCalDisciplineFilter] = useState("Todas");
  const [selectedDay, setSelectedDay] = useState<string>(() => toISODate(new Date()));
  const [taskFilter, setTaskFilter] = useState("todas");
  const [taskSearch, setTaskSearch] = useState("");
  const [taskSort, setTaskSort] = useState("prazo");

  // Preferences & check-in
  const [mood, setMood] = useState<string | null>(null);
  const [energy, setEnergy] = useState(7);
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [whatsappEnabled, setWhatsappEnabled] = useState(false);

  // Pomodoro timer
  const [pomoSec, setPomoSec] = useState(25 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);
  const pomoRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }, []);

  const refreshAllData = useCallback(async () => {
    try {
      const [actRes, planRes, remRes, notifRes] = await Promise.all([
        fetch("/api/activities", { cache: "no-store" }),
        fetch("/api/plans", { cache: "no-store" }),
        fetch("/api/reminders", { cache: "no-store" }),
        fetch("/api/notifications", { cache: "no-store" }),
      ]);
      const [actData, planData, remData, notifData] = await Promise.all([
        actRes.json(),
        planRes.json(),
        remRes.json(),
        notifRes.json(),
      ]);
      if (Array.isArray(actData) && actData.length) setActivities(actData);
      if (Array.isArray(planData)) setPlans(planData);
      if (Array.isArray(remData)) setReminders(remData);
      if (Array.isArray(notifData)) setNotifications(notifData);
    } catch {
      // Keep current state fallback if network hiccups
    }
  }, []);

  useEffect(() => {
    refreshAllData();
  }, [refreshAllData]);

  useEffect(() => {
    if (pomoRunning) {
      pomoRef.current = setInterval(
        () =>
          setPomoSec((s) => {
            if (s <= 1) {
              setPomoRunning(false);
              return 25 * 60;
            }
            return s - 1;
          }),
        1000
      );
    } else if (pomoRef.current) {
      clearInterval(pomoRef.current);
    }
    return () => {
      if (pomoRef.current) clearInterval(pomoRef.current);
    };
  }, [pomoRunning]);

  const selectedActivity = useMemo(
    () => activities.find((a) => a.id === selectedActivityId) ?? null,
    [activities, selectedActivityId]
  );

  // Scoped activities based on logged-in profile (Student sees their class; Teacher sees selected class or all)
  const studentScopedActivities = useMemo(() => {
    if (!user || user.role === "teacher") return activities;
    return activities.filter((a) => a.className === user.className);
  }, [activities, user]);

  const pending = useMemo(
    () => studentScopedActivities.filter((a) => a.status === "pendente"),
    [studentScopedActivities]
  );
  const done = useMemo(
    () => studentScopedActivities.filter((a) => a.status === "concluida"),
    [studentScopedActivities]
  );
  const overdue = useMemo(() => pending.filter((a) => daysUntil(a.dueDate) < 0), [pending]);
  const upcoming48 = useMemo(
    () =>
      pending.filter((a) => {
        const d = daysUntil(a.dueDate);
        return d >= 0 && d <= 2;
      }),
    [pending]
  );
  const progress = studentScopedActivities.length
    ? Math.round((done.length / studentScopedActivities.length) * 100)
    : 0;

  const currentClassForThermometer =
    user?.role === "teacher" ? teacherClass : user?.className ?? "2º Ano A";

  const sidebarWeekBuckets = useMemo(
    () =>
      getWeekBuckets(
        activities.filter((a) => a.className === currentClassForThermometer),
        4
      ),
    [activities, currentClassForThermometer]
  );
  const currentWeekBucket = sidebarWeekBuckets[0];
  const currentWeekMeta = getConcentrationMeta(currentWeekBucket?.level ?? "baixa");

  const unreadNotificationsCount = useMemo(() => {
    if (!user) return 0;
    const dbUnread = notifications.filter(
      (n) =>
        !n.read &&
        (n.targetRole === "all" || n.targetRole === user.role) &&
        (user.role === "teacher" || n.className === user.className)
    ).length;
    return dbUnread + upcoming48.length;
  }, [notifications, upcoming48.length, user]);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Bom dia";
    if (h < 18) return "Boa tarde";
    return "Boa noite";
  };

  // ---------- AUTH HANDLERS ----------
  const handleLogin = async (
    role: "student" | "teacher",
    name?: string,
    email?: string,
    course?: string,
    className?: string
  ) => {
    const base = role === "student" ? STUDENT_USER : TEACHER_USER;
    setUser({
      ...base,
      name: name || base.name,
      email: email || base.email,
      course: course || base.course,
      className: className || base.className,
    });
    if (role === "teacher") setTeacherClass(className || "2º Ano A");
    setView("inicio");
    await refreshAllData();
    showToast(`Bem-vindo(a), ${(name || base.name).split(" ")[0]}!`);
  };

  const handleQuickSwitchRole = async () => {
    if (!user) return;
    const nextRole = user.role === "student" ? "teacher" : "student";
    await handleLogin(nextRole);
  };

  // ---------- ACTIVITY CRUD ----------
  const handleSaveActivity = async (payload: {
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
  }) => {
    if (payload.id) {
      const res = await fetch("/api/activities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const updated = await res.json();
      setActivities((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setEditingActivity(null);
      setShowActivityForm(false);
      await refreshAllData();
      showToast("Atividade atualizada e sincronizada com a turma!");
    } else {
      const res = await fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const created = await res.json();
      setActivities((prev) => [...prev, created]);
      setShowActivityForm(false);
      await refreshAllData();
      showToast(
        `Atividade publicada para ${payload.className}! Já disponível na visão do estudante.`
      );
    }
  };

  const handleToggleActivityStatus = async (a: Activity) => {
    const newStatus = a.status === "concluida" ? "pendente" : "concluida";
    setActivities((prev) =>
      prev.map((x) => (x.id === a.id ? { ...x, status: newStatus } : x))
    );
    await fetch("/api/activities", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: a.id, status: newStatus }),
    }).catch(() => {});
    showToast(newStatus === "concluida" ? "Atividade marcada como concluída!" : "Marcada como pendente");
  };

  const handleChangePriority = async (a: Activity, priority: Priority) => {
    setActivities((prev) => prev.map((x) => (x.id === a.id ? { ...x, priority } : x)));
    await fetch("/api/activities", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: a.id, priority }),
    }).catch(() => {});
    showToast(`Prioridade atualizada para ${priority === "media" ? "Média" : priority}`);
  };

  const handleDeleteActivity = async (id: number) => {
    setActivities((prev) => prev.filter((a) => a.id !== id));
    if (selectedActivityId === id) setSelectedActivityId(null);
    await fetch("/api/activities", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => {});
    showToast("Atividade removida");
  };

  // ---------- STEPS CRUD ----------
  const handleAddStep = async (activityId: number, title: string, dueDate?: string) => {
    const res = await fetch("/api/steps", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activityId, title, dueDate: dueDate || "" }),
    });
    const created: ActivityStep = await res.json();
    setActivities((prev) =>
      prev.map((a) =>
        a.id === activityId ? { ...a, steps: [...(a.steps ?? []), created] } : a
      )
    );
    showToast("Etapa adicionada!");
  };

  const handleBulkAddSteps = async (
    activityId: number,
    steps: { title: string; dueDate: string }[]
  ) => {
    const res = await fetch("/api/steps", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activityId, steps }),
    });
    const data = await res.json();
    const created: ActivityStep[] = data.steps ?? [];
    setActivities((prev) =>
      prev.map((a) =>
        a.id === activityId ? { ...a, steps: [...(a.steps ?? []), ...created] } : a
      )
    );
    showToast(`${created.length} etapas adicionadas à atividade!`);
  };

  const handleToggleStep = async (step: ActivityStep) => {
    const nextDone = !step.done;
    setActivities((prev) =>
      prev.map((a) =>
        a.id === step.activityId
          ? {
              ...a,
              steps: (a.steps ?? []).map((s) => (s.id === step.id ? { ...s, done: nextDone } : s)),
            }
          : a
      )
    );
    await fetch("/api/steps", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: step.id, done: nextDone }),
    }).catch(() => {});
  };

  const handleDeleteStep = async (step: ActivityStep) => {
    setActivities((prev) =>
      prev.map((a) =>
        a.id === step.activityId
          ? { ...a, steps: (a.steps ?? []).filter((s) => s.id !== step.id) }
          : a
      )
    );
    await fetch("/api/steps", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: step.id }),
    }).catch(() => {});
  };

  // ---------- STUDY PLANS CRUD ----------
  const handleCreatePlan = async (data: {
    activityId?: number | null;
    title: string;
    discipline: string;
    date: string;
    time: string;
    duration: number;
    type: string;
  }) => {
    const res = await fetch("/api/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }).catch(() => null);
    const created = res ? await res.json() : { id: Date.now(), ...data, done: false };
    setPlans((prev) => [...prev, created]);
    setShowNewPlan(false);
    showToast("Sessão de estudo agendada!");
  };

  const handleTogglePlan = async (p: StudyPlan) => {
    setPlans((prev) => prev.map((x) => (x.id === p.id ? { ...x, done: !x.done } : x)));
    await fetch("/api/plans", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, done: !p.done }),
    }).catch(() => {});
  };

  const handleDeletePlan = async (id: number) => {
    setPlans((prev) => prev.filter((p) => p.id !== id));
    await fetch("/api/plans", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => {});
    showToast("Sessão removida");
  };

  // ---------- REMINDERS CRUD ----------
  const handleCreateReminder = async (data: {
    activityId?: number | null;
    title: string;
    remindAt: string;
    leadTime: string;
    channel: "app" | "whatsapp_future" | "both";
  }) => {
    const res = await fetch("/api/reminders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const created = await res.json();
    setReminders((prev) => [...prev, created]);
    await refreshAllData();
    showToast("Lembrete salvo e adicionado às notificações!");
  };

  const handleToggleReminder = async (r: Reminder) => {
    setReminders((prev) => prev.map((x) => (x.id === r.id ? { ...x, active: !x.active } : x)));
    await fetch("/api/reminders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: r.id, active: !r.active }),
    }).catch(() => {});
  };

  const handleDeleteReminder = async (id: number) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
    await fetch("/api/reminders", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => {});
    showToast("Lembrete removido");
  };

  // ---------- NOTIFICATIONS ----------
  const handleMarkNotificationRead = async (id: number) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, read: true }),
    }).catch(() => {});
  };

  const handleMarkAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    }).catch(() => {});
    showToast("Notificações marcadas como lidas");
  };

  // ---------- LUME IA ASSISTANT ACTIONS ----------
  const handleApplyWeeklyPlan = async (
    slots: {
      activityId: number;
      title: string;
      discipline: string;
      date: string;
      time: string;
      duration: number;
      type: string;
    }[]
  ) => {
    for (const slot of slots) {
      await handleCreatePlan(slot);
    }
    showToast(`${slots.length} sessões aplicadas ao seu Planejamento!`);
  };

  const handleConfirmNoticeActivity = async (draft: AcademicNoticeDraft) => {
    await handleSaveActivity({
      title: draft.suggestedTitle,
      description: `Confirmado pelo usuário a partir de aviso (${draft.source}): ${draft.rawNotice}`,
      discipline: draft.suggestedDiscipline,
      className: draft.suggestedClassName,
      teacherName: draft.suggestedTeacher,
      publishDate: new Date().toISOString(),
      dueDate: draft.suggestedDueDate,
      type: draft.suggestedType,
      priority: draft.suggestedPriority,
      points: 10,
    });
  };

  // ---------- RENDER LANDING ----------
  if (!user) {
    return <LandingAuth activities={activities} onLogin={handleLogin} />;
  }

  // ---------- NAVIGATION CONFIG ----------
  const navItems: { id: View; label: string; icon: any }[] =
    user.role === "student"
      ? [
          { id: "inicio", label: "Início", icon: LayoutDashboard },
          { id: "calendario", label: "Calendário", icon: CalendarDays },
          { id: "tarefas", label: "Tarefas", icon: ListTodo },
          { id: "planejamento", label: "Planejamento", icon: Brain },
          { id: "termometro", label: "Termômetro", icon: Thermometer },
          { id: "assistente", label: "Lume IA", icon: Bot },
          { id: "perfil", label: "Perfil", icon: User },
        ]
      : [
          { id: "inicio", label: "Início", icon: LayoutDashboard },
          { id: "calendario", label: "Calendário", icon: CalendarDays },
          { id: "tarefas", label: "Atividades", icon: ListTodo },
          { id: "planejamento", label: "Turma", icon: Users },
          { id: "termometro", label: "Termômetro", icon: Thermometer },
          { id: "perfil", label: "Perfil", icon: User },
        ];

  const sortedPending = [...pending].sort(
    (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
  );

  // Calendar helpers
  const calYear = calCursor.getFullYear();
  const calMonth = calCursor.getMonth();
  const firstDay = new Date(calYear, calMonth, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const calDays: (Date | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(calYear, calMonth, i + 1)),
  ];
  while (calDays.length % 7 !== 0) calDays.push(null);

  const weekStart = getMonday(new Date());
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const calendarActivities = activities.filter((a) => {
    if (user.role === "student" && a.className !== user.className) return false;
    if (user.role === "teacher" && teacherClass !== "Todas" && a.className !== teacherClass)
      return false;
    if (calDisciplineFilter !== "Todas" && a.discipline !== calDisciplineFilter) return false;
    return true;
  });

  const actsOnDay = (iso: string) =>
    calendarActivities.filter((a) => toISODate(new Date(a.dueDate)) === iso);

  const filteredTasks = studentScopedActivities
    .filter((a) => {
      if (taskFilter === "pendentes" && a.status !== "pendente") return false;
      if (taskFilter === "concluidas" && a.status !== "concluida") return false;
      if (taskFilter === "alta" && a.priority !== "alta") return false;
      if (taskFilter === "provas" && a.type !== "prova") return false;
      if (
        taskSearch &&
        !a.title.toLowerCase().includes(taskSearch.toLowerCase()) &&
        !a.discipline.toLowerCase().includes(taskSearch.toLowerCase())
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (taskSort === "prazo")
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      if (taskSort === "prioridade") {
        const order: Record<string, number> = { alta: 0, media: 1, baixa: 2 };
        return order[a.priority] - order[b.priority];
      }
      return a.title.localeCompare(b.title);
    });

  const weeklyData = [2, 4, 3, 5, 4, 2, 1];
  const disciplineCount = DISCIPLINE_LIST.map((d) => ({
    name: d,
    count: studentScopedActivities.filter((a) => a.discipline === d).length,
    color: DISCIPLINES[d].color,
  })).filter((d) => d.count > 0);
  const totalDisc = disciplineCount.reduce((s, d) => s + d.count, 0) || 1;

  let donutAcc = 0;
  const donutSegments = disciplineCount.map((d) => {
    const pct = (d.count / totalDisc) * 100;
    const seg = { ...d, pct, start: donutAcc };
    donutAcc += pct;
    return seg;
  });

  return (
    <div className="min-h-screen bg-[#060A1E] text-white">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-40 right-0 w-[420px] h-[420px] bg-violet-600/15 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[320px] h-[320px] bg-cyan-500/10 rounded-full blur-[100px]" />
      </div>

      <div className="relative flex min-h-screen">
        {/* SIDEBAR */}
        <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-white/10 bg-white/[0.03] backdrop-blur-xl p-5 sticky top-0 h-screen">
          <Logo />
          <div className="mt-7 flex items-center gap-3 bg-white/5 rounded-2xl p-3 border border-white/10">
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-lg shrink-0"
              style={{ background: user.avatarColor }}
            >
              {user.name.charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm truncate">{user.name}</p>
              <p className="text-xs text-white/50 truncate">
                {user.role === "student" ? `Estudante • ${user.className}` : "Professor • SENAI"}
              </p>
            </div>
          </div>

          <nav className="mt-5 space-y-1 flex-1 overflow-y-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setView(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-semibold transition ${
                  view === item.id
                    ? "bg-gradient-to-r from-violet-600 to-pink-500 shadow-lg shadow-purple-500/25"
                    : "text-white/60 hover:bg-white/5 hover:text-white"
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" /> {item.label}
                {item.id === "tarefas" && user.role === "student" && pending.length > 0 && (
                  <span className="ml-auto bg-white/20 text-xs px-2 py-0.5 rounded-full">
                    {pending.length}
                  </span>
                )}
              </button>
            ))}
          </nav>

          {/* Mini weekly thermometer */}
          <div
            onClick={() => setView("termometro")}
            className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-3.5 mb-3 cursor-pointer transition"
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold tracking-wider text-white/55 uppercase">
                Acúmulo da semana
              </span>
              <span className="font-display font-extrabold text-sm" style={{ color: currentWeekMeta.color }}>
                {currentWeekBucket?.count ?? 0} entregas
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.min(100, (currentWeekBucket?.count ?? 0) * 18)}%`,
                  background: "linear-gradient(90deg,#34D399,#F59E0B,#EC4899,#EF4444)",
                }}
              />
            </div>
            <p className="text-[11px] mt-1.5 font-semibold" style={{ color: currentWeekMeta.color }}>
              {currentWeekMeta.label}
            </p>
          </div>

          {/* Demo Role Switcher */}
          <button
            onClick={handleQuickSwitchRole}
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl text-xs font-bold bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 hover:bg-cyan-500/25 transition mb-2"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Trocar para {user.role === "student" ? "Professor" : "Estudante"}
          </button>

          <button
            onClick={() => {
              setUser(null);
              showToast("Sessão encerrada");
            }}
            className="flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-semibold text-white/55 hover:bg-red-500/10 hover:text-red-300 transition"
          >
            <LogOut className="w-4 h-4" /> Sair
          </button>
        </aside>

        {/* MAIN */}
        <main className="flex-1 min-w-0 pb-24 lg:pb-8">
          {/* Topbar */}
          <header className="sticky top-0 z-30 bg-[#060A1E]/85 backdrop-blur-xl border-b border-white/10 px-4 md:px-8 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 lg:hidden">
              <Logo size="sm" />
            </div>
            <div className="hidden lg:block">
              <p className="text-xs text-white/45 capitalize">
                {new Date().toLocaleDateString("pt-BR", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </p>
              <h1 className="font-display font-bold text-lg leading-tight">
                {view === "inicio" &&
                  (user.role === "student" ? "Painel do Estudante" : "Painel do Professor")}
                {view === "calendario" &&
                  (user.role === "student"
                    ? "Calendário Acadêmico Integrado"
                    : "Calendário Compartilhado da Turma")}
                {view === "tarefas" &&
                  (user.role === "student" ? "Minhas Tarefas" : "Atividades Cadastradas")}
                {view === "planejamento" &&
                  (user.role === "student"
                    ? "Planejamento Inteligente"
                    : "Acompanhamento da Turma")}
                {view === "termometro" && "Termômetro de Acúmulo"}
                {view === "assistente" && "Assistente LUME IA"}
                {view === "perfil" && "Meu Perfil"}
              </h1>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                onClick={handleQuickSwitchRole}
                className="lg:hidden flex items-center gap-1 px-3 py-2 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 text-xs font-bold"
                title="Alternar perfil demo"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                {user.role === "student" ? "Prof." : "Aluno"}
              </button>
              <button
                onClick={() => {
                  setEditingActivity(null);
                  setShowActivityForm(true);
                }}
                className="hidden sm:flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-500 text-sm font-bold hover:opacity-90 shadow-lg shadow-purple-500/25"
              >
                <Plus className="w-4 h-4" />{" "}
                {user.role === "teacher" ? "Cadastrar atividade" : "Nova atividade"}
              </button>
              <button
                onClick={() => setShowNotifications(true)}
                className="relative w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition"
                title="Central de Notificações"
              >
                <Bell className="w-5 h-5" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 bg-pink-500 rounded-full text-[10px] flex items-center justify-center font-bold">
                    {unreadNotificationsCount > 9 ? "9+" : unreadNotificationsCount}
                  </span>
                )}
              </button>
            </div>
          </header>

          <div className="px-4 md:px-8 py-6 max-w-7xl mx-auto">
            {/* ============ INÍCIO ESTUDANTE ============ */}
            {view === "inicio" && user.role === "student" && (
              <div className="space-y-6 animate-fadeUp">
                {/* Greeting hero */}
                <div className="bg-gradient-to-r from-violet-600/40 via-purple-600/25 to-pink-500/25 border border-violet-400/25 rounded-[1.8rem] p-6 md:p-8 relative overflow-hidden">
                  <div className="absolute -right-10 -top-10 w-48 h-48 bg-pink-500/20 rounded-full blur-3xl" />
                  <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-2">
                        <Badge color="cyan">{user.className}</Badge>
                        <ConcentrationBadge level={currentWeekBucket?.level ?? "baixa"} />
                      </div>
                      <p className="text-white/70 text-sm">{greeting()},</p>
                      <h2 className="font-display font-extrabold text-2xl md:text-3xl mt-0.5">
                        {user.name.split(" ")[0]}!
                      </h2>
                      <p className="text-white/70 text-sm mt-2 max-w-lg">
                        {pending.length > 0
                          ? `Você tem ${pending.length} atividade(s) pendente(s) na turma ${user.className}. ${
                              upcoming48.length > 0
                                ? `${upcoming48.length} vencem nas próximas 48h — organize suas etapas!`
                                : "Nenhuma entrega urgente nas próximas 48h. Aproveite para adiantar!"
                            }`
                          : "Tudo em dia! Aproveite para revisar e manter sua rotina leve."}
                      </p>
                      <div className="flex flex-wrap gap-2 mt-5">
                        <button
                          onClick={() => setView("planejamento")}
                          className="px-5 py-2.5 rounded-full bg-white text-[#0A0F2E] text-sm font-bold hover:scale-[1.02] transition"
                        >
                          Dividir em etapas
                        </button>
                        <button
                          onClick={() => setView("termometro")}
                          className="px-5 py-2.5 rounded-full bg-white/15 border border-white/25 text-sm font-bold hover:bg-white/25 transition"
                        >
                          Termômetro de Acúmulo
                        </button>
                        <button
                          onClick={() => setView("assistente")}
                          className="px-4 py-2.5 rounded-full bg-cyan-500/20 border border-cyan-400/35 text-cyan-200 text-sm font-bold hover:bg-cyan-500/30 transition flex items-center gap-1.5"
                        >
                          <Bot className="w-4 h-4" /> Lume IA
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="relative w-28 h-28">
                        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                          <circle
                            cx="50"
                            cy="50"
                            r="42"
                            fill="none"
                            stroke="rgba(255,255,255,.15)"
                            strokeWidth="10"
                          />
                          <circle
                            cx="50"
                            cy="50"
                            r="42"
                            fill="none"
                            stroke="url(#gradHome)"
                            strokeWidth="10"
                            strokeLinecap="round"
                            strokeDasharray={`${(progress / 100) * 264} 264`}
                          />
                          <defs>
                            <linearGradient id="gradHome">
                              <stop offset="0%" stopColor="#8B5CF6" />
                              <stop offset="100%" stopColor="#EC4899" />
                            </linearGradient>
                          </defs>
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="font-display font-extrabold text-2xl">{progress}%</span>
                          <span className="text-[10px] text-white/60">concluído</span>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="glass rounded-2xl px-4 py-3">
                          <p className="text-xs text-white/55">Lembretes</p>
                          <p className="font-bold text-sm">
                            {reminders.filter((r) => r.active).length} ativos
                          </p>
                        </div>
                        <div className="glass rounded-2xl px-4 py-3">
                          <p className="text-xs text-white/55">Pontos</p>
                          <p className="font-bold text-sm">
                            {done.reduce((s, a) => s + a.points, 0)} pts
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Stat cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    {
                      label: "Atividades pendentes",
                      value: pending.length,
                      sub: `${overdue.length} atrasada(s)`,
                      icon: Clock,
                      grad: "from-violet-600 to-purple-500",
                      target: "tarefas" as View,
                    },
                    {
                      label: "Próximas entregas",
                      value: upcoming48.length,
                      sub: "em até 48 horas",
                      icon: AlertTriangle,
                      grad: "from-pink-500 to-rose-500",
                      target: "calendario" as View,
                    },
                    {
                      label: "Concluídas",
                      value: done.length,
                      sub: `${progress}% do total`,
                      icon: CheckCircle2,
                      grad: "from-emerald-500 to-teal-500",
                      target: "tarefas" as View,
                    },
                    {
                      label: "Semana atual",
                      value: `${currentWeekBucket?.count ?? 0}`,
                      sub: currentWeekMeta.label,
                      icon: Thermometer,
                      grad: "from-cyan-500 to-blue-500",
                      target: "termometro" as View,
                    },
                  ].map((c) => (
                    <div
                      key={c.label}
                      className="glass rounded-3xl p-5 hover:bg-white/10 transition cursor-pointer"
                      onClick={() => setView(c.target)}
                    >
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

                {/* Urgent alerts */}
                {upcoming48.length > 0 && (
                  <div className="bg-pink-500/10 border border-pink-400/30 rounded-3xl p-5">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-pink-300" />
                        <h3 className="font-display font-bold">Alertas de prazos próximos</h3>
                      </div>
                      <button
                        onClick={() => setShowNotifications(true)}
                        className="text-xs font-bold text-pink-200 hover:underline"
                      >
                        Central de Notificações
                      </button>
                    </div>
                    <div className="space-y-2">
                      {upcoming48.map((a) => (
                        <div
                          key={a.id}
                          className="flex items-center gap-3 bg-white/5 rounded-2xl p-3 border border-white/5 cursor-pointer hover:bg-white/10"
                          onClick={() => setSelectedActivityId(a.id)}
                        >
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                              DISCIPLINES[a.discipline]?.dot || "bg-pink-400"
                            }`}
                          />
                          <p className="flex-1 text-sm font-semibold truncate">{a.title}</p>
                          <Badge color="pink">
                            {daysUntil(a.dueDate) === 0 ? "Hoje" : `em ${daysUntil(a.dueDate)}d`}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid lg:grid-cols-3 gap-5">
                  {/* Upcoming deliveries */}
                  <div className="lg:col-span-2 glass rounded-3xl p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-display font-bold text-lg">Próximas entregas</h3>
                      <button
                        onClick={() => setView("calendario")}
                        className="text-sm text-cyan-300 font-semibold flex items-center gap-1 hover:gap-2 transition-all"
                      >
                        Calendário <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="space-y-3">
                      {sortedPending.slice(0, 6).map((a) => {
                        const st = a.steps ?? [];
                        const doneSt = st.filter((s) => s.done).length;
                        return (
                          <div
                            key={a.id}
                            className="flex items-center gap-4 bg-white/5 hover:bg-white/10 transition rounded-2xl p-4 border border-white/5 cursor-pointer group"
                            onClick={() => setSelectedActivityId(a.id)}
                          >
                            <div
                              className="w-12 h-12 rounded-2xl flex flex-col items-center justify-center shrink-0"
                              style={{
                                background: `${DISCIPLINES[a.discipline]?.color || "#8B5CF6"}25`,
                                border: `1px solid ${DISCIPLINES[a.discipline]?.color || "#8B5CF6"}40`,
                              }}
                            >
                              <span className="font-display font-extrabold text-lg leading-none">
                                {new Date(a.dueDate).getDate()}
                              </span>
                              <span className="text-[10px] uppercase text-white/60">
                                {new Date(a.dueDate).toLocaleDateString("pt-BR", {
                                  month: "short",
                                })}
                              </span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-sm truncate group-hover:text-violet-200 transition">
                                <TypeIcon type={a.type} /> {a.title}
                              </p>
                              <p className="text-xs text-white/50 mt-0.5 truncate">
                                {a.discipline} • {a.teacherName}
                                {st.length > 0 && ` • ${doneSt}/${st.length} etapas`}
                              </p>
                            </div>
                            <div className="hidden sm:flex flex-col items-end gap-1">
                              <PriorityBadge p={a.priority} />
                              <span className="text-xs text-white/45">{formatDate(a.dueDate)}</span>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleActivityStatus(a);
                              }}
                              className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-emerald-500/30 shrink-0"
                              title="Marcar como concluída"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                      {sortedPending.length === 0 && (
                        <p className="text-center text-white/50 py-8">
                          Nenhuma atividade pendente!
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Charts & smart suggestion */}
                  <div className="space-y-5">
                    <div className="glass rounded-3xl p-6">
                      <h3 className="font-display font-bold mb-4">Progresso semanal</h3>
                      <div className="flex items-end justify-between gap-2 h-28">
                        {["S", "T", "Q", "Q", "S", "S", "D"].map((d, i) => (
                          <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                            <div
                              className="w-full rounded-t-xl transition-all hover:opacity-80"
                              style={{
                                height: `${weeklyData[i] * 16}%`,
                                background:
                                  i === 3
                                    ? "linear-gradient(180deg,#EC4899,#8B5CF6)"
                                    : "linear-gradient(180deg,#22D3EE,#8B5CF6)",
                                opacity: i > 3 ? 0.45 : 1,
                              }}
                            />
                            <span className="text-xs text-white/50 font-semibold">{d}</span>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-white/50 mt-3 text-center">
                        Blocos e entregas concluídos na semana
                      </p>
                    </div>

                    <div className="glass rounded-3xl p-6">
                      <h3 className="font-display font-bold mb-4">Por disciplina</h3>
                      <div className="flex items-center gap-5">
                        <div className="relative w-24 h-24 shrink-0">
                          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                            {donutSegments.map((seg) => {
                              const circ = 2 * Math.PI * 40;
                              const dash = (seg.pct / 100) * circ;
                              const offset = (seg.start / 100) * circ;
                              return (
                                <circle
                                  key={seg.name}
                                  cx="50"
                                  cy="50"
                                  r="40"
                                  fill="none"
                                  stroke={seg.color}
                                  strokeWidth="13"
                                  strokeDasharray={`${dash} ${circ - dash}`}
                                  strokeDashoffset={-offset}
                                />
                              );
                            })}
                          </svg>
                          <div className="absolute inset-0 flex items-center justify-center font-display font-extrabold">
                            {studentScopedActivities.length}
                          </div>
                        </div>
                        <div className="space-y-1.5 flex-1">
                          {disciplineCount.slice(0, 4).map((d) => (
                            <div key={d.name} className="flex items-center gap-2 text-xs">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ background: d.color }}
                              />
                              <span className="text-white/70 flex-1 truncate">{d.name}</span>
                              <b>{d.count}</b>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-cyan-400/25 rounded-3xl p-5">
                      <div className="flex items-center gap-2 mb-2">
                        <Sparkles className="w-5 h-5 text-cyan-300" />
                        <h3 className="font-display font-bold text-sm">Assistente LUME IA</h3>
                      </div>
                      <p className="text-xs text-white/75 leading-relaxed">
                        {sortedPending[0] ? (
                          <>
                            Próxima prioridade: <b>{sortedPending[0].title}</b> ({sortedPending[0].discipline}). Quebre em etapas curtas ou gere um plano para a semana.
                          </>
                        ) : (
                          "Sem prazos críticos no momento! Revise seu plano semanal."
                        )}
                      </p>
                      <button
                        onClick={() => setView("assistente")}
                        className="mt-3 w-full py-2.5 rounded-full bg-white/15 border border-white/25 text-xs font-bold hover:bg-white/25 transition"
                      >
                        Abrir Assistente LUME IA
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ============ INÍCIO PROFESSOR ============ */}
            {view === "inicio" && user.role === "teacher" && (
              <TeacherDashboard
                teacherName={user.name}
                greeting={greeting()}
                activities={activities}
                selectedClass={teacherClass}
                onSelectClass={setTeacherClass}
                onOpenNewActivity={() => {
                  setEditingActivity(null);
                  setShowActivityForm(true);
                }}
                onSelectActivity={(a) => setSelectedActivityId(a.id)}
                onEditActivity={(a) => {
                  setEditingActivity(a);
                  setShowActivityForm(true);
                }}
                onDeleteActivity={handleDeleteActivity}
                onGoToCalendar={() => setView("calendario")}
                onGoToThermometer={() => setView("termometro")}
                onGoToClassList={() => setView("planejamento")}
                onSwitchToStudentDemo={handleQuickSwitchRole}
              />
            )}

            {/* ============ CALENDÁRIO INTEGRADO / COMPARTILHADO ============ */}
            {view === "calendario" && (
              <div className="space-y-5 animate-fadeUp">
                <div className="flex flex-wrap items-center gap-3 justify-between">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex bg-white/5 border border-white/10 rounded-full p-1">
                      <button
                        onClick={() => setCalendarMode("month")}
                        className={`px-5 py-2 rounded-full text-sm font-bold transition ${
                          calendarMode === "month"
                            ? "bg-gradient-to-r from-violet-600 to-pink-500"
                            : "text-white/60"
                        }`}
                      >
                        Mensal
                      </button>
                      <button
                        onClick={() => setCalendarMode("week")}
                        className={`px-5 py-2 rounded-full text-sm font-bold transition ${
                          calendarMode === "week"
                            ? "bg-gradient-to-r from-violet-600 to-pink-500"
                            : "text-white/60"
                        }`}
                      >
                        Semanal
                      </button>
                    </div>

                    {user.role === "teacher" && (
                      <select
                        value={teacherClass}
                        onChange={(e) => setTeacherClass(e.target.value)}
                        className="bg-[#151B3D] border border-white/15 rounded-full px-4 py-2.5 text-xs font-bold outline-none"
                      >
                        <option value="Todas">Todas as turmas</option>
                        {CLASSES_LIST.map((c) => (
                          <option key={c} value={c}>
                            Turma {c}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCalCursor(new Date(calYear, calMonth - 1, 1))}
                      className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <span className="font-display font-bold px-3 min-w-[150px] text-center capitalize">
                      {calendarMode === "month"
                        ? calCursor.toLocaleDateString("pt-BR", {
                            month: "long",
                            year: "numeric",
                          })
                        : "Esta semana"}
                    </span>
                    <button
                      onClick={() => setCalCursor(new Date(calYear, calMonth + 1, 1))}
                      className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setCalCursor(new Date())}
                      className="px-4 py-2.5 rounded-full bg-white/10 border border-white/15 text-sm font-bold hover:bg-white/15"
                    >
                      Hoje
                    </button>
                  </div>
                </div>

                {/* Discipline legend & filter */}
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setCalDisciplineFilter("Todas")}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                      calDisciplineFilter === "Todas"
                        ? "bg-white text-[#060A1E] border-white"
                        : "bg-white/5 border-white/10 text-white/65 hover:bg-white/10"
                    }`}
                  >
                    Todas as disciplinas
                  </button>
                  {DISCIPLINE_LIST.map((d) => (
                    <button
                      key={d}
                      onClick={() =>
                        setCalDisciplineFilter(calDisciplineFilter === d ? "Todas" : d)
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition ${
                        calDisciplineFilter === d
                          ? "bg-violet-500/25 border-violet-400 text-white"
                          : "bg-white/5 border-white/10 text-white/75 hover:bg-white/10"
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full ${DISCIPLINES[d].dot}`} />
                      {d}
                    </button>
                  ))}
                </div>

                {calendarMode === "month" ? (
                  <div className="glass rounded-3xl p-4 md:p-6">
                    <div className="grid grid-cols-7 gap-1.5 mb-2">
                      {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((d) => (
                        <div key={d} className="text-center text-xs font-bold text-white/45 py-2">
                          {d}
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1.5">
                      {calDays.map((day, i) => {
                        if (!day)
                          return (
                            <div
                              key={i}
                              className="min-h-[84px] md:min-h-[108px] rounded-2xl bg-white/[0.02]"
                            />
                          );
                        const iso = toISODate(day);
                        const dayActs = actsOnDay(iso);
                        const isToday = iso === toISODate(new Date());
                        const isSel = iso === selectedDay;
                        const crowded = dayActs.length >= 2;
                        return (
                          <div
                            key={i}
                            onClick={() => setSelectedDay(iso)}
                            className={`min-h-[84px] md:min-h-[108px] rounded-2xl p-2 border cursor-pointer transition hover:border-violet-400/50 ${
                              isSel
                                ? "border-violet-400 bg-violet-500/15"
                                : isToday
                                ? "border-pink-400/50 bg-pink-500/10"
                                : crowded
                                ? "border-amber-400/35 bg-amber-500/[0.06]"
                                : "border-white/5 bg-white/[0.03]"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className={`text-sm font-bold w-7 h-7 flex items-center justify-center rounded-full ${
                                  isToday ? "bg-gradient-to-br from-pink-500 to-violet-500" : ""
                                }`}
                              >
                                {day.getDate()}
                              </span>
                              {dayActs.length > 0 && (
                                <span
                                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                                    crowded ? "bg-pink-500/30 text-pink-200" : "bg-white/15"
                                  }`}
                                >
                                  {dayActs.length}
                                </span>
                              )}
                            </div>
                            <div className="mt-1.5 space-y-1 hidden sm:block">
                              {dayActs.slice(0, 2).map((a) => (
                                <div
                                  key={a.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedActivityId(a.id);
                                  }}
                                  className={`text-[10px] font-semibold px-1.5 py-1 rounded-lg truncate ${
                                    a.status === "concluida" ? "opacity-50 line-through" : ""
                                  }`}
                                  style={{
                                    background: `${DISCIPLINES[a.discipline]?.color || "#8B5CF6"}30`,
                                    color: DISCIPLINES[a.discipline]?.color || "#C4B5FD",
                                  }}
                                >
                                  <TypeIcon type={a.type} /> {a.title}
                                </div>
                              ))}
                              {dayActs.length > 2 && (
                                <p className="text-[10px] text-white/50 px-1">
                                  +{dayActs.length - 2} mais
                                </p>
                              )}
                            </div>
                            <div className="flex gap-1 mt-1 sm:hidden flex-wrap">
                              {dayActs.map((a) => (
                                <span
                                  key={a.id}
                                  className={`w-2 h-2 rounded-full ${
                                    DISCIPLINES[a.discipline]?.dot || "bg-violet-400"
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                    {weekDays.map((day, i) => {
                      const iso = toISODate(day);
                      const dayActs = actsOnDay(iso);
                      const isToday = iso === toISODate(new Date());
                      return (
                        <div
                          key={i}
                          className={`glass rounded-3xl p-3 min-h-[220px] ${
                            isToday ? "border-pink-400/50" : ""
                          }`}
                        >
                          <div className="text-center mb-3">
                            <p className="text-xs text-white/50 font-bold uppercase">
                              {day.toLocaleDateString("pt-BR", { weekday: "short" })}
                            </p>
                            <p
                              className={`font-display font-extrabold text-2xl mt-1 w-11 h-11 mx-auto flex items-center justify-center rounded-full ${
                                isToday ? "bg-gradient-to-br from-pink-500 to-violet-500" : ""
                              }`}
                            >
                              {day.getDate()}
                            </p>
                          </div>
                          <div className="space-y-2">
                            {dayActs.map((a) => (
                              <div
                                key={a.id}
                                onClick={() => setSelectedActivityId(a.id)}
                                className="rounded-xl p-2.5 cursor-pointer hover:opacity-85 transition"
                                style={{
                                  background: `${DISCIPLINES[a.discipline]?.color || "#8B5CF6"}25`,
                                  border: `1px solid ${DISCIPLINES[a.discipline]?.color || "#8B5CF6"}40`,
                                }}
                              >
                                <p className="text-[11px] font-bold leading-tight">
                                  <TypeIcon type={a.type} /> {a.title}
                                </p>
                                <p className="text-[10px] text-white/60 mt-1">{a.discipline}</p>
                              </div>
                            ))}
                            {dayActs.length === 0 && (
                              <p className="text-center text-white/30 text-xs py-6">—</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Selected Day + Upcoming */}
                <div className="grid lg:grid-cols-2 gap-5">
                  <div className="glass rounded-3xl p-6">
                    <h3 className="font-display font-bold mb-1">Entregas do dia selecionado</h3>
                    <p className="text-sm text-white/50 mb-4 capitalize">
                      {new Date(selectedDay + "T12:00:00").toLocaleDateString("pt-BR", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                      })}
                    </p>
                    <div className="space-y-2">
                      {actsOnDay(selectedDay).map((a) => (
                        <div
                          key={a.id}
                          onClick={() => setSelectedActivityId(a.id)}
                          className="flex items-center gap-3 bg-white/5 rounded-2xl p-3.5 border border-white/5 cursor-pointer hover:bg-white/10"
                        >
                          <span
                            className={`w-3 h-3 rounded-full shrink-0 ${
                              DISCIPLINES[a.discipline]?.dot || "bg-violet-400"
                            }`}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm truncate">{a.title}</p>
                            <p className="text-xs text-white/50">
                              {a.discipline} • {a.className} • {a.teacherName}
                            </p>
                          </div>
                          <Badge color={a.status === "concluida" ? "emerald" : "violet"}>
                            {a.status === "concluida" ? "Concluída" : "Pendente"}
                          </Badge>
                        </div>
                      ))}
                      {actsOnDay(selectedDay).length === 0 && (
                        <p className="text-white/45 text-sm text-center py-6">
                          Nenhuma atividade neste dia.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="glass rounded-3xl p-6">
                    <h3 className="font-display font-bold mb-4">Próximos prazos</h3>
                    <div className="space-y-3">
                      {calendarActivities
                        .filter((a) => a.status !== "concluida")
                        .slice(0, 5)
                        .map((a) => (
                          <div
                            key={a.id}
                            className="flex items-center gap-3 cursor-pointer group"
                            onClick={() => setSelectedActivityId(a.id)}
                          >
                            <div
                              className="w-1.5 self-stretch rounded-full shrink-0"
                              style={{
                                background: DISCIPLINES[a.discipline]?.color || "#8B5CF6",
                              }}
                            />
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-sm truncate group-hover:text-violet-200">
                                {a.title}
                              </p>
                              <p className="text-xs text-white/50">
                                {a.discipline} • {formatDateFull(a.dueDate)}
                              </p>
                            </div>
                            <Badge color={daysUntil(a.dueDate) <= 2 ? "pink" : "cyan"}>
                              {daysUntil(a.dueDate) <= 0 ? "Hoje" : `${daysUntil(a.dueDate)}d`}
                            </Badge>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ============ TAREFAS (ESTUDANTE) ============ */}
            {view === "tarefas" && user.role === "student" && (
              <div className="space-y-5 animate-fadeUp">
                <div className="glass rounded-3xl p-6 flex flex-col md:flex-row items-center gap-6">
                  <div className="relative w-24 h-24 shrink-0">
                    <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="rgba(255,255,255,.12)"
                        strokeWidth="10"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="#8B5CF6"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={`${(progress / 100) * 264} 264`}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center font-display font-extrabold text-xl">
                      {progress}%
                    </div>
                  </div>
                  <div className="flex-1 text-center md:text-left">
                    <h3 className="font-display font-bold text-lg">
                      Progresso individual • {user.className}
                    </h3>
                    <p className="text-white/55 text-sm mt-1">
                      {done.length} de {studentScopedActivities.length} atividades concluídas •{" "}
                      {done.reduce((s, a) => s + a.points, 0)} pontos acumulados
                    </p>
                    <div className="h-3 rounded-full bg-white/10 mt-3 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-violet-500 to-pink-500 rounded-full transition-all duration-700"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setEditingActivity(null);
                      setShowActivityForm(true);
                    }}
                    className="px-5 py-3 rounded-full bg-gradient-to-r from-violet-600 to-pink-500 font-bold text-sm flex items-center gap-2 shrink-0 hover:opacity-90"
                  >
                    <Plus className="w-4 h-4" /> Nova tarefa
                  </button>
                </div>

                <div className="flex flex-col md:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
                    <input
                      value={taskSearch}
                      onChange={(e) => setTaskSearch(e.target.value)}
                      placeholder="Buscar tarefa ou disciplina..."
                      className="w-full bg-white/5 border border-white/10 rounded-full pl-11 pr-4 py-3 text-sm outline-none focus:border-violet-400 placeholder:text-white/35"
                    />
                  </div>
                  <select
                    value={taskSort}
                    onChange={(e) => setTaskSort(e.target.value)}
                    className="bg-[#151B3D] border border-white/10 rounded-full px-4 py-3 text-sm outline-none"
                  >
                    <option value="prazo">Ordenar: prazo</option>
                    <option value="prioridade">Ordenar: prioridade</option>
                    <option value="titulo">Ordenar: título</option>
                  </select>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "todas", label: "Todas" },
                    { id: "pendentes", label: "Pendentes" },
                    { id: "concluidas", label: "Concluídas" },
                    { id: "alta", label: "Alta prioridade" },
                    { id: "provas", label: "Provas" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setTaskFilter(f.id)}
                      className={`px-4 py-2 rounded-full text-sm font-bold transition ${
                        taskFilter === f.id
                          ? "bg-gradient-to-r from-violet-600 to-pink-500"
                          : "bg-white/5 border border-white/10 text-white/60 hover:bg-white/10"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {filteredTasks.map((a) => {
                    const d = daysUntil(a.dueDate);
                    const isDone = a.status === "concluida";
                    const st = a.steps ?? [];
                    const doneSt = st.filter((s) => s.done).length;
                    const stepPct = st.length ? Math.round((doneSt / st.length) * 100) : 0;
                    return (
                      <div
                        key={a.id}
                        className={`glass rounded-3xl p-5 flex items-center gap-4 transition hover:bg-white/10 ${
                          isDone ? "opacity-60" : ""
                        }`}
                      >
                        <button
                          onClick={() => handleToggleActivityStatus(a)}
                          className={`w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
                            isDone
                              ? "bg-emerald-500 border-emerald-500"
                              : "border-white/30 hover:border-emerald-400"
                          }`}
                        >
                          {isDone && <Check className="w-4 h-4" />}
                        </button>
                        <div
                          className="flex-1 min-w-0 cursor-pointer"
                          onClick={() => setSelectedActivityId(a.id)}
                        >
                          <p
                            className={`font-semibold text-sm md:text-base truncate ${
                              isDone ? "line-through" : ""
                            }`}
                          >
                            <TypeIcon type={a.type} /> {a.title}
                          </p>
                          <p className="text-xs text-white/50 mt-1 flex flex-wrap gap-x-2 gap-y-1">
                            <span className="inline-flex items-center gap-1">
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  DISCIPLINES[a.discipline]?.dot || "bg-violet-400"
                                }`}
                              />
                              {a.discipline}
                            </span>
                            <span>• {a.teacherName}</span>
                            <span>• {formatDate(a.dueDate)}</span>
                          </p>
                          {st.length > 0 && (
                            <div className="flex items-center gap-2 mt-2 max-w-xs">
                              <ListChecks className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                              <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 rounded-full"
                                  style={{ width: `${stepPct}%` }}
                                />
                              </div>
                              <span className="text-[11px] font-bold text-cyan-300">
                                {doneSt}/{st.length} etapas
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="hidden md:flex flex-col items-end gap-1.5 shrink-0">
                          <PriorityBadge p={a.priority} />
                          <span
                            className={`text-xs font-bold ${
                              d < 0
                                ? "text-red-300"
                                : d <= 2
                                ? "text-pink-300"
                                : "text-white/50"
                            }`}
                          >
                            {d < 0
                              ? `${Math.abs(d)}d atrasada`
                              : d === 0
                              ? "Vence hoje"
                              : `em ${d}d`}
                          </span>
                        </div>
                        <button
                          onClick={() => handleDeleteActivity(a.id)}
                          className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center hover:bg-red-500/20 hover:text-red-300 shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                  {filteredTasks.length === 0 && (
                    <div className="glass rounded-3xl p-12 text-center">
                      <p className="font-display font-bold">Nenhuma tarefa encontrada</p>
                      <p className="text-white/50 text-sm mt-1">
                        Ajuste os filtros ou crie uma nova atividade.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ============ ATIVIDADES (PROFESSOR) ============ */}
            {view === "tarefas" && user.role === "teacher" && (
              <TeacherActivitiesManager
                teacherName={user.name}
                activities={activities}
                selectedClass={teacherClass}
                onSelectClass={setTeacherClass}
                onOpenNewActivity={() => {
                  setEditingActivity(null);
                  setShowActivityForm(true);
                }}
                onSelectActivity={(a) => setSelectedActivityId(a.id)}
                onEditActivity={(a) => {
                  setEditingActivity(a);
                  setShowActivityForm(true);
                }}
                onDeleteActivity={handleDeleteActivity}
              />
            )}

            {/* ============ PLANEJAMENTO INTELIGENTE (ESTUDANTE) ============ */}
            {view === "planejamento" && user.role === "student" && (
              <SmartPlanningView
                activities={studentScopedActivities}
                plans={plans}
                reminders={reminders}
                weekDays={weekDays}
                pomoSec={pomoSec}
                pomoRunning={pomoRunning}
                onTogglePomo={() => setPomoRunning(!pomoRunning)}
                onResetPomo={() => {
                  setPomoRunning(false);
                  setPomoSec(25 * 60);
                }}
                onSetPomoMin={(m) => {
                  setPomoRunning(false);
                  setPomoSec(m * 60);
                }}
                onOpenNewPlan={() => setShowNewPlan(true)}
                onCreatePlan={handleCreatePlan}
                onTogglePlan={handleTogglePlan}
                onDeletePlan={handleDeletePlan}
                onAddStep={handleAddStep}
                onBulkAddSteps={handleBulkAddSteps}
                onToggleStep={handleToggleStep}
                onDeleteStep={handleDeleteStep}
                onChangePriority={handleChangePriority}
                onSelectActivity={(a) => setSelectedActivityId(a.id)}
                onCreateReminder={handleCreateReminder}
                onToggleReminder={handleToggleReminder}
                onDeleteReminder={handleDeleteReminder}
              />
            )}

            {/* ============ TURMA (PROFESSOR) ============ */}
            {view === "planejamento" && user.role === "teacher" && (
              <div className="space-y-5 animate-fadeUp">
                <div className="glass rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display font-extrabold text-xl">
                      Estudantes acompanhados
                    </h2>
                    <p className="text-xs text-white/55">
                      Progresso individual e índice de sobrecarga por aluno
                    </p>
                  </div>
                  <select
                    value={teacherClass}
                    onChange={(e) => setTeacherClass(e.target.value)}
                    className="bg-[#151B3D] border border-white/15 rounded-full px-4 py-2.5 text-xs font-bold outline-none"
                  >
                    <option value="Todas">Todas as turmas</option>
                    {CLASSES_LIST.map((c) => (
                      <option key={c} value={c}>
                        Turma {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  {STUDENTS_TEACHER.filter(
                    (s) => teacherClass === "Todas" || s.className === teacherClass
                  ).map((s) => (
                    <div key={s.name} className="glass rounded-3xl p-5">
                      <div className="flex items-center gap-3 mb-4">
                        <div
                          className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg shrink-0"
                          style={{ background: s.avatar }}
                        >
                          {s.name.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold truncate">{s.name}</p>
                          <p className="text-xs text-white/50">
                            {s.className} • {s.pending} pendentes • {s.overdue} atrasos
                          </p>
                        </div>
                        <div className="text-right">
                          <p
                            className="font-display font-extrabold text-xl"
                            style={{
                              color:
                                s.thermometer > 80
                                  ? "#EF4444"
                                  : s.thermometer > 60
                                  ? "#EC4899"
                                  : "#34D399",
                            }}
                          >
                            {s.thermometer}°
                          </p>
                          <p className="text-[10px] text-white/50">acúmulo</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2.5 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-violet-500 to-pink-500 rounded-full"
                            style={{ width: `${s.progress}%` }}
                          />
                        </div>
                        <span className="text-sm font-bold">{s.progress}%</span>
                      </div>
                      <div className="flex gap-2 mt-4">
                        <button
                          onClick={() =>
                            showToast(`Orientação enviada para ${s.name.split(" ")[0]}`)
                          }
                          className="flex-1 py-2.5 rounded-full bg-white/10 border border-white/15 text-xs font-bold hover:bg-white/15"
                        >
                          Enviar orientação
                        </button>
                        <button
                          onClick={() => setView("termometro")}
                          className="flex-1 py-2.5 rounded-full bg-white/10 border border-white/15 text-xs font-bold hover:bg-white/15"
                        >
                          Ver Termômetro
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ============ TERMÔMETRO DE ACÚMULO ============ */}
            {view === "termometro" && (
              <ThermometerView
                activities={activities}
                isTeacher={user.role === "teacher"}
                defaultClassName={currentClassForThermometer}
                mood={mood}
                energy={energy}
                onSetMood={(m) => {
                  setMood(m);
                  showToast("Check-in emocional registrado!");
                }}
                onSetEnergy={setEnergy}
                onSelectActivity={(a) => setSelectedActivityId(a.id)}
                onGoToPlanning={() => setView("planejamento")}
                onGoToAssistant={() => setView("assistente")}
              />
            )}

            {/* ============ ASSISTENTE LUME IA ============ */}
            {view === "assistente" && user.role === "student" && (
              <LumeAssistantView
                activities={studentScopedActivities}
                studentName={user.name}
                studentClass={user.className}
                onApplyWeeklyPlan={handleApplyWeeklyPlan}
                onConfirmSteps={handleBulkAddSteps}
                onConfirmNoticeActivity={handleConfirmNoticeActivity}
                onSelectActivity={(a) => setSelectedActivityId(a.id)}
              />
            )}

            {/* ============ PERFIL ============ */}
            {view === "perfil" && (
              <div className="space-y-5 animate-fadeUp max-w-3xl mx-auto">
                <div className="glass rounded-3xl p-6 md:p-8">
                  <div className="flex flex-col sm:flex-row items-center gap-5">
                    <div
                      className="w-24 h-24 rounded-full flex items-center justify-center font-display font-extrabold text-4xl shrink-0"
                      style={{ background: user.avatarColor }}
                    >
                      {user.name.charAt(0)}
                    </div>
                    <div className="text-center sm:text-left flex-1">
                      <h2 className="font-display font-extrabold text-2xl">{user.name}</h2>
                      <p className="text-white/55 text-sm mt-1">{user.email}</p>
                      <div className="flex flex-wrap gap-2 mt-3 justify-center sm:justify-start">
                        <Badge color="violet">
                          {user.role === "student" ? "Estudante" : "Professor"}
                        </Badge>
                        <Badge color="cyan">{user.course}</Badge>
                        <Badge color="pink">{user.className}</Badge>
                      </div>
                    </div>
                    <button
                      onClick={handleQuickSwitchRole}
                      className="px-4 py-2.5 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 text-xs font-bold hover:bg-cyan-500/25 flex items-center gap-1.5 shrink-0"
                    >
                      <ArrowLeftRight className="w-4 h-4" /> Testar como{" "}
                      {user.role === "student" ? "Professor" : "Estudante"}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-3 mt-7">
                    {[
                      { n: done.length, l: "concluídas" },
                      { n: `${progress}%`, l: "progresso" },
                      { n: done.reduce((s, a) => s + a.points, 0), l: "pontos" },
                    ].map((s) => (
                      <div
                        key={s.l}
                        className="bg-white/5 rounded-2xl p-4 text-center border border-white/5"
                      >
                        <p className="font-display font-extrabold text-2xl">{s.n}</p>
                        <p className="text-xs text-white/50 mt-0.5">{s.l}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Achievements */}
                <div className="glass rounded-3xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Award className="w-5 h-5 text-amber-300" />
                    <h3 className="font-display font-bold">Conquistas</h3>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {ACHIEVEMENTS.map((a) => (
                      <div
                        key={a.id}
                        className={`rounded-2xl p-4 border text-center ${
                          a.unlocked
                            ? "bg-amber-500/10 border-amber-400/30"
                            : "bg-white/5 border-white/10 opacity-50"
                        }`}
                      >
                        <span className="text-3xl block">{a.icon}</span>
                        <p className="font-bold text-sm mt-2">{a.title}</p>
                        <p className="text-xs text-white/50 mt-1 mb-2">{a.desc}</p>
                        <Badge color={a.unlocked ? "amber" : "violet"}>
                          {a.unlocked ? "Desbloqueada" : "Bloqueada"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>

                {/* QR Code de acesso + exportação */}
                <SiteQr
                  title="QR Code para entrar no LUME"
                  subtitle="Compartilhe este QR Code com colegas e professores para todos acessarem a plataforma."
                />

                {/* Settings + Future WhatsApp */}
                <div className="glass rounded-3xl p-6 space-y-4">
                  <h3 className="font-display font-bold">Configurações &amp; Integrações</h3>
                  <div className="space-y-3">
                    {[
                      {
                        label: "Notificações de prazos e concentração",
                        desc: "Alertas automáticos na Central de Notificações",
                        value: notifEnabled,
                        set: setNotifEnabled,
                        icon: Bell,
                      },
                      {
                        label: "Modo escuro LUME",
                        desc: "Identidade visual azul-marinho escuro",
                        value: darkMode,
                        set: setDarkMode,
                        icon: Moon,
                      },
                    ].map((s) => (
                      <div
                        key={s.label}
                        className="flex items-center gap-4 bg-white/5 rounded-2xl p-4 border border-white/5"
                      >
                        <s.icon className="w-5 h-5 text-violet-300 shrink-0" />
                        <div className="flex-1">
                          <p className="font-semibold text-sm">{s.label}</p>
                          <p className="text-xs text-white/50">{s.desc}</p>
                        </div>
                        <button
                          onClick={() => {
                            s.set(!s.value);
                            showToast(`${s.label}: ${!s.value ? "ativado" : "desativado"}`);
                          }}
                          className={`w-12 h-7 rounded-full p-1 transition shrink-0 ${
                            s.value
                              ? "bg-gradient-to-r from-violet-600 to-pink-500"
                              : "bg-white/15"
                          }`}
                        >
                          <div
                            className={`w-5 h-5 rounded-full bg-white transition-transform ${
                              s.value ? "translate-x-5" : ""
                            }`}
                          />
                        </button>
                      </div>
                    ))}

                    <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/25 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                      <MessageCircle className="w-6 h-6 text-emerald-300 shrink-0" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-sm">Notificações via WhatsApp</p>
                          <Badge color="amber" className="text-[9px] py-0.5">
                            Integração preparada
                          </Badge>
                        </div>
                        <p className="text-xs text-white/60 mt-0.5">
                          {whatsappEnabled && whatsappNumber
                            ? `Número pré-cadastrado: ${whatsappNumber} (aguardando ativação da API).`
                            : "Configure seu número na Central de Notificações para receber alertas assim que o canal WhatsApp for conectado."}
                        </p>
                      </div>
                      <button
                        onClick={() => setShowNotifications(true)}
                        className="px-4 py-2 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-xs font-bold hover:bg-emerald-500/30 shrink-0"
                      >
                        Configurar
                      </button>
                    </div>
                  </div>

                  <SourceDownload
                    variant="outline"
                    label="Baixar código-fonte do LUME (.zip)"
                  />

                  <button
                    onClick={() => {
                      setUser(null);
                      showToast("Até logo!");
                    }}
                    className="w-full py-3.5 rounded-full bg-red-500/15 border border-red-400/30 text-red-300 font-bold text-sm hover:bg-red-500/25 transition flex items-center justify-center gap-2"
                  >
                    <LogOut className="w-4 h-4" /> Sair da conta
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* MOBILE BOTTOM NAV */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0A0F2E]/95 backdrop-blur-xl border-t border-white/10 px-1 py-2 overflow-x-auto">
        <div className="flex justify-around min-w-max sm:min-w-0 gap-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-2xl transition ${
                view === item.id ? "text-white" : "text-white/45"
              }`}
            >
              <div
                className={`p-1.5 rounded-xl ${
                  view === item.id ? "bg-gradient-to-br from-violet-600 to-pink-500" : ""
                }`}
              >
                <item.icon className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-bold">{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* MOBILE FAB */}
      <button
        onClick={() => {
          setEditingActivity(null);
          setShowActivityForm(true);
        }}
        className="lg:hidden fixed bottom-24 right-4 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-violet-600 to-pink-500 flex items-center justify-center shadow-xl shadow-purple-500/40 animate-pulseGlow"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* ACTIVITY DETAIL MODAL */}
      {selectedActivity && (
        <ActivityDetailModal
          activity={selectedActivity}
          isTeacher={user.role === "teacher"}
          onClose={() => setSelectedActivityId(null)}
          onToggleStatus={handleToggleActivityStatus}
          onChangePriority={handleChangePriority}
          onEdit={(a) => {
            setSelectedActivityId(null);
            setEditingActivity(a);
            setShowActivityForm(true);
          }}
          onDelete={handleDeleteActivity}
          onAddStep={handleAddStep}
          onBulkAddSteps={handleBulkAddSteps}
          onToggleStep={handleToggleStep}
          onDeleteStep={handleDeleteStep}
          onQuickReminder={async (a) => {
            const target = addDays(new Date(a.dueDate), -1);
            const remindAt = `${toISODate(target < new Date() ? new Date() : target)}T18:00`;
            await handleCreateReminder({
              activityId: a.id,
              title: `Entrega próxima: ${a.title}`,
              remindAt,
              leadTime: "24h antes",
              channel: whatsappEnabled ? "both" : "app",
            });
          }}
        />
      )}

      {/* CREATE / EDIT ACTIVITY MODAL (with live deadline consultation!) */}
      {showActivityForm && (
        <ActivityFormModal
          existingActivities={activities}
          editing={editingActivity}
          defaultTeacherName={user.name}
          defaultClassName={
            user.role === "teacher"
              ? teacherClass === "Todas"
                ? "2º Ano A"
                : teacherClass
              : user.className
          }
          isTeacher={user.role === "teacher"}
          onClose={() => {
            setShowActivityForm(false);
            setEditingActivity(null);
          }}
          onSubmit={handleSaveActivity}
        />
      )}

      {/* NEW STUDY PLAN SESSION MODAL */}
      {showNewPlan && (
        <NewPlanModal onClose={() => setShowNewPlan(false)} onCreate={handleCreatePlan} />
      )}

      {/* NOTIFICATIONS DRAWER */}
      <NotificationsDrawer
        open={showNotifications}
        onClose={() => setShowNotifications(false)}
        notifications={notifications}
        activities={activities}
        reminders={reminders}
        userRole={user.role}
        userClassName={user.role === "teacher" ? teacherClass : user.className}
        whatsappNumber={whatsappNumber}
        whatsappEnabled={whatsappEnabled}
        onSaveWhatsapp={(num, enabled) => {
          setWhatsappNumber(num);
          setWhatsappEnabled(enabled);
          showToast(
            enabled
              ? "Preferência de WhatsApp salva (pronta para ativação futura)!"
              : "Preferência de WhatsApp atualizada."
          );
        }}
        onMarkRead={handleMarkNotificationRead}
        onMarkAllRead={handleMarkAllNotificationsRead}
        onOpenActivityById={(id) => setSelectedActivityId(id)}
      />

      {/* TOAST */}
      {toast && (
        <div className="fixed bottom-24 lg:bottom-8 left-1/2 -translate-x-1/2 z-[60] bg-white text-[#0A0F2E] px-5 py-3 rounded-full font-bold text-sm shadow-2xl animate-fadeUp whitespace-nowrap max-w-[92vw] overflow-hidden text-ellipsis">
          {toast}
        </div>
      )}
    </div>
  );
}

function NewPlanModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (d: {
    title: string;
    discipline: string;
    date: string;
    time: string;
    duration: number;
    type: string;
  }) => void;
}) {
  const [title, setTitle] = useState("");
  const [discipline, setDiscipline] = useState(DISCIPLINE_LIST[0]);
  const [date, setDate] = useState(toISODate(new Date()));
  const [time, setTime] = useState("19:00");
  const [duration, setDuration] = useState(50);
  const [type, setType] = useState("Estudo");

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#0D1330] border border-white/10 rounded-t-[1.8rem] sm:rounded-[1.8rem] w-full max-w-md p-6 animate-fadeUp max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-extrabold text-lg">Nova sessão de estudo</h2>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="O que você vai estudar? *"
            className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none focus:border-violet-400 placeholder:text-white/35"
          />
          <select
            value={discipline}
            onChange={(e) => setDiscipline(e.target.value)}
            className="w-full bg-[#151B3D] border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none"
          >
            {DISCIPLINE_LIST.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-white/50 font-semibold block mb-1.5">Data</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-white/50 font-semibold block mb-1.5">Horário</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-white/50 font-semibold block mb-1.5">
                Duração (min)
              </label>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none"
              />
            </div>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="bg-[#151B3D] border border-white/10 rounded-2xl px-4 py-3 text-sm outline-none self-end"
            >
              <option>Estudo</option>
              <option>Revisão</option>
              <option>Foco</option>
              <option>Leitura</option>
            </select>
          </div>
        </div>
        <button
          disabled={!title.trim()}
          onClick={() => onCreate({ title, discipline, date, time, duration, type })}
          className="w-full mt-6 py-3.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-500 font-bold text-sm disabled:opacity-40 hover:opacity-90 transition"
        >
          Agendar sessão
        </button>
      </div>
    </div>
  );
}
