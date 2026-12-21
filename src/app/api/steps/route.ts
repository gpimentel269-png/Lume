import { db } from "@/db";
import { activitySteps } from "@/db/schema";
import { asc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const activityId = searchParams.get("activityId");
  try {
    const rows = activityId
      ? await db
          .select()
          .from(activitySteps)
          .where(eq(activitySteps.activityId, Number(activityId)))
          .orderBy(asc(activitySteps.sortOrder), asc(activitySteps.id))
      : await db.select().from(activitySteps).orderBy(asc(activitySteps.sortOrder), asc(activitySteps.id));
    return Response.json(rows);
  } catch (err) {
    console.error("GET /api/steps error:", err);
    return Response.json([]);
  }
}

export async function POST(req: Request) {
  const body = await req.json();
  try {
    if (Array.isArray(body.steps)) {
      const created = [];
      const existing = await db
        .select()
        .from(activitySteps)
        .where(eq(activitySteps.activityId, Number(body.activityId)));
      let order = existing.length;
      for (const s of body.steps) {
        const [row] = await db
          .insert(activitySteps)
          .values({
            activityId: Number(body.activityId),
            title: s.title,
            dueDate: s.dueDate || "",
            done: false,
            sortOrder: order++,
          })
          .returning();
        if (row) created.push(row);
      }
      return Response.json({ steps: created });
    }

    const existing = await db
      .select()
      .from(activitySteps)
      .where(eq(activitySteps.activityId, Number(body.activityId)));
    const [row] = await db
      .insert(activitySteps)
      .values({
        activityId: Number(body.activityId),
        title: body.title,
        dueDate: body.dueDate || "",
        done: false,
        sortOrder: existing.length,
      })
      .returning();
    return Response.json(row);
  } catch (err) {
    console.error("POST /api/steps error:", err);
    return Response.json({
      id: Date.now(),
      activityId: Number(body.activityId),
      title: body.title || "Nova etapa",
      dueDate: body.dueDate || "",
      done: false,
      sortOrder: 0,
    });
  }
}

export async function PATCH(req: Request) {
  const body = await req.json();
  try {
    const patch: Partial<typeof activitySteps.$inferInsert> = {};
    if (body.done !== undefined) patch.done = Boolean(body.done);
    if (body.title !== undefined) patch.title = body.title;
    if (body.dueDate !== undefined) patch.dueDate = body.dueDate;

    const [row] = await db
      .update(activitySteps)
      .set(patch)
      .where(eq(activitySteps.id, Number(body.id)))
      .returning();
    return Response.json(row || body);
  } catch (err) {
    console.error("PATCH /api/steps error:", err);
    return Response.json(body);
  }
}

export async function DELETE(req: Request) {
  const body = await req.json();
  try {
    await db.delete(activitySteps).where(eq(activitySteps.id, Number(body.id)));
  } catch (err) {
    console.error("DELETE /api/steps error:", err);
  }
  return Response.json({ ok: true });
}
