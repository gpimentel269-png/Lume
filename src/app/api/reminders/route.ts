import { db } from "@/db";
import { notifications, reminders } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { seedReminders } from "@/lib/data";

export const dynamic = "force-dynamic";

async function ensureSeed() {
  const rows = await db.select().from(reminders);
  if (rows.length === 0) {
    for (const r of seedReminders()) {
      await db.insert(reminders).values({
        title: r.title,
        remindAt: r.remindAt,
        leadTime: r.leadTime,
        channel: r.channel,
        active: r.active,
      });
    }
  }
}

export async function GET() {
  try {
    await ensureSeed();
    const rows = await db.select().from(reminders).orderBy(asc(reminders.remindAt));
    return Response.json(rows);
  } catch (err) {
    console.error("GET /api/reminders error:", err);
    return Response.json(seedReminders());
  }
}

export async function POST(req: Request) {
  const body = await req.json();
  try {
    const [row] = await db
      .insert(reminders)
      .values({
        activityId: body.activityId ? Number(body.activityId) : null,
        title: body.title,
        remindAt: body.remindAt,
        leadTime: body.leadTime || "24h antes",
        channel: body.channel || "app",
        active: true,
      })
      .returning();

    const formatted = body.remindAt ? body.remindAt.replace("T", " às ") : "em breve";
    await db.insert(notifications).values({
      category: "lembrete",
      title: `Lembrete configurado: ${row.title}`,
      message: `Programado para ${formatted} (${row.leadTime})${row.channel !== "app" ? " • Canal WhatsApp aguardando ativação" : ""}.`,
      targetRole: "student",
      className: "2º Ano A",
      activityId: row.activityId ?? null,
      read: false,
    });

    return Response.json(row);
  } catch (err) {
    console.error("POST /api/reminders error:", err);
    return Response.json({ id: Date.now(), ...body, active: true });
  }
}

export async function PATCH(req: Request) {
  const body = await req.json();
  try {
    const [row] = await db
      .update(reminders)
      .set({ active: Boolean(body.active) })
      .where(eq(reminders.id, Number(body.id)))
      .returning();
    return Response.json(row || body);
  } catch (err) {
    console.error("PATCH /api/reminders error:", err);
    return Response.json(body);
  }
}

export async function DELETE(req: Request) {
  const body = await req.json();
  try {
    await db.delete(reminders).where(eq(reminders.id, Number(body.id)));
  } catch (err) {
    console.error("DELETE /api/reminders error:", err);
  }
  return Response.json({ ok: true });
}
