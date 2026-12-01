import type { GoogleEvent } from './read-model.js';

export type GoogleDraft = Readonly<{ title: string; description: string; location: string;
  allDay: boolean; start: string; endExclusive: string; colorId?: string }>;
type Target = Readonly<{ accountId: string; calendarId: string }>;
type Existing = Target & Readonly<{ eventId: string; etag: string; scope: 'instance' | 'series' }>;
export type GoogleWriteCommand =
  | (Target & Readonly<{ action: 'insert'; requestId: string; draft: GoogleDraft }>)
  | (Existing & Readonly<{ action: 'patch'; draft: GoogleDraft }>)
  | (Existing & Readonly<{ action: 'delete' }>)
  | (Existing & Readonly<{ action: 'move'; destinationCalendarId: string }>);

declare global {
  interface Window {
    readonly electronGoogleCalendarWrite?: Readonly<{
      submit(command: GoogleWriteCommand): Promise<Readonly<{ ok: true; data: GoogleEvent | null }> |
        Readonly<{ ok: false; status: number }>>;
    }>;
  }
}

export async function submitGoogleWrite(command: GoogleWriteCommand) {
  const bridge = window.electronGoogleCalendarWrite;
  if (!bridge || !navigator.onLine) throw new Error('오프라인에서는 Google 일정을 변경할 수 없습니다.');
  const result = await bridge.submit(command);
  if (!result.ok) {
    const messages: Readonly<Record<number, string>> = {
      0: '네트워크 연결을 확인해 주세요.', 401: 'Google 계정을 다시 연결해 주세요.',
      403: '캘린더 쓰기 권한이 없거나 참석자·일정 유형 때문에 변경할 수 없습니다.',
      404: '일정 또는 캘린더를 찾을 수 없습니다.', 409: '계정 또는 일정 상태가 변경되었습니다.',
      412: 'Google에서 일정이 변경되었습니다. 다시 조회한 뒤 재시도해 주세요.',
    };
    throw new Error(messages[result.status] ?? 'Google 일정을 변경하지 못했습니다.');
  }
  window.dispatchEvent(new Event('google-calendar-data-change'));
  return result.data;
}
