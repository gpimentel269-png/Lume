/**
 * Camada de dados do LUME — 100% no navegador.
 *
 * O LUME roda como site estático (GitHub Pages), sem servidor próprio.
 * Esta camada substitui as antigas rotas REST + PostgreSQL por um
 * "mini banco" persistido no localStorage do próprio dispositivo,
 * replicando o mesmo comportamento das APIs anteriores:
 *
 *  - seeds de demonstração na primeira execução;
 *  - notificações automáticas (nova atividade, alteração de prazo,
 *    alta concentração semanal, lembrete configurado);
 *  - etapas (steps) iniciais para os dois maiores trabalhos.
 *
 * Tudo é assíncrono para manter as mesmas assinaturas das chamadas
 * que antes eram feitas via fetch, facilitando uma futura troca por
 * um backend público (Supabase, Firebase etc.).
 */

import {
  Activity,
  ActivityStep,
  NotificationItem,
  Reminder,
  StudyPlan,
  addDays,
  getMonday,
  seedActivities,
  seedNotifications,
  seedPlans,
  seedReminders,
  suggestStepsForActivity,
  toISODate,
} from "@/lib/data";

const STORAGE_KEY = "lume.data.v1";

export interface ActivityInput {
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
}

export type ActivityPatch = Partial<Omit<ActivityInput, "id"> & Pick<Activity, "status">> & {
  id: number;
};

export interface StepInput {
  title: string;
  dueDate?: string;
}

export interface PlanInput {
  activityId?: number | null;
  title: string;
  discipline: string;
  date: string;
  time: string;
  duration: number;
  type: string;
}

export interface ReminderInput {
  activityId?: number | null;
  title: string;
  remindAt: string;
  leadTime: string;
  channel: "app" | "whatsapp_future" | "both";
}

export interface NotificationInput {
  category?: NotificationItem["category"];
  title: string;
  message: string;
  targetRole?: NotificationItem["targetRole"];
  className?: string;
  activityId?: number | null;
}

interface PersistedData {
  activities: Activity[];
  plans: StudyPlan[];
  reminders: Reminder[];
  notifications: NotificationItem[];
  seq: {
    activity: number;
    step: number;
    plan: number;
    reminder: number;
    notification: number;
  };
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function nextId(data: PersistedData, key: keyof PersistedData["seq"]): number {
  return ++data.seq[key];
}

function buildSeedData(): PersistedData {
  const activities: Activity[] = seedActivities().map((a) => ({
    ...a,
    steps: [] as ActivityStep[],
  }));

  // Etapas iniciais nos dois maiores trabalhos (mesma regra das antigas APIs)
  let stepId = 0;
  const bigOnes = activities
    .filter((a) => a.type === "projeto" || a.type === "trabalho")
    .slice(0, 2);
  for (const act of bigOnes) {
    const suggested = suggestStepsForActivity({
      title: act.title,
      type: act.type,
      dueDate: act.dueDate,
    });
    act.steps = suggested.map((s, i) => ({
      id: ++stepId,
      activityId: act.id,
      title: s.title,
      dueDate: s.dueDate || "",
      done: i === 0,
      sortOrder: i,
    }));
  }

  return {
    activities,
    plans: seedPlans().map((p) => ({ ...p, activityId: p.activityId ?? null })),
    reminders: seedReminders().map((r) => ({ ...r, activityId: r.activityId ?? null })),
    notifications: seedNotifications(),
    seq: {
      activity: 100,
      step: stepId + 100,
      plan: 100,
      reminder: 100,
      notification: 100,
    },
  };
}

let cache: PersistedData | null = null;

function load(): PersistedData {
  if (cache) return cache;

  if (isBrowser()) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedData;
        if (
          parsed &&
          Array.isArray(parsed.activities) &&
          Array.isArray(parsed.plans) &&
          Array.isArray(parsed.reminders) &&
          Array.isArray(parsed.notifications) &&
          parsed.seq
        ) {
          // Garante que novas etapas sempre venham com os campos esperados
          parsed.activities.forEach((a) => {
            a.steps = a.steps ?? [];
          });
          cache = parsed;
          return cache;
        }
      }
    } catch {
      // localStorage corrompido/indisponível — recria os dados de demonstração
    }
  }

  cache = buildSeedData();
  persist();
  return cache;
}

