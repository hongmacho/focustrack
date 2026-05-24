import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { sessions, NewSession } from "@/lib/schema";
import { calcFocusScore } from "@/lib/focus-analyzer";
import { desc } from "drizzle-orm";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const rows = await getDb().select().from(sessions).orderBy(desc(sessions.createdAt));
    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { category, description, plannedMinutes, actualMinutes, startedAt } = body as {
      category: string;
      description: string;
      plannedMinutes: number;
      actualMinutes: number;
      startedAt: number;
    };

    if (!category) return NextResponse.json({ success: false, error: "category is required" }, { status: 400 });
    if (!actualMinutes || actualMinutes < 1) return NextResponse.json({ success: false, error: "actualMinutes must be at least 1" }, { status: 400 });

    const focusScore = calcFocusScore(category, plannedMinutes ?? actualMinutes, actualMinutes);

    const newRow: NewSession = {
      category,
      description: description?.trim() ?? "",
      plannedMinutes: plannedMinutes ?? actualMinutes,
      actualMinutes,
      focusScore,
      startedAt: startedAt ?? Math.floor(Date.now() / 1000),
    };

    const [created] = await getDb().insert(sessions).values(newRow).returning();
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}
