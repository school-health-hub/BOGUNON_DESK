import { TodaySummaryWidget } from '../../src/widgets/TodaySummaryWidget';
import { TodayTasksWidget } from '../../src/widgets/TodayTasksWidget';
import type { DesktopActionId } from '../../src/desktop/types';
import './workspace-start.css';

const tools = [
  ['official-document', '공문작업실'],
  ['purchase-helper', '구매 도우미'],
  ['quick-memo', '빠른 메모'],
  ['newsletter', '보건소식지'],
  ['work-folder', '업무 폴더'],
  ['toolbox', '전체 업무 도구'],
] as const satisfies readonly (readonly [DesktopActionId, string])[];

export function WorkspaceStart({ onEvent, onTask, onTool }: {
  readonly onEvent: () => void;
  readonly onTask: () => void;
  readonly onTool: (id: DesktopActionId) => void;
}) {
  return (
    <div className="workspace-start">
      <section className="workspace-start__card" aria-label="오늘 업무 시작">
        <TodaySummaryWidget />
        <div className="workspace-start__actions">
          <button type="button" className="primary-button" onClick={onEvent}>일정 추가</button>
          <button type="button" className="secondary-button" onClick={onTask}>할 일 추가</button>
        </div>
        <TodayTasksWidget />
      </section>
      <section className="workspace-start__card" aria-labelledby="workspace-start-tools">
        <h2 id="workspace-start-tools">빠른 업무 시작</h2>
        <div className="workspace-start__actions">
          {tools.map(([id, label]) => (
            <button key={id} type="button" className="secondary-button" onClick={() => onTool(id)}>{label}</button>
          ))}
        </div>
      </section>
    </div>
  );
}
