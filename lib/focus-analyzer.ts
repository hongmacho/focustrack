import { Session } from "./schema";

export type FocusCategory = "deep_work" | "shallow_work" | "meeting" | "learning" | "break" | "other";

export const CATEGORY_LABELS: Record<FocusCategory, string> = {
  deep_work: "딥워크",
  shallow_work: "일반 업무",
  meeting: "회의",
  learning: "학습",
  break: "휴식",
  other: "기타",
};

export const CATEGORY_COLORS: Record<FocusCategory, string> = {
  deep_work: "bg-blue-100 text-blue-700",
  shallow_work: "bg-gray-100 text-gray-700",
  meeting: "bg-purple-100 text-purple-700",
  learning: "bg-green-100 text-green-700",
  break: "bg-yellow-100 text-yellow-700",
  other: "bg-slate-100 text-slate-600",
};

const CATEGORY_BASE_SCORE: Record<string, number> = {
  deep_work: 100,
  learning: 90,
  shallow_work: 60,
  meeting: 50,
  break: 40,
  other: 65,
};

export function calcFocusScore(category: string, plannedMinutes: number, actualMinutes: number): number {
  const completion = Math.min(actualMinutes / Math.max(plannedMinutes, 1), 1);
  const base = CATEGORY_BASE_SCORE[category] ?? 65;
  return Math.round(completion * base);
}

export interface PeriodStats {
  totalMinutes: number;
  deepMinutes: number;
  sessionCount: number;
  avgFocusScore: number;
  byCategory: Record<string, number>;
}

function dayKey(ts: number): string {
  return new Date(ts * 1000).toISOString().slice(0, 10);
}

export function computeStats(sessions: Session[]): { today: PeriodStats; week: PeriodStats; all: PeriodStats } {
  const todayKey = new Date().toISOString().slice(0, 10);
  const weekAgo = Date.now() / 1000 - 7 * 86400;

  const make = (): PeriodStats => ({ totalMinutes: 0, deepMinutes: 0, sessionCount: 0, avgFocusScore: 0, byCategory: {} });

  const today = make();
  const week = make();
  const all = make();

  function add(stats: PeriodStats, s: Session) {
    stats.totalMinutes += s.actualMinutes;
    stats.sessionCount++;
    stats.avgFocusScore += s.focusScore;
    stats.byCategory[s.category] = (stats.byCategory[s.category] ?? 0) + s.actualMinutes;
    if (s.category === "deep_work") stats.deepMinutes += s.actualMinutes;
  }

  for (const s of sessions) {
    add(all, s);
    if (s.startedAt >= weekAgo) add(week, s);
    if (dayKey(s.startedAt) === todayKey) add(today, s);
  }

  for (const stats of [today, week, all]) {
    if (stats.sessionCount > 0) stats.avgFocusScore = Math.round(stats.avgFocusScore / stats.sessionCount);
  }

  return { today, week, all };
}
