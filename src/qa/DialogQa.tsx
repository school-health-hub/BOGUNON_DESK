import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { AppDialogProvider, useAppDialog } from "../components/dialog/AppDialogContext";
import "../styles/base.css";
import "../styles/components.css";

function Fixture() {
  const dialog = useAppDialog();
  useEffect(() => {
    void dialog.confirm({
      title: "학교 업무 시스템 열기",
      description: <p>업무포털을 기본 브라우저에서 열까요?</p>,
      details: <><dl><div><dt>대상 시스템</dt><dd>업무포털</dd></div><div><dt>연결 학교</dt><dd>합성 보건고등학교</dd></div><div><dt>접속 주소</dt><dd>https://portal.example.invalid/</dd></div></dl><p className="app-dialog__note">학교 외부에서는 eVPN 연결이 필요할 수 있습니다.</p><p className="app-dialog__note">로그인 정보를 저장하거나 자동 로그인·업무 처리를 하지 않습니다.</p><p className="app-dialog__note">이 주소는 사용자가 등록한 주소이며, BOGUNON DESK가 공식 출처를 검증하지 않았습니다.</p></>,
      confirmLabel: "브라우저에서 열기",
      tone: "external",
    });
  }, [dialog]);
  return <main><button type="button">기존 위젯</button></main>;
}

createRoot(document.getElementById("root")!).render(<AppDialogProvider><Fixture /></AppDialogProvider>);
