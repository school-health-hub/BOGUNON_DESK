// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { UpcomingWidget } from '../../src/widgets/UpcomingWidget';
import { TodaySummaryWidget } from '../../src/widgets/TodaySummaryWidget';
import { DesktopPanelProvider } from '../../src/components/desktop/DesktopPanelContext';

const date = '2026-11-30';
const googleId = '["GOOGLE_CALENDAR","account","calendar","event"]';
const localId = 'local-event:local';
vi.mock('../../src/dashboard/WidgetSessionContext', () => ({
  useWidgetSession: () => ({ now: new Date(2026, 10, 30, 12) }),
}));
vi.mock('../../src/workspace-data/WorkspaceDataContext', () => ({
  useWorkspaceData: () => {
    const upcomingEvents = [{ id: googleId, title: 'Google fixture', category: '행사', targetDate: date },
      { id: localId, title: 'DESK fixture', category: '행사', targetDate: date }];
    return { state: { status: 'ready', data: { upcomingEvents,
      calendarEvents: upcomingEvents.map(event => ({ ...event, id: event.id + ':' + date })),
      summary: { todayEventCount: 2, todayTaskCount: 0, incompleteTaskCount: 0 }, ddayItems: [] } } };
  },
}));
afterEach(cleanup);

it('routes dashboard links with the same exact Google and DESK event identities', () => {
  const open = vi.fn();
  render(<DesktopPanelProvider notify={vi.fn()} openInbox={vi.fn()} openBogunonTask={vi.fn()}
    openQuickAddEventForDate={vi.fn()} openCalendarEvent={open} openQuickAddFromMemo={vi.fn()}
    openQuickMemoUrl={vi.fn()} runDesktopAction={vi.fn()} workFolderFavorites={[]} openWorkFolderFavorite={vi.fn()}>
    <UpcomingWidget/><TodaySummaryWidget/>
  </DesktopPanelProvider>);
  fireEvent.click(screen.getByText('오늘 일정 보기'));
  for (const item of screen.getAllByRole('button', { name: 'Google fixture' })) fireEvent.click(item);
  for (const item of screen.getAllByRole('button', { name: 'DESK fixture' })) fireEvent.click(item);
  expect(open.mock.calls).toEqual([[date, googleId], [date, googleId], [date, localId], [date, localId]]);
});
