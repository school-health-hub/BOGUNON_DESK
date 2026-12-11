import { GridLayout, noCompactor, type Layout } from "react-grid-layout";
import { useMemo, type ReactNode } from "react";
import { toGridLayout } from "../../dashboard/layoutTransforms";
import type { WidgetLayout } from "../../dashboard/types";
import { useWorkspaceData } from "../../workspace-data/WorkspaceDataContext";
import { CompactWorkspaceNotices } from "../../workspace-data/WorkspaceDataNotice";
import { WidgetFrame } from "./WidgetFrame";

const boundedCompactor={...noCompactor,preventCollision:true};

type Props = {
  readonly bounded?: boolean;
  readonly maxRows?: number;
  readonly widgets: readonly WidgetLayout[];
  readonly width: number;
  readonly compact: boolean;
  readonly editing: boolean;
  readonly selectedId: string | null;
  readonly metrics: { readonly contentHeight: number; readonly rowHeight: number; readonly margin: number };
  readonly onLayoutChange: (layout: Layout) => void;
  readonly onHide: (id: string) => void;
  readonly onSelect: (id: string) => void;
  readonly onOpenSettings?: (id: string, trigger: HTMLButtonElement) => void;
  readonly settingsEnabled?: (widget: WidgetLayout) => boolean;
  readonly settingsWidgetId?: string | null;
  readonly renderContent?: (widget: WidgetLayout) => ReactNode;
};

/** Composition boundary: existing widgets retain their data/providers and actions. */
export function DesktopWidgetLayout({ widgets, width, maxRows=40, bounded=false, compact, editing, selectedId, metrics, onLayoutChange, onHide, onSelect, onOpenSettings, settingsEnabled, settingsWidgetId = null, renderContent }: Props) {
  const { state } = useWorkspaceData();
  const layout = useMemo(() => toGridLayout(widgets, editing && !compact), [widgets, editing, compact]);
  return (
    <section className="desktop-workspace-layout" aria-label="데스크톱 위젯 작업 공간">
      {state.status === "signedOut" && <p className="desktop-connection-notice" role="status">
        <strong>BOGUNON 연결 대기</strong>
        <span>설정에서 Google 계정을 연결하면 업무와 일정을 볼 수 있습니다.</span>
      </p>}
      <CompactWorkspaceNotices>
        <GridLayout
          autoSize={false}
          compactor={bounded?boundedCompactor:undefined}
          className={`workspace-grid desktop-widget-grid${editing ? " is-editing" : ""}${compact ? " is-compact" : ""}`}
          dragConfig={{ bounded, enabled: editing && !compact, handle: ".widget-frame__drag", cancel: ".react-resizable-handle, button:not(.widget-frame__drag), textarea, input, select, a" }}
          gridConfig={{ cols: 12, rowHeight: metrics.rowHeight, margin: [metrics.margin, metrics.margin], containerPadding: null, maxRows }}
          layout={layout}
          resizeConfig={{ enabled: editing && !compact, handles: ["se"] }}
          style={{ height: metrics.contentHeight }}
          width={width}
          // Automatic compaction is presentation; only a completed user edit is saved.
          onDragStop={(next) => { if (editing && !compact) onLayoutChange(next); }}
          onResizeStop={(next) => { if (editing && !compact) onLayoutChange(next); }}
        >
          {widgets.filter((widget) => widget.visible).sort((a, b) => a.y - b.y || a.x - b.x).map((widget) => (
            <div key={widget.id} data-widget-id={widget.id} data-widget-type={widget.type} data-grid-height={widget.h} data-grid-width={widget.w} tabIndex={-1}>
              <WidgetFrame content={renderContent?.(widget)} externalSettingsId={settingsEnabled?.(widget) ? "widget-settings-panel" : undefined} externalSettingsOpen={settingsWidgetId === widget.id} isEditing={editing} isSelected={selectedId === widget.id} widget={widget}
                onHide={() => onHide(widget.id)} onOpenSettings={onOpenSettings === undefined || settingsEnabled?.(widget) === false ? undefined : (trigger) => onOpenSettings(widget.id, trigger)} onSelect={() => onSelect(widget.id)} />
            </div>
          ))}
        </GridLayout>
      </CompactWorkspaceNotices>
    </section>
  );
}
