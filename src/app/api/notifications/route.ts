import { db } from "@/db";
import { notifications } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

async function ensureSeed() {
  const rows = await db.select().from(notifications);
  if (rows.length === 0) {
    const starter = [
      {
        category: "nova_atividade",
        title: "Nova atividade: Prova de Banco de Dados — SQL Avançado",
        message: "Prof. Ricardo Almeida publicou a avaliação para a turma 2º Ano A. Confira o conteúdo e planeje sua revisão.",
        targetRole: "all",
        className: "2º Ano A",
        read: false,
      },
      {
        category: "concentracao",
        title: "Alta concentração de atividades nesta semana",
        message: "Foram identificadas múltiplas entregas de disciplinas diferentes nos próximos dias. Abra o Termômetro de Acúmulo para se organizar.",
        targetRole: "all",
        className: "2º Ano A",
        read: false,
      },
      {
        category: "alteracao_prazo",
        title: "Prazo atualizado: Trabalho Landing Page com React",
        message: "Profa. Camila Duarte estendeu o horário de entrega até 23h00 para facilitar a organização da turma.",
        targetRole: "student",
        className: "2º Ano A",
        read: true,
      },
    ];
    for (const n of starter) {
      await db.insert(notifications).values(n);
    }
  }
}

export async function GET() {
  try {
    await ensureSeed();
    const rows = await db
      .select()
      .from(notifications)
      .orderBy(desc(notifications.createdAt), desc(notifications.id));
    return Response.json(
      rows.map((r) => ({
        ...r,
        createdAt: (r.createdAt ?? new Date()).toISOString(),
      }))
    );
  } catch (err) {
    console.error("GET /api/notifications error:", err);
    return Response.json([]);
  }
}

export async function POST(req: Request) {
  const body = await req.json();
  try {
    const [row] = await db
      .insert(notifications)
      .values({
        category: body.category || "lembrete",
        title: body.title,
        message: body.message,
        targetRole: body.targetRole || "all",
        className: body.className || "2º Ano A",
        activityId: body.activityId ? Number(body.activityId) : null,
        read: false,
      })
      .returning();
    return Response.json({ ...row, createdAt: (row.createdAt ?? new Date()).toISOString() });
  } catch (err) {
    console.error("POST /api/notifications error:", err);
    return Response.json({ id: Date.now(), ...body, read: false, createdAt: new Date().toISOString() });
  }
}

export async function PATCH(req: Request) {
  const body = await req.json();
  try {
    if (body.markAllRead) {
      await db.update(notifications).set({ read: true });
      return Response.json({ ok: true });
    }
    const [row] = await db
      .update(notifications)
      .set({ read: body.read !== undefined ? Boolean(body.read) : true })
      .where(eq(notifications.id, Number(body.id)))
      .returning();
    return Response.json(row ? { ...row, createdAt: (row.createdAt ?? new Date()).toISOString() } : body);
  } catch (err) {
    console.error("PATCH /api/notifications error:", err);
    return Response.json({ ok: false });
  }
}
