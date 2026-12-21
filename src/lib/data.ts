export type Role = "student" | "teacher";
export type ActivityType = "prova" | "trabalho" | "exercicio" | "projeto" | "leitura";
export type Priority = "alta" | "media" | "baixa";
export type Status = "pendente" | "concluida" | "atrasada";
export type ConcentrationLevel = "baixa" | "media" | "alta";
export type NotificationCategory =
  | "prazo_proximo"
  | "nova_atividade"
  | "alteracao_prazo"
  | "lembrete"
  | "concentracao";

export interface ActivityStep {
  id: number;
  activityId: number;
  title: string;
  dueDate?: string;
  done: boolean;
  sortOrder: number;
}

export interface Activity {
  id: number;
  title: string;
  description: string;
  discipline: string;
  className: string;
  teacherName: string;
  publishDate: string; // ISO
  dueDate: string; // ISO
  type: ActivityType;
  priority: Priority;
  status: Status;
  points: number;
  steps?: ActivityStep[];
}

export interface StudyPlan {
  id: number;
  activityId?: number | null;
  title: string;
  discipline: string;
  date: string; // YYYY-MM-DD
  time: string;
  duration: number;
  type: string;
  done: boolean;
}

export interface Reminder {
  id: number;
  activityId?: number | null;
  title: string;
  remindAt: string; // YYYY-MM-DDTHH:mm
  leadTime: string;
  channel: "app" | "whatsapp_future" | "both";
  active: boolean;
}

export interface NotificationItem {
  id: number;
  category: NotificationCategory;
  title: string;
  message: string;
  targetRole: "all" | "student" | "teacher";
  className: string;
  activityId?: number | null;
  read: boolean;
  createdAt: string;
  synthetic?: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  role: Role;
  course: string;
  className: string;
  avatarColor: string;
  whatsappNumber?: string;
  whatsappEnabled?: boolean;
}

export interface WeekBucket {
  index: number;
  label: string;
  rangeLabel: string;
  startIso: string;
  endIso: string;
  activities: Activity[];
  count: number;
  level: ConcentrationLevel;
  disciplines: string[];
}

export const CLASSES_LIST = ["2º Ano A", "2º Ano B", "1º Ano A"];

export const DISCIPLINES: Record<string, { color: string; bg: string; text: string; dot: string }> = {
  "Desenvolvimento Web": { color: "#8B5CF6", bg: "bg-violet-500/15", text: "text-violet-300", dot: "bg-violet-400" },
  "Banco de Dados": { color: "#22D3EE", bg: "bg-cyan-500/15", text: "text-cyan-300", dot: "bg-cyan-400" },
  "Redes de Computadores": { color: "#EC4899", bg: "bg-pink-500/15", text: "text-pink-300", dot: "bg-pink-400" },
  "Matemática Aplicada": { color: "#F59E0B", bg: "bg-amber-500/15", text: "text-amber-300", dot: "bg-amber-400" },
  "Inglês Técnico": { color: "#34D399", bg: "bg-emerald-500/15", text: "text-emerald-300", dot: "bg-emerald-400" },
  "Projeto Integrador": { color: "#60A5FA", bg: "bg-blue-500/15", text: "text-blue-300", dot: "bg-blue-400" },
};

export const DISCIPLINE_LIST = Object.keys(DISCIPLINES);

export function daysUntil(iso: string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const d = new Date(iso);
  d.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - now.getTime()) / 86400000);
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", weekday: "short" });
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

