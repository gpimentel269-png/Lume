import {
  Activity,
  ActivityType,
  Priority,
  addDays,
  daysUntil,
  formatDate,
  suggestStepsForActivity,
  toISODate,
} from "@/lib/data";

/**
 * Arquitetura preparada para futura integração com provedor de IA (OpenAI, Gemini, Claude, etc.).
 * Enquanto nenhuma chave/provedor externo estiver configurado no servidor, o LUME opera
 * exclusivamente no modo "Regras Locais", de forma transparente, sem simular IA generativa.
 */
export interface AIStatusInfo {
  configured: boolean;
  providerName: string | null;
  mode: "local_rules" | "external_llm";
  noticeParserReady: boolean;
  message: string;
}

export interface AcademicNoticeDraft {
  draftId: string;
  source: "AVA SENAI (Autorizado)" | "Coordenação (E-mail autorizado)" | "Mural da Turma";
  rawNotice: string;
  suggestedTitle: string;
  suggestedDiscipline: string;
  suggestedType: ActivityType;
  suggestedPriority: Priority;
  suggestedDueDate: string; // ISO
  suggestedClassName: string;
  suggestedTeacher: string;
  requiresUserConfirmation: true;
}

export interface LumeAIProvider {
  getStatus(): Promise<AIStatusInfo>;
  parseAuthorizedNotice?(rawText: string): Promise<AcademicNoticeDraft[]>;
}

export interface WeeklySuggestionSlot {
  activityId: number;
  title: string;
  discipline: string;
  date: string; // YYYY-MM-DD
  time: string;
  duration: number;
  reason: string;
}

export interface PriorityRankedItem {
  activity: Activity;
  score: number;
  bucket: "Fazer primeiro" | "Agendar esta semana" | "Acompanhar com calma";
  reason: string;
}

export function getLocalAssistantStatus(): AIStatusInfo {
  return {
    configured: false,
    providerName: null,
    mode: "local_rules",
    noticeParserReady: false,
    message:
      "Integração externa de IA ainda não configurada. O assistente está operando com motor local de organização baseado nos seus prazos e prioridades reais.",
  };
}

export function rankPriorities(activities: Activity[]): PriorityRankedItem[] {
  const pending = activities.filter((a) => a.status !== "concluida");
  return pending
    .map((a) => {
      const d = daysUntil(a.dueDate);
      let score = 0;
      if (d < 0) score += 60;
      else if (d === 0) score += 50;
      else if (d <= 2) score += 40;
      else if (d <= 5) score += 24;
      else score += 10;

      if (a.priority === "alta") score += 25;
      else if (a.priority === "media") score += 14;
      else score += 5;

      if (a.type === "prova" || a.type === "projeto") score += 12;

      const bucket: PriorityRankedItem["bucket"] =
        score >= 55 ? "Fazer primeiro" : score >= 32 ? "Agendar esta semana" : "Acompanhar com calma";

      const reasons: string[] = [];
      if (d < 0) reasons.push(`atrasada há ${Math.abs(d)} dia(s)`);
      else if (d === 0) reasons.push("vence hoje");
      else if (d <= 2) reasons.push(`vence em ${d} dia(s)`);
      else reasons.push(`entrega em ${formatDate(a.dueDate)}`);

      if (a.priority === "alta") reasons.push("prioridade alta");
      if (a.type === "prova") reasons.push("avaliação presencial");
      if (a.type === "projeto") reasons.push("trabalho extenso");

      return {
        activity: a,
        score,
        bucket,
        reason: reasons.join(" • "),
      };
    })
    .sort((x, y) => y.score - x.score);
}

export function buildWeeklyOrganization(activities: Activity[]): WeeklySuggestionSlot[] {
  const ranked = rankPriorities(activities).slice(0, 5);
  const now = new Date();
  const times = ["19:00", "20:00", "18:30", "19:30", "18:00"];
  return ranked.map((item, idx) => {
    const daysLeft = Math.max(0, daysUntil(item.activity.dueDate));
    const offset = Math.min(idx, Math.max(0, daysLeft - 1));
    const date = toISODate(addDays(now, offset));
    const duration = item.activity.type === "projeto" || item.activity.type === "prova" ? 60 : 45;
    return {
      activityId: item.activity.id,
      title: `Foco: ${item.activity.title}`,
      discipline: item.activity.discipline,
      date,
      time: times[idx % times.length],
      duration,
      reason: item.reason,
    };
  });
}

export function buildStepBreakdown(activity: Activity) {
  return suggestStepsForActivity(activity);
}

/**
 * Exemplos estáticos para demonstrar o fluxo de confirmação obrigatória do usuário
 * que será conectado à futura integração de leitura de avisos acadêmicos autorizados.
 */
export function getNoticeWorkflowExamples(): AcademicNoticeDraft[] {
  const now = new Date();
  const inSixDays = addDays(now, 6);
  inSixDays.setHours(23, 0, 0, 0);
  const inElevenDays = addDays(now, 11);
  inElevenDays.setHours(18, 0, 0, 0);

  return [
    {
      draftId: "demo-notice-1",
      source: "AVA SENAI (Autorizado)",
      rawNotice:
        "Aviso do Prof. Ricardo (Banco de Dados): Turma 2º Ano A, entregar o script de normalização e consultas agregadas até a próxima semana às 23h.",
      suggestedTitle: "Entrega: Script de Normalização e Consultas SQL",
      suggestedDiscipline: "Banco de Dados",
      suggestedType: "exercicio",
      suggestedPriority: "media",
      suggestedDueDate: inSixDays.toISOString(),
      suggestedClassName: "2º Ano A",
      suggestedTeacher: "Prof. Ricardo Almeida",
      requiresUserConfirmation: true,
    },
    {
      draftId: "demo-notice-2",
      source: "Coordenação (E-mail autorizado)",
      rawNotice:
        "Comunicado Projeto Integrador — 2º Ano A: Entrega parcial da documentação de arquitetura e slides de pitch marcada para a semana que vem.",
      suggestedTitle: "Documentação de Arquitetura + Pitch Parcial",
      suggestedDiscipline: "Projeto Integrador",
      suggestedType: "projeto",
      suggestedPriority: "alta",
      suggestedDueDate: inElevenDays.toISOString(),
      suggestedClassName: "2º Ano A",
      suggestedTeacher: "Profa. Camila Duarte",
      requiresUserConfirmation: true,
    },
  ];
}
