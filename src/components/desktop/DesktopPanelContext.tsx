import { createContext, useContext, type ReactNode } from "react";
import type { DesktopActionId } from "../../desktop/types";
import type { WorkFolderFavorite } from "../../work-folders/types";

type DesktopPanelContextValue = {
  readonly captureOfficial?: (files:readonly File[])=>Promise<void>;
  readonly notify: (message: string) => void;
  readonly openInbox: () => void;
  readonly openQuickAddTask?: (date?: string, title?: string) => void;
  readonly openBogunonTask: (taskId: string, date: string | null) => Promise<void>;
  readonly openQuickAddEventForDate: (date: string) => void;
  readonly openCalendarEvent?: (date: string, id: string, anchor?: DOMRect) => void;
  readonly openCalendarDay?: (date: string, anchor?: DOMRect) => void;
  readonly openCalendarSettings?: (anchor?: DOMRect) => void;
  readonly openQuickAddFromMemo: (title: string) => void;
  readonly openQuickMemoUrl: (url: string) => Promise<void>;
  readonly runDesktopAction: (actionId: DesktopActionId) => Promise<void>;
  readonly primaryWorkFolderName?: string;
  readonly workFolderFavorites: readonly WorkFolderFavorite[];
  readonly openWorkFolderFavorite: (favorite: WorkFolderFavorite) => Promise<void>;
};

const DesktopPanelContext = createContext<DesktopPanelContextValue | null>(null);

type DesktopPanelProviderProps = DesktopPanelContextValue & { readonly children: ReactNode };

export function DesktopPanelProvider({ children, captureOfficial, notify, openBogunonTask, openInbox, openQuickAddTask, openQuickAddEventForDate, openCalendarEvent, openCalendarDay, openCalendarSettings, openQuickAddFromMemo, openQuickMemoUrl, runDesktopAction, primaryWorkFolderName, workFolderFavorites, openWorkFolderFavorite }: DesktopPanelProviderProps) {
  return <DesktopPanelContext.Provider value={{ captureOfficial, notify, openBogunonTask, openInbox, openQuickAddTask, openQuickAddEventForDate, openCalendarEvent, openCalendarDay, openCalendarSettings, openQuickAddFromMemo, openQuickMemoUrl, runDesktopAction, primaryWorkFolderName, workFolderFavorites, openWorkFolderFavorite }}>{children}</DesktopPanelContext.Provider>;
}

export const useOptionalDesktopPanels = () => useContext(DesktopPanelContext);

export const useDesktopPanels = (): DesktopPanelContextValue => {
  const value = useContext(DesktopPanelContext);
  if (value === null) throw new Error("DesktopPanelProvider가 필요합니다.");
  return value;
};
