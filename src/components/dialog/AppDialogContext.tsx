import { AlertTriangle, CheckCircle2, ExternalLink, Info, Trash2 } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";

export type AppDialogTone = "info" | "success" | "warning" | "danger" | "external";

export type AppDialogRequest = {
  readonly title: string;
  readonly description: ReactNode;
  readonly details?: ReactNode;
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
  readonly tone?: AppDialogTone;
};

type PendingDialog = AppDialogRequest & { readonly resolve: (confirmed: boolean) => void };
type AppDialogContextValue = { readonly confirm: (request: AppDialogRequest) => Promise<boolean> };

const fallbackConfirm = globalThis["confirm"]?.bind(globalThis);
const AppDialogContext = createContext<AppDialogContextValue>({
  confirm: async (request) => fallbackConfirm?.(typeof request.description === "string" ? request.description : request.title) ?? false,
});

function DialogSurface({ pending, close }: { readonly pending: PendingDialog; readonly close: (confirmed: boolean) => void }) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const tone = pending.tone ?? "info";
  const Icon = tone === "external" ? ExternalLink : tone === "danger" ? Trash2 : tone === "warning" ? AlertTriangle : tone === "success" ? CheckCircle2 : Info;

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cancelRef.current?.focus();
    return () => { if (previous?.isConnected) previous.focus(); };
  }, []);

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close(false);
      return;
    }
    if (event.key !== "Tab") return;
    const controls = [...(dialogRef.current?.querySelectorAll<HTMLElement>("button:not(:disabled), a[href]") ?? [])];
    if (controls.length === 0) return;
    const index = controls.indexOf(document.activeElement as HTMLElement);
    event.preventDefault();
    controls[(index + (event.shiftKey ? -1 : 1) + controls.length) % controls.length]?.focus();
  };

  return (
    <div className="app-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) close(false); }}>
      <section ref={dialogRef} className={`app-dialog is-${tone}`} role={tone === "danger" || tone === "warning" ? "alertdialog" : "dialog"} aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId} onKeyDown={onKeyDown}>
        <header>
          <span className="app-dialog__icon" aria-hidden="true"><Icon size={21} /></span>
          <div><small>BOGUNON DESK</small><h2 id={titleId}>{pending.title}</h2></div>
        </header>
        <div className="app-dialog__body">
          <div id={descriptionId} className="app-dialog__description">{pending.description}</div>
          {pending.details !== undefined && <div className="app-dialog__details">{pending.details}</div>}
        </div>
        <footer>
          <button ref={cancelRef} type="button" className="is-secondary" onClick={() => close(false)}>{pending.cancelLabel ?? "취소"}</button>
          <button type="button" className={tone === "danger" ? "is-danger" : "is-primary"} onClick={() => close(true)}>{pending.confirmLabel ?? "확인"}</button>
        </footer>
      </section>
    </div>
  );
}

export function AppDialogProvider({ children }: { readonly children: ReactNode }) {
  const [pending, setPending] = useState<PendingDialog | null>(null);
  const pendingRef = useRef<PendingDialog | null>(null);
  pendingRef.current = pending;

  const confirm = useCallback((request: AppDialogRequest): Promise<boolean> => {
    if (pendingRef.current !== null) return Promise.resolve(false);
    return new Promise((resolve) => setPending({ ...request, resolve }));
  }, []);
  const close = useCallback((confirmed: boolean) => {
    setPending((current) => {
      current?.resolve(confirmed);
      return null;
    });
  }, []);
  const value = useMemo(() => ({ confirm }), [confirm]);

  return <AppDialogContext.Provider value={value}>{children}{pending !== null && <DialogSurface pending={pending} close={close} />}</AppDialogContext.Provider>;
}

export function useAppDialog(): AppDialogContextValue {
  return useContext(AppDialogContext);
}