function persist(): void {
  if (!cache || !isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Cota cheia ou modo privado — o app continua funcionando em memória
  }
}

function pushNotification(data: PersistedData, input: NotificationInput): void {
  const now = new Date().toISOString();
  data.notifications.unshift({
    id: nextId(data, "notification"),
    category: input.category ?? "lembrete",
    title: input.title,
    message: input.message,
    targetRole: input.targetRole ?? "all",
    className: input.className ?? "2º Ano A",
    activityId: input.activityId ?? null,
    read: false,
    createdAt: now,
  });
}

// ---------------------------------------------------------------------------
// Operações de Atividades
// ---------------------------------------------------------------------------

async function listAll(): Promise<{
  activities: Activity[];
  plans: StudyPlan[];
  reminders: Reminder[];
  notifications: NotificationItem[];
}> {
  const data = load();
  return {
    activities: structuredClone(data.activities),
    plans: structuredClone(data.plans),
    reminders: structuredClone(data.reminders),
    notifications: structuredClone(data.notifications),
  };
}

async function listActivities(): Promise<Activity[]> {
  return structuredClone(load().activities);
}

async function createActivity(input: ActivityInput): Promise<Activity> {
  const data = load();
  const now = new Date();
  const activity: Activity = {
    id: nextId(data, "activity"),
    title: input.title,
    description: input.description || "",
    discipline: input.discipline,
    className: input.className || "2º Ano A",
    teacherName: input.teacherName || "Prof. Ricardo Almeida",
    publishDate: input.publishDate || now.toISOString(),
    dueDate: new Date(input.dueDate).toISOString(),
    type: input.type as Activity["type"],
    priority: input.priority as Activity["priority"],
    status: "pendente",
    points: Number(input.points) || 10,
    steps: [],
  };
  data.activities.push(activity);

  // Notifica a turma sobre a nova atividade
  pushNotification(data, {
    category: "nova_atividade",
    title: `Nova atividade: ${activity.title}`,
    message: `${activity.teacherName} cadastrou uma atividade de ${activity.discipline} para a turma ${activity.className} com entrega em ${new Date(activity.dueDate).toLocaleDateString("pt-BR")}.`,
    targetRole: "all",
    className: activity.className,
    activityId: activity.id,
  });

  // Alerta de alta concentração quando a semana da entrega já tiver 5+ atividades
  const dueDate = new Date(activity.dueDate);
  const mon = getMonday(dueDate);
  const startIso = toISODate(mon);
  const endIso = toISODate(addDays(mon, 6));
  const weekCount = data.activities.filter(
    (a) =>
      a.className === activity.className &&
      toISODate(new Date(a.dueDate)) >= startIso &&
      toISODate(new Date(a.dueDate)) <= endIso
  ).length;
  if (weekCount >= 5) {
    pushNotification(data, {
      category: "concentracao",
      title: `Alta concentração detectada (${activity.className})`,
      message: `A semana de ${mon.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} agora possui ${weekCount} entregas programadas. Organize seu plano de estudos com antecedência.`,
      targetRole: "all",
      className: activity.className,
      activityId: activity.id,
    });
  }

  persist();
  return structuredClone(activity);
}