export function formatDateFull(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDays(base: Date, n: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d;
}

export function getMonday(base: Date): Date {
  const d = new Date(base);
  d.setHours(0, 0, 0, 0);
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  return d;
}

export function classifyConcentration(count: number): ConcentrationLevel {
  if (count >= 5) return "alta";
  if (count >= 3) return "media";
  return "baixa";
}

export function getConcentrationMeta(level: ConcentrationLevel) {
  if (level === "alta") {
    return {
      label: "Alta concentração",
      short: "Alta",
      color: "#EC4899",
      badgeColor: "pink" as const,
      bg: "bg-pink-500/15 border-pink-400/35 text-pink-300",
      bar: "linear-gradient(180deg, #EC4899, #EF4444)",
      description: "Muitos prazos concentrados nesta semana. Recomendamos antecipar entregas e dividir trabalhos maiores.",
    };
  }
  if (level === "media") {
    return {
      label: "Média concentração",
      short: "Média",
      color: "#F59E0B",
      badgeColor: "amber" as const,
      bg: "bg-amber-500/15 border-amber-400/35 text-amber-300",
      bar: "linear-gradient(180deg, #F59E0B, #8B5CF6)",
      description: "Volume moderado de entregas. Um bom planejamento semanal mantém tudo tranquilo.",
    };
  }
  return {
    label: "Baixa concentração",
    short: "Baixa",
    color: "#34D399",
    badgeColor: "emerald" as const,
    bg: "bg-emerald-500/15 border-emerald-400/35 text-emerald-300",
    bar: "linear-gradient(180deg, #22D3EE, #34D399)",
    description: "Semana leve e equilibrada. Ótimo momento para adiantar projetos da semana seguinte.",
  };
}

export function getWeekBuckets(list: Activity[], numWeeks = 5): WeekBucket[] {
  const monday = getMonday(new Date());
  const buckets: WeekBucket[] = [];
  for (let w = 0; w < numWeeks; w++) {
    const start = addDays(monday, w * 7);
    const end = addDays(start, 6);
    end.setHours(23, 59, 59, 999);
    const startIso = toISODate(start);
    const endIso = toISODate(end);
    const acts = list.filter((a) => {
      const dIso = toISODate(new Date(a.dueDate));
      return dIso >= startIso && dIso <= endIso;
    });
    const disciplines = Array.from(new Set(acts.map((a) => a.discipline)));
    buckets.push({
      index: w,
      label: w === 0 ? "Esta semana" : w === 1 ? "Próx. semana" : `Semana +${w}`,
      rangeLabel: `${formatDateShort(start.toISOString())} – ${formatDateShort(end.toISOString())}`,
      startIso,
      endIso,
      activities: acts,
      count: acts.length,
      level: classifyConcentration(acts.length),
      disciplines,
    });
  }
  return buckets;
}

export function getCongestedWindows(list: Activity[]): { startDate: string; endDate: string; activities: Activity[] }[] {
  const pending = list
    .filter((a) => a.status !== "concluida" && daysUntil(a.dueDate) >= -1)
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  const clusters: { startDate: string; endDate: string; activities: Activity[] }[] = [];
  let i = 0;
  while (i < pending.length) {
    const anchor = new Date(pending[i].dueDate);
    const group = pending.filter((a) => {
      const diff = (new Date(a.dueDate).getTime() - anchor.getTime()) / 86400000;
      return diff >= 0 && diff <= 3;
    });
    if (group.length >= 3) {
      clusters.push({
        startDate: group[0].dueDate,
        endDate: group[group.length - 1].dueDate,
        activities: group,
      });
      i += group.length;
    } else {
      i += 1;
    }
  }
  return clusters;
}

export function suggestStepsForActivity(a: Pick<Activity, "title" | "type" | "dueDate">): { title: string; dueDate: string }[] {
  const due = new Date(a.dueDate);
  const mkDay = (before: number) => {
    const target = addDays(due, -before);
    const today = new Date();
    return toISODate(target < today ? today : target);
  };
  if (a.type === "projeto") {
    return [
      { title: "Definir escopo, requisitos e estrutura do projeto", dueDate: mkDay(5) },
      { title: "Desenvolver protótipo e funcionalidades principais", dueDate: mkDay(3) },
      { title: "Testar, corrigir ajustes e finalizar documentação", dueDate: mkDay(2) },
      { title: "Preparar apresentação e revisar entrega final", dueDate: mkDay(1) },
    ];
  }
  if (a.type === "trabalho") {
    return [
      { title: "Ler enunciado e separar referências/materiais", dueDate: mkDay(4) },
      { title: "Construir primeira versão (rascunho funcional)", dueDate: mkDay(2) },
      { title: "Revisar critérios de avaliação e formatar entrega", dueDate: mkDay(1) },
    ];
  }
  if (a.type === "prova") {
    return [
      { title: "Mapear tópicos cobrados e revisar anotações", dueDate: mkDay(3) },
      { title: "Resolver lista de exercícios de fixação", dueDate: mkDay(2) },
      { title: "Revisão relâmpago dos pontos de maior dificuldade", dueDate: mkDay(1) },
    ];
  }
  if (a.type === "exercicio") {
    return [
      { title: "Revisar conceitos-chave da aula", dueDate: mkDay(2) },
      { title: "Resolver primeira metade dos exercícios", dueDate: mkDay(1) },
      { title: "Concluir exercícios restantes e conferir respostas", dueDate: mkDay(0) },
    ];
  }
  return [
    { title: "Fazer leitura completa destacando pontos principais", dueDate: mkDay(2) },
    { title: "Redigir resumo estruturado e revisar entrega", dueDate: mkDay(1) },
  ];
}

export function seedActivities(): Activity[] {
  const now = new Date();
  const mk = (offset: number, hour: number) => {
    const d = addDays(now, offset);
    d.setHours(hour, 0, 0, 0);
    return d.toISOString();
  };
  return [
    {
      id: 1,
      title: "Prova de Banco de Dados — SQL Avançado",
      description: "Prova presencial sobre JOINs, subconsultas, índices e otimização de consultas. Tragam caderno de rascunho.",
      discipline: "Banco de Dados",
      className: "2º Ano A",
      teacherName: "Prof. Ricardo Almeida",
      publishDate: mk(-5, 10),
      dueDate: mk(2, 8),
      type: "prova",
      priority: "alta",
      status: "pendente",
      points: 10,
    },
    {
      id: 2,
      title: "Trabalho: Landing Page com React",
      description: "Criar uma landing page responsiva em React + Tailwind para uma startup fictícia. Entregar repositório e link de deploy.",
      discipline: "Desenvolvimento Web",
      className: "2º Ano A",
      teacherName: "Profa. Camila Duarte",
      publishDate: mk(-4, 14),
      dueDate: mk(4, 23),
      type: "trabalho",
      priority: "alta",
      status: "pendente",
      points: 10,
    },
    {
      id: 3,
      title: "Lista de Exercícios — Redes OSI",
      description: "Resolver 15 exercícios sobre modelo OSI, TCP/IP e protocolos. Entrega em PDF no AVA.",
      discipline: "Redes de Computadores",
      className: "2º Ano A",
      teacherName: "Prof. Ricardo Almeida",
      publishDate: mk(-3, 9),
      dueDate: mk(1, 18),
      type: "exercicio",
      priority: "media",
      status: "pendente",
      points: 5,
    },
    {
      id: 4,
      title: "Projeto Integrador — Protótipo LUME",
      description: "Entrega do protótipo funcional do projeto integrador com documentação técnica e apresentação de 5 minutos.",
      discipline: "Projeto Integrador",
      className: "2º Ano A",
      teacherName: "Profa. Camila Duarte",
      publishDate: mk(-7, 10),
      dueDate: mk(8, 17),
      type: "projeto",
      priority: "alta",
      status: "pendente",
      points: 10,
    },
    {
      id: 5,
      title: "Leitura: Clean Code — Cap. 3",
      description: "Leitura do capítulo 3 e resumo de 1 página com 3 boas práticas aplicáveis ao seu código.",
      discipline: "Desenvolvimento Web",
      className: "2º Ano A",
      teacherName: "Profa. Camila Duarte",
      publishDate: mk(-2, 16),
      dueDate: mk(3, 23),
      type: "leitura",
      priority: "baixa",
      status: "pendente",
      points: 3,
    },
    {
      id: 6,
      title: "Prova de Matemática — Funções",
      description: "Prova sobre funções de primeiro e segundo grau, vértice e aplicações práticas em lógica computacional.",
      discipline: "Matemática Aplicada",
      className: "2º Ano A",
      teacherName: "Prof. Eduardo Santos",
      publishDate: mk(-3, 8),
      dueDate: mk(5, 9),
      type: "prova",
      priority: "alta",
      status: "pendente",
      points: 10,
    },
    {
      id: 7,
      title: "Apresentação em Inglês — Tech Talk",
      description: "Apresentação de 3 minutos em inglês sobre uma tecnologia que você admira. Slides em inglês.",
      discipline: "Inglês Técnico",
      className: "2º Ano A",
      teacherName: "Teacher Julia Prado",
      publishDate: mk(-2, 11),
      dueDate: mk(9, 14),
      type: "trabalho",
      priority: "media",
      status: "pendente",
      points: 8,
    },
    {
      id: 8,
      title: "Modelagem ER — Diagrama Completo",
      description: "Criar diagrama entidade-relacionamento de um sistema de biblioteca com normalização até 3FN.",
      discipline: "Banco de Dados",
      className: "2º Ano A",
      teacherName: "Prof. Ricardo Almeida",
      publishDate: mk(-10, 10),
      dueDate: mk(-1, 23),
      type: "trabalho",
      priority: "media",
      status: "concluida",
      points: 8,
    },
    {
      id: 9,
      title: "Quiz Redes — Subnetting",
      description: "Quiz online de 10 questões sobre máscaras de sub-rede e cálculo de hosts.",
      discipline: "Redes de Computadores",
      className: "2º Ano A",
      teacherName: "Prof. Ricardo Almeida",
      publishDate: mk(-9, 10),
      dueDate: mk(-2, 23),
      type: "prova",
      priority: "baixa",
      status: "concluida",
      points: 5,
    },
    {
      id: 10,
      title: "Exercícios de Lógica — Algoritmos",
      description: "Resolver exercícios de lógica proposicional e estruturas de repetição.",
      discipline: "Matemática Aplicada",
      className: "2º Ano A",
      teacherName: "Prof. Eduardo Santos",
      publishDate: mk(-4, 15),
      dueDate: mk(0, 23),
      type: "exercicio",
      priority: "alta",
      status: "pendente",
      points: 5,
    },
    {
      id: 11,
      title: "Trabalho: API REST com Node",
      description: "Desenvolver API REST completa com autenticação JWT e documentação de endpoints.",
      discipline: "Desenvolvimento Web",
      className: "2º Ano A",
      teacherName: "Profa. Camila Duarte",
      publishDate: mk(-1, 13),
      dueDate: mk(10, 23),
      type: "projeto",
      priority: "media",
      status: "pendente",
      points: 10,
    },
    {
      id: 12,
      title: "Revisão — Vocabulário Técnico",
      description: "Estudar vocabulário técnico da unidade 4: hardware, software e troubleshooting.",
      discipline: "Inglês Técnico",
      className: "2º Ano A",
      teacherName: "Teacher Julia Prado",
      publishDate: mk(0, 8),
      dueDate: mk(15, 18),
      type: "leitura",
      priority: "baixa",
      status: "pendente",
      points: 3,
    },
    {
      id: 13,
      title: "Seminário de Segurança em Redes",
      description: "Apresentação em dupla sobre firewall, VPN e boas práticas de segurança corporativa.",
      discipline: "Redes de Computadores",
      className: "2º Ano A",
      teacherName: "Prof. Ricardo Almeida",
      publishDate: mk(0, 10),
      dueDate: mk(17, 15),
      type: "trabalho",
      priority: "media",
      status: "pendente",
      points: 8,
    },
    {
      id: 14,
      title: "Laboratório SQL — Triggers e Views",
      description: "Atividade prática guiada em laboratório com scripts de criação de views e triggers.",
      discipline: "Banco de Dados",
      className: "2º Ano B",
      teacherName: "Prof. Ricardo Almeida",
      publishDate: mk(-1, 9),
      dueDate: mk(6, 18),
      type: "exercicio",
      priority: "media",
      status: "pendente",
      points: 6,
    },
  ];
}

export function seedNotifications(): NotificationItem[] {
  return [
    {
      id: 1,
      category: "nova_atividade",
      title: "Nova atividade: Prova de Banco de Dados — SQL Avançado",
      message: "Prof. Ricardo Almeida publicou a avaliação para a turma 2º Ano A. Confira o conteúdo e planeje sua revisão.",
      targetRole: "all",
      className: "2º Ano A",
      activityId: null,
      read: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 2,
      category: "concentracao",
      title: "Alta concentração de atividades nesta semana",
      message: "Foram identificadas múltiplas entregas de disciplinas diferentes nos próximos dias. Abra o Termômetro de Acúmulo para se organizar.",
      targetRole: "all",
      className: "2º Ano A",
      activityId: null,
      read: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 3,
      category: "alteracao_prazo",
      title: "Prazo atualizado: Trabalho Landing Page com React",
      message: "Profa. Camila Duarte estendeu o horário de entrega até 23h00 para facilitar a organização da turma.",
      targetRole: "student",
      className: "2º Ano A",
      activityId: null,
      read: true,
      createdAt: new Date().toISOString(),
    },
  ];
}

export function seedPlans(): StudyPlan[] {
  const now = new Date();
  const d = (offset: number) => toISODate(addDays(now, offset));
  return [
    { id: 1, title: "Revisão SQL — JOINs e Subconsultas", discipline: "Banco de Dados", date: d(0), time: "19:00", duration: 50, type: "Estudo", done: false },
    { id: 2, title: "Foco: Landing Page React", discipline: "Desenvolvimento Web", date: d(0), time: "20:30", duration: 90, type: "Foco", done: false },
    { id: 3, title: "Exercícios Redes OSI", discipline: "Redes de Computadores", date: d(1), time: "18:00", duration: 60, type: "Estudo", done: false },
    { id: 4, title: "Revisão Funções — Matemática", discipline: "Matemática Aplicada", date: d(2), time: "19:30", duration: 50, type: "Revisão", done: false },
    { id: 5, title: "Protótipo Projeto Integrador", discipline: "Projeto Integrador", date: d(3), time: "17:00", duration: 120, type: "Foco", done: false },
    { id: 6, title: "Inglês — Tech Talk Slides", discipline: "Inglês Técnico", date: d(4), time: "19:00", duration: 45, type: "Estudo", done: false },
  ];
}

export function seedReminders(): Reminder[] {
  const now = new Date();
  const d = (offset: number, hour: string) => `${toISODate(addDays(now, offset))}T${hour}`;
  return [
    { id: 1, title: "Revisar consultas SQL antes da prova", remindAt: d(1, "18:00"), leadTime: "24h antes", channel: "app", active: true },
    { id: 2, title: "Subir deploy da Landing Page no GitHub", remindAt: d(3, "19:00"), leadTime: "24h antes", channel: "both", active: true },
    { id: 3, title: "Finalizar slide do Tech Talk de Inglês", remindAt: d(6, "17:30"), leadTime: "48h antes", channel: "app", active: true },
  ];
}

export const STUDENTS_TEACHER = [
  { name: "Ana Clara Mendes", className: "2º Ano A", progress: 78, pending: 4, overdue: 0, thermometer: 32, avatar: "#8B5CF6" },
  { name: "João Pedro Lima", className: "2º Ano A", progress: 45, pending: 8, overdue: 2, thermometer: 78, avatar: "#22D3EE" },
  { name: "Mariana Souza", className: "2º Ano A", progress: 92, pending: 2, overdue: 0, thermometer: 18, avatar: "#EC4899" },
  { name: "Lucas Ferreira", className: "2º Ano A", progress: 61, pending: 6, overdue: 1, thermometer: 64, avatar: "#F59E0B" },
  { name: "Beatriz Oliveira", className: "2º Ano A", progress: 84, pending: 3, overdue: 0, thermometer: 27, avatar: "#34D399" },
  { name: "Gabriel Santos", className: "2º Ano A", progress: 38, pending: 9, overdue: 3, thermometer: 89, avatar: "#60A5FA" },
  { name: "Fernanda Costa", className: "2º Ano B", progress: 71, pending: 5, overdue: 0, thermometer: 41, avatar: "#A78BFA" },
  { name: "Rafael Almeida", className: "2º Ano B", progress: 55, pending: 7, overdue: 1, thermometer: 71, avatar: "#F472B6" },
];

export const ACHIEVEMENTS = [
  { id: 1, title: "Primeira Semana", desc: "7 dias seguidos no LUME", icon: "🔥", unlocked: true },
  { id: 2, title: "Sem Procrastinar", desc: "5 tarefas entregues antes do prazo", icon: "⚡", unlocked: true },
  { id: 3, title: "Foco Total", desc: "10 sessões de estudo concluídas", icon: "🎯", unlocked: true },
  { id: 4, title: "Mestre das Etapas", desc: "Divida 3 trabalhos em microetapas", icon: "🧩", unlocked: true },
  { id: 5, title: "Equilíbrio", desc: "Termômetro abaixo de 35 por 7 dias", icon: "🌿", unlocked: false },
  { id: 6, title: "Topo da Turma", desc: "Progresso acima de 90%", icon: "🏆", unlocked: false },
];
