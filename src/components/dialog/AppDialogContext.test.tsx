// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppDialogProvider, useAppDialog } from "./AppDialogContext";

afterEach(cleanup);

function Harness({ onResult }: { readonly onResult: (value: boolean) => void }) {
  const dialog = useAppDialog();
  const [count, setCount] = useState(0);
  return <button type="button" onClick={() => { setCount((value) => value + 1); void dialog.confirm({ title: "삭제 확인", description: `설명 ${count}`, confirmLabel: "삭제", tone: "danger" }).then(onResult); }}>열기</button>;
}

describe("AppDialogProvider", () => {
  it("traps focus, supports Escape cancellation, and restores focus", async () => {
    const onResult = vi.fn();
    render(<AppDialogProvider><Harness onResult={onResult} /></AppDialogProvider>);
    const opener = screen.getByRole("button", { name: "열기" });
    opener.focus();
    fireEvent.click(opener);
    const dialog = screen.getByRole("alertdialog", { name: "삭제 확인" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "취소" }));
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(onResult).toHaveBeenCalledWith(false));
    expect(document.activeElement).toBe(opener);
  });

  it("prevents a second dialog while one is already open", async () => {
    const onResult = vi.fn();
    render(<AppDialogProvider><Harness onResult={onResult} /></AppDialogProvider>);
    const opener = screen.getByRole("button", { name: "열기" });
    fireEvent.click(opener);
    fireEvent.click(opener);
    expect(screen.getAllByRole("alertdialog")).toHaveLength(1);
  });
});
