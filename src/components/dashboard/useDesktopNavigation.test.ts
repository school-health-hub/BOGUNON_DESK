import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  closePanels: vi.fn(),
  executeNativeDesktopAction: vi.fn(),
  getLauncherSettings: vi.fn(),
  confirm: vi.fn(),
  loadSchoolInfoState: vi.fn(),
  loadLauncherLinks: vi.fn(),
  openToolSettings: vi.fn(),
  runExternalDesktopAction: vi.fn(),
  setActiveActionId: vi.fn(),
  setIsDesktopSettingsOpen: vi.fn(),
  setSettingsSectionId: vi.fn(),
}));

vi.mock("react", () => {
  const setters = [
    mocks.setActiveActionId,
    mocks.setIsDesktopSettingsOpen,
    mocks.setSettingsSectionId,
  ];
  let stateIndex = 0;
  return {
    createElement: vi.fn((type, props, ...children) => ({ type, props: { ...props, children } })),
    useCallback: <Callback>(callback: Callback): Callback => callback,
    useState: <Value>(initial: Value): [Value, (value: Value) => void] => {
      const setter = setters[stateIndex] ?? vi.fn();
      stateIndex += 1;
      return [initial, setter];
    },
  };
});

vi.mock("../../desktop/actions", () => ({
  executeNativeDesktopAction: mocks.executeNativeDesktopAction,
  getLauncherSettings: mocks.getLauncherSettings,
  getDesktopErrorMessage: vi.fn(() => "오류"),
}));

vi.mock("../../auth/AuthContext", () => ({ useAuth: () => ({ state: { status: "signedIn", user: { id: "user-1" } } }) }));
vi.mock("../dialog/AppDialogContext", () => ({ useAppDialog: () => ({ confirm: mocks.confirm }) }));
vi.mock("../../school-info/schoolInfoService", () => ({ loadSchoolInfoState: mocks.loadSchoolInfoState }));

vi.mock("../../desktop/runExternalDesktopAction", () => ({
  runExternalDesktopAction: mocks.runExternalDesktopAction,
}));

vi.mock("../../settings/settingsService", () => ({
  settingsService: { account: { loadLauncherLinks: mocks.loadLauncherLinks } },
}));

vi.mock("../desktop/useToolbox", () => ({
  useToolbox: () => ({
    clearSettingsTarget: vi.fn(),
    closePanels: mocks.closePanels,
    closeToolbox: vi.fn(),
    isLauncherSettingsLoading: false,
    isToolboxOpen: false,
    openToolbox: vi.fn(),
    openToolSettings: mocks.openToolSettings,
    runToolAction: vi.fn(),
    settingsUrlActionId: null,
  }),
}));

import { useDesktopNavigation } from "./useDesktopNavigation";

describe("desktop navigation record helper route", () => {
  it("opens the internal panel without loading BOGUNON settings or executing native code", async () => {
    const setIsCalculatorOpen = vi.fn();
    const setIsEditing = vi.fn();
    const setIsInboxOpen = vi.fn();
    const setIsOfficialDocumentOpen = vi.fn();
    const setIsPurchaseHelperOpen = vi.fn();
    const setIsQuickMemoOpen = vi.fn();
    const setIsRecordHelperOpen = vi.fn();
    const setIsWorkFoldersOpen = vi.fn();
    const navigation = useDesktopNavigation({
      setActivePanel: vi.fn(),
      setIsCalculatorOpen,
      setIsEditing,
      setIsInboxOpen,
      setIsOfficialDocumentOpen,
      setIsPurchaseHelperOpen,
      setIsQuickMemoOpen,
      setIsRecordHelperOpen,
      setIsWorkFoldersOpen,
      setNotice: vi.fn(),
      setSelectedWidgetId: vi.fn(),
    });

    await navigation.runDesktopAction("record-helper");

    expect(setIsRecordHelperOpen).toHaveBeenNthCalledWith(1, false);
    expect(setIsRecordHelperOpen).toHaveBeenNthCalledWith(2, true);
    expect(setIsOfficialDocumentOpen).toHaveBeenCalledWith(false);
    expect(setIsPurchaseHelperOpen).toHaveBeenCalledWith(false);
    expect(setIsCalculatorOpen).toHaveBeenCalledWith(false);
    expect(setIsInboxOpen).toHaveBeenCalledWith(false);
    expect(setIsQuickMemoOpen).toHaveBeenCalledWith(false);
    expect(setIsWorkFoldersOpen).toHaveBeenCalledWith(false);
    expect(setIsEditing).toHaveBeenCalledWith(false);
    expect(mocks.closePanels).toHaveBeenCalledOnce();
    expect(mocks.loadLauncherLinks).not.toHaveBeenCalled();
    expect(mocks.runExternalDesktopAction).not.toHaveBeenCalled();
    expect(mocks.executeNativeDesktopAction).not.toHaveBeenCalled();
  });

  it("opens the work portal only after the branded confirmation", async () => {
    mocks.getLauncherSettings.mockResolvedValue({ workPortalUrl: "https://portal.example.kr/" });
    mocks.loadSchoolInfoState.mockResolvedValue({ status: "ready", school: { schoolName: "보건고등학교" } });
    mocks.confirm.mockResolvedValue(true);
    mocks.runExternalDesktopAction.mockResolvedValue({ status: "completed", message: null });
    const navigation = useDesktopNavigation({
      setActivePanel: vi.fn(), setIsCalculatorOpen: vi.fn(), setIsEditing: vi.fn(), setIsInboxOpen: vi.fn(),
      setIsOfficialDocumentOpen: vi.fn(), setIsPurchaseHelperOpen: vi.fn(), setIsQuickMemoOpen: vi.fn(),
      setIsRecordHelperOpen: vi.fn(), setIsWorkFoldersOpen: vi.fn(), setNotice: vi.fn(), setSelectedWidgetId: vi.fn(),
    });

    await navigation.runDesktopAction("work-portal");

    expect(mocks.confirm).toHaveBeenCalledOnce();
    expect(mocks.confirm.mock.calls[0]?.[0]).toMatchObject({ title: "학교 업무 시스템 열기", confirmLabel: "브라우저에서 열기", tone: "external" });
    expect(mocks.runExternalDesktopAction).toHaveBeenCalledOnce();
  });

  it("does nothing when work portal confirmation is cancelled", async () => {
    mocks.getLauncherSettings.mockResolvedValue({ workPortalUrl: "https://portal.example.kr/" });
    mocks.loadSchoolInfoState.mockResolvedValue({ status: "missing" });
    mocks.confirm.mockResolvedValue(false);
    const navigation = useDesktopNavigation({
      setActivePanel: vi.fn(), setIsCalculatorOpen: vi.fn(), setIsEditing: vi.fn(), setIsInboxOpen: vi.fn(),
      setIsOfficialDocumentOpen: vi.fn(), setIsPurchaseHelperOpen: vi.fn(), setIsQuickMemoOpen: vi.fn(),
      setIsRecordHelperOpen: vi.fn(), setIsWorkFoldersOpen: vi.fn(), setNotice: vi.fn(), setSelectedWidgetId: vi.fn(),
    });

    await navigation.runDesktopAction("work-portal");

    expect(mocks.runExternalDesktopAction).not.toHaveBeenCalled();
    expect(mocks.executeNativeDesktopAction).not.toHaveBeenCalled();
  });
});