async function updateActivity(patch: ActivityPatch): Promise<Activity> {
  const data = load();
  const activity = data.activities.find((a) => a.id === Number(patch.id));
  if (!activity) throw new Error("Atividade não encontrada");

  const oldDueDay = toISODate(new Date(activity.dueDate));

  if (patch.title !== undefined) activity.title = patch.title;
  if (patch.description !== undefined) activity.description = patch.description;
  if (patch.discipline !== undefined) activity.discipline = patch.discipline;
  if (patch.className !== undefined) activity.className = patch.className;
  if (patch.teacherName !== undefined) activity.teacherName = patch.teacherName;
  if (patch.publishDate !== undefined) activity.publishDate = new Date(patch.publishDate).toISOString();
  if (patch.dueDate !== undefined) activity.dueDate = new Date(patch.dueDate).toISOString();
  if (patch.type !== undefined) activity.type = patch.type as Activity["type"];
  if (patch.priority !== undefined) activity.priority = patch.priority as Activity["priority"];
  if (patch.status !== undefined) activity.status = patch.status as Activity["status"];
  if (patch.points !== undefined) activity.points = Number(patch.points);

  // Prazo alterado → notifica a turma
  const newDueDay = toISODate(new Date(activity.dueDate));
  if (patch.dueDate !== undefined && oldDueDay !== newDueDay) {
    pushNotification(data, {
      category: "alteracao_prazo",
      title: `Prazo alterado: ${activity.title}`,
      message: `A data de entrega de ${activity.discipline} (${activity.className}) foi alterada de ${new Date(activity.dueDate).toLocaleDateString("pt-BR")}. Verifique o novo prazo no calendário.`,
      targetRole: "all",
      className: activity.className,
      activityId: activity.id,
    });
  }

  persist();
  return structuredClone(activity);
}

