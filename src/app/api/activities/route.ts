import { db } from "@/db";
import { activities, activitySteps, notifications, reminders } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { seedActivities, suggestStepsForActivity, toISODate, getMonday, addDays } from "@/lib/data";

export const dynamic = "force-dynamic";

async function ensureSeed() {
  const rows = await db.select().from(activities);
  if (rows.length === 0) {
    const seeds = seedActivities();
    const inserted: (typeof activities.$inferSelect)[] = [];
    for (const s of seeds) {
      const [row] = await db
        .insert(activities)
        .values({
          title: s.title,
          description: s.description,
          discipline: s.discipline,
          className: s.className,
          teacherName: s.teacherName,
          publishDate: new Date(s.publishDate),
          dueDate: new Date(s.dueDate),
          type: s.type,
          priority: s.priority,
          status: s.status,
          points: s.points,
        })
        .returning();
      if (row) inserted.push(row);
    }

    // Seed starter steps for the first 2 big assignments so students immediately see progress tracking
    const bigOnes = inserted.filter((a) => a.type === "projeto" || a.type === "trabalho").slice(0, 2);
    for (const act of bigOnes) {
      const suggested = suggestStepsForActivity({
        title: act.title,
        type: act.type as any,
        dueDate: act.dueDate.toISOString(),
      });
      for (let i = 0; i < suggested.length; i++) {
        await db.insert(activitySteps).values({
          activityId: act.id,
          title: suggested[i].title,
          dueDate: suggested[i].dueDate,
          done: i === 0,
          sortOrder: i,
        });
      }
    }
  } else {
    // Ensure seeded steps exist if user upgraded from earlier schema
    const stepRows = await db.select().from(activitySteps);
    if (stepRows.length === 0) {
      const bigOnes = rows.filter((a) => a.type === "projeto" || a.type === "trabalho").slice(0, 2);
      for (const act of bigOnes) {
        const suggested = suggestStepsForActivity({
          title: act.title,
          type: act.type as any,
          dueDate: act.dueDate.toISOString(),
        });
        for (let i = 0; i < suggested.length; i++) {
          await db.insert(activitySteps).values({
            activityId: act.id,
            title: suggested[i].title,
            dueDate: suggested[i].dueDate,
            done: i === 0,
            sortOrder: i,
          });
        }
      }
    }
  }
}

function serializeActivity(
  r: typeof activities.$inferSelect,
  stepsList: (typeof activitySteps.$inferSelect)[] = []
) {
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    discipline: r.discipline,
    className: r.className || "2º Ano A",
    teacherName: r.teacherName,
    publishDate: (r.publishDate ?? r.createdAt ?? new Date()).toISOString(),
    dueDate: r.dueDate.toISOString(),
    type: r.type,
    priority: r.priority,
    status: r.status,
    points: r.points ?? 10,
    steps: stepsList.map((s) => ({
      id: s.id,
      activityId: s.activityId,
      title: s.title,
      dueDate: s.dueDate || "",
      done: s.done,
      sortOrder: s.sortOrder,
    })),
  };
}

export async function GET() {
  try {
    await ensureSeed();
    const [rows, allSteps] = await Promise.all([
      db.select().from(activities).orderBy(asc(activities.dueDate)),
      db.select().from(activitySteps).orderBy(asc(activitySteps.sortOrder), asc(activitySteps.id)),
    ]);
    const stepsByAct = new Map<number, (typeof activitySteps.$inferSelect)[]>();
    for (const s of allSteps) {
      const list = stepsByAct.get(s.activityId) ?? [];
      list.push(s);
      stepsByAct.set(s.activityId, list);
    }
    return Response.json(rows.map((r) => serializeActivity(r, stepsByAct.get(r.id) ?? [])));
  } catch (err) {
    console.error("GET /api/activities error:", err);
    return Response.json(seedActivities().map((a) => ({ ...a, steps: [] })));
  }
}

