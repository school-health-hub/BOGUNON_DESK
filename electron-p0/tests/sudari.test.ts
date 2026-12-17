import { createHash } from 'node:crypto';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { LocalTask } from '../local-tasks';
import type { WorkspaceData } from '../../src/workspace-data/types';
import { SudariSettings, validateSudariPreferences } from '../main/sudari-settings';
import { planSudari } from '../renderer/palette/sudari/rules';
import { placeSudari } from '../renderer/palette/sudari/placement';

const now = new Date('2026-12-12T00:00:00Z');
const task: LocalTask = {
  id: 'one', title: '학생 이름 — 질환 정보', scheduledDate: '2026-12-12', dueDate: '2026-12-12',
  priority: 'normal', category: '검진', completed: false, dday: false,
};
const data: WorkspaceData = {
  todayTasks: [], calendarEvents: [], ddayItems: [], weekSchedule: [], upcomingEvents: [], inboxItems: [], notifications: [],
  summary: { todayEventCount: 0, todayTaskCount: 0, incompleteTaskCount: 0 },
};

describe('SUDARI existing data and notice rules', () => {
  it('reflects create, delete and due-date changes without exposing titles', () => {
    const created = planSudari(now, [task], data);
    expect(created.notices[0]).toMatchObject({ text: expect.stringContaining('오늘 마감'), seconds: 6 });
    expect(JSON.stringify(created)).not.toContain(task.title);
    expect(planSudari(now, [], data, created).notices.map(value => value.pose)).toEqual(['greeting']);
    const edited = planSudari(now, [{ ...task, dueDate: '2026-12-13' }], data, created);
    expect(edited.notices[0]?.keys).toEqual(['soon:one:2026-12-13']);
    expect(planSudari(now, [{ ...task, priority: 'high' }], data).notices[0]).toMatchObject({ pose: 'urgent', seconds: 12 });
    expect(planSudari(now, [{ ...task, dueDate: '2026-12-11' }], data).notices[0]?.keys[0]).toContain('overdue');
  });

  it('celebrates completion transitions and handles reopen without false all-done', () => {
    const other = { ...task, id: 'two' };
    const first = planSudari(now, [task, other], data);
    const second = planSudari(now, [{ ...task, completed: true }, other], data, first);
    expect(second.notices.find(value => value.pose === 'success')?.seconds).toBe(3);
    const final = planSudari(now, [{ ...task, completed: true }, { ...other, completed: true }], data, second);
    expect(final.notices.find(value => value.pose === 'all-done')?.seconds).toBe(5);
    expect(final.notices.some(value => value.pose === 'success')).toBe(false);
    const reopened = planSudari(now, [{ ...task, completed: true }, other], data, final);
    expect(reopened.notices.some(value => value.pose === 'success' || value.pose === 'all-done')).toBe(false);
    expect(reopened.notices[0]?.keys).toEqual(['due:two:2026-12-12']);
  });

  it('counts calendar and D-Day data while skipping linked calendar duplicates', () => {
    const events = [
      { id: 'linked', taskId: task.id, targetDate: task.scheduledDate, title: task.title, category: '보고' as const },
      { id: 'event', completionKey: 'foreign', targetDate: task.scheduledDate, title: task.title, category: '보고' as const },
    ];
    const source = { ...data, calendarEvents: events, ddayItems: [{ id: 'deadline', source: 'event' as const,
      targetDate: '2026-12-13', title: task.title }] };
    const start = planSudari(now, [task], source);
    expect(start.today.size).toBe(2);
    expect(start.notices.some(value => value.keys.includes('soon:deadline:2026-12-13'))).toBe(true);
    const completed = planSudari(now, [task], { ...source, calendarEvents: [events[0], { ...events[1], completed: true }] }, start);
    expect(completed.notices.some(value => value.pose === 'success')).toBe(true);
  });

  it('finds a free on-screen position or yields when the screen is occupied', () => {
    const view = { width: 600, height: 450 }, size = { width: 150, height: 160 };
    expect(placeSudari(view, size, { x: 1000, y: 1000 }, [])).toEqual({ x: 450, y: 290 });
    expect(placeSudari(view, size, { x: 450, y: 290 }, [{ x: 0, y: 380, width: 600, height: 70 }]))
      .toEqual({ x: 450, y: 210 });
    expect(placeSudari(view, size, { x: 450, y: 290 }, [{ x: 0, y: 0, ...view }])).toBeNull();
  });

  it('persists preferences, serializes duplicate claims and honors inactive/suppressed periods', async () => {
    const folder = await mkdtemp(join(tmpdir(), 'sudari-test-'));
    const settings = new SudariSettings(folder);
    const key = createHash('sha256').update('synthetic-due').digest('hex');
    const initial = await settings.preferences();
    expect(initial).toMatchObject({ enabled: false, hidden: false, height: 160 });
    expect(await settings.claim([key], () => true)).toBe('suppressed');
    expect(() => validateSudariPreferences({ ...initial, height: 241 })).toThrow();
    const saved = await settings.save({ ...initial, enabled: true, height: 220, position: { x: .4, y: .6 } });
    expect(await settings.claim([key], () => false)).toBe('suppressed');
    expect(await Promise.all([settings.claim([key], () => true), settings.claim([key], () => true)])).toEqual(['shown', 'seen']);
    const reopened = new SudariSettings(folder);
    expect(await reopened.preferences()).toEqual(saved);
    expect(await reopened.claim([key], () => true)).toBe('seen');
    expect(await readFile(join(folder, 'sudari.json'), 'utf8')).not.toContain('synthetic-due');
    const next = '0'.repeat(64);
    await reopened.save({ ...saved, pausedUntil: Date.now() + 60000 });
    expect(await reopened.claim([next], () => true)).toBe('suppressed');
  });
});