async function deleteActivity(id: number): Promise<{ ok: true }> {
  const data = load();
  data.activities = data.activities.filter((a) => a.id !== Number(id));
  data.reminders = data.reminders.filter((r) => r.activityId !== Number(id));
  persist();
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Operações de Etapas (steps)
// ---------------------------------------------------------------------------

function findStep(data: PersistedData, id: number): ActivityStep | undefined {
  for (const a of data.activities) {
    const step = (a.steps ?? []).find((s) => s.id === Number(id));
    if (step) return step;
  }
  return undefined;
}

async function addStep(input: {
  activityId: number;
  title: string;
  dueDate?: string;
}): Promise<ActivityStep> {
  const data = load();
  const activity = data.activities.find((a) => a.id === Number(input.activityId));
  if (!activity) throw new Error("Atividade não encontrada");
  activity.steps = activity.steps ?? [];
  const step: ActivityStep = {
    id: nextId(data, "step"),
    activityId: activity.id,
    title: input.title,
    dueDate: input.dueDate || "",
    done: false,
    sortOrder: activity.steps.length,
  };
  activity.steps.push(step);
  persist();
  return structuredClone(step);
}

async function addStepsBulk(input: {
  activityId: number;
  steps: StepInput[];
}): Promise<{ steps: ActivityStep[] }> {
  const data = load();
  const activity = data.activities.find((a) => a.id === Number(input.activityId));
  if (!activity) throw new Error("Atividade não encontrada");
  activity.steps = activity.steps ?? [];
  const created: ActivityStep[] = [];
  for (const s of input.steps) {
    const step: ActivityStep = {
      id: nextId(data, "step"),
      activityId: activity.id,
      title: s.title,
      dueDate: s.dueDate || "",
      done: false,
      sortOrder: activity.steps.length,
    };
    activity.steps.push(step);
    created.push(structuredClone(step));
  }
  persist();
  return { steps: created };
}

async function updateStep(
  patch: { id: number } & Partial<Pick<ActivityStep, "done" | "title" | "dueDate">>
): Promise<ActivityStep> {
  const data = load();
  const step = findStep(data, Number(patch.id));
  if (!step) throw new Error("Etapa não encontrada");
  if (patch.done !== undefined) step.done = Boolean(patch.done);
  if (patch.title !== undefined) step.title = patch.title;
  if (patch.dueDate !== undefined) step.dueDate = patch.dueDate;
  persist();
  return structuredClone(step);
}

async function deleteStep(id: number): Promise<{ ok: true }> {
  const data = load();
  for (const a of data.activities) {
    if (a.steps?.some((s) => s.id === Number(id))) {
      a.steps = a.steps.filter((s) => s.id !== Number(id));
      break;
    }
  }
  persist();
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Operações de Planejamento (plans)
// ---------------------------------------------------------------------------

async function listPlans(): Promise<StudyPlan[]> {
  return structuredClone(load().plans);
}

async function createPlan(input: PlanInput): Promise<StudyPlan> {
  const data = load();
  const plan: StudyPlan = {
    id: nextId(data, "plan"),
    activityId: input.activityId ?? null,
    title: input.title,
    discipline: input.discipline,
    date: input.date,
    time: input.time,
    duration: Number(input.duration) || 50,
    type: input.type || "Estudo",
    done: false,
  };
  data.plans.push(plan);
  persist();
  return structuredClone(plan);
}

async function updatePlan(
  patch: { id: number } & Partial<Pick<StudyPlan, "done">>
): Promise<StudyPlan> {
  const data = load();
  const plan = data.plans.find((p) => p.id === Number(patch.id));
  if (!plan) throw new Error("Sessão não encontrada");
  if (patch.done !== undefined) plan.done = Boolean(patch.done);
  persist();
  return structuredClone(plan);
}

async function deletePlan(id: number): Promise<{ ok: true }> {
  const data = load();
  data.plans = data.plans.filter((p) => p.id !== Number(id));
  persist();
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Operações de Lembretes (reminders)
// ---------------------------------------------------------------------------

async function listReminders(): Promise<Reminder[]> {
  return structuredClone(load().reminders);
}

async function createReminder(input: ReminderInput): Promise<Reminder> {
  const data = load();
  const reminder: Reminder = {
    id: nextId(data, "reminder"),
    activityId: input.activityId ?? null,
    title: input.title,
    remindAt: input.remindAt,
    leadTime: input.leadTime || "24h antes",
    channel: input.channel || "app",
    active: true,
  };
  data.reminders.push(reminder);

  const formatted = reminder.remindAt
    ? reminder.remindAt.replace("T", " às ")
    : "em breve";
  pushNotification(data, {
    category: "lembrete",
    title: `Lembrete configurado: ${reminder.title}`,
    message: `Programado para ${formatted} (${reminder.leadTime})${reminder.channel !== "app" ? " • Canal WhatsApp aguardando ativação" : ""}.`,
    targetRole: "student",
    className: "2º Ano A",
    activityId: reminder.activityId ?? null,
  });

  persist();
  return structuredClone(reminder);
}

async function updateReminder(
  patch: { id: number } & Partial<Pick<Reminder, "active">>
): Promise<Reminder> {
  const data = load();
  const reminder = data.reminders.find((r) => r.id === Number(patch.id));
  if (!reminder) throw new Error("Lembrete não encontrado");
  if (patch.active !== undefined) reminder.active = Boolean(patch.active);
  persist();
  return structuredClone(reminder);
}

async function deleteReminder(id: number): Promise<{ ok: true }> {
  const data = load();
  data.reminders = data.reminders.filter((r) => r.id !== Number(id));
  persist();
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Operações de Notificações
// ---------------------------------------------------------------------------

async function listNotifications(): Promise<NotificationItem[]> {
  return structuredClone(load().notifications);
}

async function createNotification(input: NotificationInput): Promise<NotificationItem> {
  const data = load();
  const notification: NotificationItem = {
    id: nextId(data, "notification"),
    category: input.category ?? "lembrete",
    title: input.title,
    message: input.message,
    targetRole: input.targetRole ?? "all",
    className: input.className ?? "2º Ano A",
    activityId: input.activityId ?? null,
    read: false,
    createdAt: new Date().toISOString(),
  };
  data.notifications.unshift(notification);
  persist();
  return structuredClone(notification);
}

async function markNotificationRead(id: number): Promise<{ ok: true }> {
  const data = load();
  const n = data.notifications.find((x) => x.id === Number(id));
  if (n) n.read = true;
  persist();
  return { ok: true };
}

async function markAllNotificationsRead(): Promise<{ ok: true }> {
  const data = load();
  data.notifications.forEach((n) => {
    n.read = true;
  });
  persist();
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

/** Limpa o armazenamento local e recria os dados de demonstração. */
async function resetAll(): Promise<{ ok: true }> {
  cache = buildSeedData();
  persist();
  return { ok: true };
}

export const store = {
  listAll,
  listActivities,
  listPlans,
  listReminders,
  listNotifications,

  createActivity,
  updateActivity,
  deleteActivity,

  addStep,
  addStepsBulk,
  updateStep,
  deleteStep,

  createPlan,
  updatePlan,
  deletePlan,

  createReminder,
  updateReminder,
  deleteReminder,

  createNotification,
  markNotificationRead,
  markAllNotificationsRead,

  resetAll,
};
