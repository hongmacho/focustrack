"use client";

import { useState, useEffect, useCallback } from "react";
import { Session } from "@/lib/schema";
import { FocusCategory, CATEGORY_LABELS, CATEGORY_COLORS, computeStats } from "@/lib/focus-analyzer";

const CATEGORIES: { value: FocusCategory; label: string }[] = [
  { value: "deep_work", label: "딥워크" },
  { value: "learning", label: "학습" },
  { value: "shallow_work", label: "일반 업무" },
  { value: "meeting", label: "회의" },
  { value: "break", label: "휴식" },
  { value: "other", label: "기타" },
];

interface ActiveSession {
  category: FocusCategory;
  description: string;
  plannedMinutes: number;
  startedAt: number;
}

const LS_KEY = "focustrack_active";

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function HomePage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<ActiveSession | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<{ category: FocusCategory; description: string; plannedMinutes: number }>({
    category: "deep_work",
    description: "",
    plannedMinutes: 25,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(LS_KEY);
    if (stored) {
      try { setActive(JSON.parse(stored)); } catch {}
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    const update = () => setElapsed(Math.floor(Date.now() / 1000) - active.startedAt);
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [active]);

  const loadSessions = useCallback(async () => {
    const res = await fetch("/api/sessions");
    const json = await res.json();
    if (json.success) setSessions(json.data);
    setLoading(false);
  }, []);

  useEffect(() => { loadSessions(); }, [loadSessions]);

  function startSession() {
    const sess: ActiveSession = {
      category: form.category,
      description: form.description,
      plannedMinutes: form.plannedMinutes,
      startedAt: Math.floor(Date.now() / 1000),
    };
    localStorage.setItem(LS_KEY, JSON.stringify(sess));
    setActive(sess);
    setShowForm(false);
  }

  async function endSession() {
    if (!active) return;
    setSaving(true);
    const actualMinutes = Math.max(1, Math.round(elapsed / 60));
    await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: active.category,
        description: active.description,
        plannedMinutes: active.plannedMinutes,
        actualMinutes,
        startedAt: active.startedAt,
      }),
    });
    localStorage.removeItem(LS_KEY);
    setActive(null);
    setElapsed(0);
    setSaving(false);
    await loadSessions();
  }

  function cancelSession() {
    localStorage.removeItem(LS_KEY);
    setActive(null);
    setElapsed(0);
  }

  const stats = computeStats(sessions);
  const plannedSecs = (active?.plannedMinutes ?? 25) * 60;
  const progress = active ? Math.min(elapsed / plannedSecs, 1) : 0;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">FocusTrack</h1>
          <p className="text-sm text-muted-foreground mt-1">딥워크 세션을 기록하고 집중도를 분석합니다.</p>
        </div>
        {!active && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="bg-primary text-primary-foreground rounded px-4 py-2 text-sm font-medium"
          >
            {showForm ? "취소" : "세션 시작"}
          </button>
        )}
      </div>

      {active && (
        <div className="border-2 border-primary/30 rounded-xl p-6 bg-primary/5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className={`text-xs px-2 py-0.5 rounded-full ${CATEGORY_COLORS[active.category]}`}>
                {CATEGORY_LABELS[active.category]}
              </span>
              {active.description && (
                <p className="text-sm mt-1 font-medium">{active.description}</p>
              )}
            </div>
            <div className="text-right">
              <div className="text-3xl font-mono font-bold">{formatTime(elapsed)}</div>
              <div className="text-xs text-muted-foreground mt-0.5">목표 {active.plannedMinutes}분</div>
            </div>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-1000"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
          <div className="flex gap-2 justify-end">
            <button
              onClick={cancelSession}
              className="text-sm text-muted-foreground hover:text-foreground border rounded px-3 py-1.5"
            >
              취소
            </button>
            <button
              onClick={endSession}
              disabled={saving}
              className="text-sm bg-primary text-primary-foreground rounded px-4 py-1.5 disabled:opacity-50"
            >
              {saving ? "저장 중…" : "세션 종료"}
            </button>
          </div>
        </div>
      )}

      {showForm && !active && (
        <div className="border rounded-xl p-5 space-y-4">
          <h2 className="font-semibold text-sm">새 세션 설정</h2>
          <div className="flex gap-3 items-center">
            <select
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value as FocusCategory }))}
              className="border rounded px-3 py-2 bg-background text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
            <input
              type="number"
              min={1} max={240} step={5}
              value={form.plannedMinutes}
              onChange={(e) => setForm((p) => ({ ...p, plannedMinutes: parseInt(e.target.value) || 25 }))}
              className="border rounded px-3 py-2 bg-background text-sm w-20 text-right"
            />
            <span className="text-sm text-muted-foreground">분</span>
          </div>
          <input
            type="text"
            placeholder="무엇을 할 건가요? (선택)"
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            className="border rounded px-3 py-2 bg-background text-sm w-full"
          />
          <button
            onClick={startSession}
            className="bg-primary text-primary-foreground rounded px-5 py-2 text-sm font-medium"
          >
            시작
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "오늘 집중", value: `${stats.today.totalMinutes}분` },
          { label: "이번 주 집중", value: `${stats.week.totalMinutes}분` },
          { label: "평균 집중도", value: `${stats.all.avgFocusScore || 0}점` },
          { label: "총 세션", value: `${stats.all.sessionCount}회` },
        ].map(({ label, value }) => (
          <div key={label} className="border rounded-lg p-3 text-center">
            <div className="text-lg font-bold">{value}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      <div>
        <h2 className="font-semibold text-sm text-muted-foreground mb-3">최근 세션</h2>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground">세션 기록이 없습니다. 첫 번째 집중 세션을 시작해보세요!</p>
        ) : (
          <div className="space-y-1.5">
            {sessions.slice(0, 20).map((s) => (
              <div key={s.id} className="flex items-center gap-3 py-2 border-b last:border-0 text-sm">
                <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${CATEGORY_COLORS[s.category as FocusCategory] ?? "bg-gray-100 text-gray-700"}`}>
                  {CATEGORY_LABELS[s.category as FocusCategory] ?? s.category}
                </span>
                <span className="flex-1 text-muted-foreground truncate">{s.description || "—"}</span>
                <span className="flex-shrink-0 text-xs text-muted-foreground">{s.actualMinutes}분</span>
                <span className="flex-shrink-0 font-medium text-xs">{s.focusScore}점</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
