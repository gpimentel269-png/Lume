import { db } from "@/db";
import { studyPlans } from "@/db/schema";
import { eq } from "drizzle-orm";
import { seedPlans } from "@/lib/data";

export const dynamic = "force-dynamic";

async function ensureSeed() {
  const rows = await db.select().from(studyPlans);
  if (rows.length === 0) {
    for (const s of seedPlans()) {
      await db.insert(studyPlans).values({ title: s.title, discipline: s.discipline, date: s.date, time: s.time, duration: s.duration, type: s.type, done: s.done });
    }
  }
}

export async function GET() {
  try {
    await ensureSeed();
    const rows = await db.select().from(studyPlans).orderBy(studyPlans.date);
    return Response.json(rows);
  } catch {
    return Response.json(seedPlans());
  }
}

export async function POST(req: Request) {
  const body = await req.json();
  try {
    const [row] = await db.insert(studyPlans).values({
      title: body.title, discipline: body.discipline, date: body.date, time: body.time, duration: body.duration, type: body.type, done: false
    }).returning();
    return Response.json(row);
  } catch {
    return Response.json({ id: Date.now(), ...body, done: false });
  }
}

export async function PATCH(req: Request) {
  const body = await req.json();
  try {
    const [row] = await db.update(studyPlans).set({ done: body.done }).where(eq(studyPlans.id, body.id)).returning();
    return Response.json(row || body);
  } catch { return Response.json(body); }
}

export async function DELETE(req: Request) {
  const body = await req.json();
  try { await db.delete(studyPlans).where(eq(studyPlans.id, body.id)); } catch {}
  return Response.json({ ok: true });
}