export async function POST(req: Request) {
  const body = await req.json();
  try {
    const publishDate = body.publishDate ? new Date(body.publishDate) : new Date();
    const dueDate = new Date(body.dueDate);
    const className = body.className || "2º Ano A";

    const [row] = await db
      .insert(activities)
      .values({
        title: body.title,
        description: body.description || "",
        discipline: body.discipline,
        className,
        teacherName: body.teacherName || "Prof. Ricardo Almeida",
        publishDate,
        dueDate,
        type: body.type || "trabalho",
        priority: body.priority || "media",
        status: "pendente",
        points: Number(body.points) || 10,
      })
      .returning();

    // Automatically record notification for students
    await db.insert(notifications).values({
      category: "nova_atividade",
      title: `Nova atividade: ${row.title}`,
      message: `${row.teacherName} cadastrou uma atividade de ${row.discipline} para a turma ${className} com entrega em ${dueDate.toLocaleDateString("pt-BR")}.`,
      targetRole: "all",
      className,
      activityId: row.id,
      read: false,
    });

    // Check weekly concentration for that class and create an informative alert if >= 5
    const sameClass = await db.select().from(activities).where(eq(activities.className, className));
    const mon = getMonday(dueDate);
    const sun = addDays(mon, 6);
    const startIso = toISODate(mon);
    const endIso = toISODate(sun);
    const weekCount = sameClass.filter((a) => {
      const iso = toISODate(a.dueDate);
      return iso >= startIso && iso <= endIso;
    }).length;

    if (weekCount >= 5) {
      await db.insert(notifications).values({
        category: "concentracao",
        title: `Alta concentração detectada (${className})`,
        message: `A semana de ${mon.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} agora possui ${weekCount} entregas programadas. Organize seu plano de estudos com antecedência.`,
        targetRole: "all",
        className,
        activityId: row.id,
        read: false,
      });
    }

    return Response.json(serializeActivity(row, []));
  } catch (err) {
    console.error("POST /api/activities error:", err);
    return Response.json({
      id: Date.now(),
      ...body,
      className: body.className || "2º Ano A",
      publishDate: body.publishDate || new Date().toISOString(),
      status: "pendente",
      steps: [],
    });
  }
}

export async function PATCH(req: Request) {
  const body = await req.json();
  try {
    const [existing] = await db.select().from(activities).where(eq(activities.id, Number(body.id)));
    if (!existing) {
      return Response.json({ error: "Atividade não encontrada" }, { status: 404 });
    }

    const patch: Partial<typeof activities.$inferInsert> = {};
    if (body.title !== undefined) patch.title = body.title;
    if (body.description !== undefined) patch.description = body.description;
    if (body.discipline !== undefined) patch.discipline = body.discipline;
    if (body.className !== undefined) patch.className = body.className;
    if (body.teacherName !== undefined) patch.teacherName = body.teacherName;
    if (body.publishDate !== undefined) patch.publishDate = new Date(body.publishDate);
    if (body.dueDate !== undefined) patch.dueDate = new Date(body.dueDate);
    if (body.type !== undefined) patch.type = body.type;
    if (body.priority !== undefined) patch.priority = body.priority;
    if (body.status !== undefined) patch.status = body.status;
    if (body.points !== undefined) patch.points = Number(body.points);

    const [row] = await db
      .update(activities)
      .set(patch)
      .where(eq(activities.id, Number(body.id)))
      .returning();

    // If deadline changed, record an alteracao_prazo notification
    if (body.dueDate !== undefined) {
      const oldDay = toISODate(existing.dueDate);
      const newDay = toISODate(new Date(body.dueDate));
      if (oldDay !== newDay) {
        await db.insert(notifications).values({
          category: "alteracao_prazo",
          title: `Prazo alterado: ${row.title}`,
          message: `A data de entrega de ${row.discipline} (${row.className}) foi alterada de ${existing.dueDate.toLocaleDateString("pt-BR")} para ${row.dueDate.toLocaleDateString("pt-BR")}.`,
          targetRole: "all",
          className: row.className,
          activityId: row.id,
          read: false,
        });
      }
    }

    const steps = await db
      .select()
      .from(activitySteps)
      .where(eq(activitySteps.activityId, row.id))
      .orderBy(asc(activitySteps.sortOrder), asc(activitySteps.id));

    return Response.json(serializeActivity(row, steps));
  } catch (err) {
    console.error("PATCH /api/activities error:", err);
    return Response.json(body);
  }
}

export async function DELETE(req: Request) {
  const body = await req.json();
  try {
    const id = Number(body.id);
    await db.delete(activitySteps).where(eq(activitySteps.activityId, id));
    await db.delete(reminders).where(eq(reminders.activityId, id));
    await db.delete(activities).where(eq(activities.id, id));
  } catch (err) {
    console.error("DELETE /api/activities error:", err);
  }
  return Response.json({ ok: true });
}
