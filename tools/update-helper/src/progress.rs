// Window presentation only. The worker reports stages, never a percentage.
use super::{wide, MAY_CLOSE, STATUS_ID, WM_FINISH, WM_STAGE};
use std::{
    ptr::{null, null_mut},
    sync::atomic::Ordering,
};
use windows_sys::Win32::{
    Foundation::{HWND, LPARAM, LRESULT, RECT, WPARAM},
    Graphics::Gdi::*,
    System::LibraryLoader::GetModuleHandleW,
    UI::WindowsAndMessaging::*,
};

const TITLE_ID: i32 = 100;
const TIMER: usize = 1;
const WIDTH: i32 = 464;
const PAD: i32 = 28;
const TRACK: RECT = RECT {
    left: PAD,
    top: 114,
    right: WIDTH - PAD,
    bottom: 122,
};
const INSTALL: &str = "업데이트를 설치하고 있습니다. 잠시만 기다려 주세요.";

// Soft Rose tokens, in Win32 COLORREF order.
const ROSE_100: u32 = 0xeee8fd;
const ROSE_500: u32 = 0x8868c9;
const ROSE_700: u32 = 0x5c3f8c;

unsafe fn label(window: HWND, id: i32, y: i32, height: i32, size: i32, weight: i32, text: &str) {
    let control = CreateWindowExW(
        0,
        wide("STATIC").as_ptr(),
        wide(text).as_ptr(),
        WS_CHILD | WS_VISIBLE,
        PAD,
        y,
        WIDTH - 2 * PAD,
        height,
        window,
        id as isize as _,
        null_mut(),
        null(),
    );
    if control.is_null() {
        return;
    }
    let font = CreateFontW(
        -size,
        0,
        0,
        0,
        weight,
        0,
        0,
        0,
        DEFAULT_CHARSET as _,
        0,
        0,
        CLEARTYPE_QUALITY as _,
        0,
        wide("Malgun Gothic").as_ptr(),
    );
    SendMessageW(control, WM_SETFONT, font as usize, 0);
}

unsafe fn paint_strip(window: HWND, dc: HDC) {
    if !MAY_CLOSE.load(Ordering::Acquire) {
        // Paint the entire moving strip off screen to avoid an erase flash.
        let w = TRACK.right - TRACK.left;
        let h = TRACK.bottom - TRACK.top;
        let mem = CreateCompatibleDC(dc);
        let bitmap = CreateCompatibleBitmap(dc, w, h);
        let old = SelectObject(mem, bitmap);
        let bounds = RECT {
            left: 0,
            top: 0,
            right: w,
            bottom: h,
        };
        FillRect(mem, &bounds, GetStockObject(WHITE_BRUSH) as _);
        let pen = SelectObject(mem, GetStockObject(NULL_PEN));
        let brush = SelectObject(mem, GetStockObject(DC_BRUSH));
        SetDCBrushColor(mem, ROSE_100);
        RoundRect(mem, 0, 0, w, h, h, h);
        // Ease through each turn. Position has no relationship to bytes or time left.
        let angle = GetWindowLongPtrW(window, GWLP_USERDATA) as f64 * std::f64::consts::TAU / 96.;
        let span = w / 4;
        let x = ((1. - angle.cos()) * 0.5 * (w - span) as f64).round() as i32;
        SetDCBrushColor(mem, ROSE_500);
        RoundRect(mem, x, 0, x + span, h, h, h);
        BitBlt(dc, TRACK.left, TRACK.top, w, h, mem, 0, 0, SRCCOPY);
        SelectObject(mem, brush);
        SelectObject(mem, pen);
        SelectObject(mem, old);
        DeleteObject(bitmap);
        DeleteDC(mem);
    }
}

unsafe fn stage(window: HWND, index: usize) {
    let (title, body) = match index {
        0 => (
            "업데이트 확인 중",
            "설치 파일의 무결성을 확인하고 있습니다.",
        ),
        1 => (
            "업데이트 준비 중",
            "BOGUNON DESK가 종료될 때까지 기다리고 있습니다.",
        ),
        2 => ("업데이트 설치 중", INSTALL),
        _ => (
            "다시 시작하는 중",
            "새 버전을 확인하고 BOGUNON DESK를 다시 엽니다.",
        ),
    };
    SetWindowTextW(GetDlgItem(window, TITLE_ID), wide(title).as_ptr());
    SetWindowTextW(GetDlgItem(window, STATUS_ID), wide(body).as_ptr());
}

unsafe extern "system" fn window_proc(
    window: HWND,
    message: u32,
    wparam: WPARAM,
    lparam: LPARAM,
) -> LRESULT {
    match message {
        WM_CREATE => {
            label(window, TITLE_ID, 22, 36, 22, 700, "업데이트 준비 중");
            label(
                window,
                STATUS_ID,
                66,
                32,
                15,
                400,
                "업데이트를 안전하게 준비하고 있습니다.",
            );
            SetTimer(window, TIMER, 25, None);
            0
        }
        WM_CTLCOLORSTATIC => {
            let dc = wparam as HDC;
            SetBkMode(dc, TRANSPARENT as _);
            SetTextColor(
                dc,
                if GetDlgCtrlID(lparam as HWND) == TITLE_ID {
                    ROSE_700
                } else {
                    0x554953
                },
            );
            GetStockObject(WHITE_BRUSH) as _
        }
        WM_TIMER if wparam == TIMER => {
            SetWindowLongPtrW(
                window,
                GWLP_USERDATA,
                (GetWindowLongPtrW(window, GWLP_USERDATA) + 1) % 96,
            );
            InvalidateRect(window, &TRACK, 0);
            0
        }
        WM_PAINT => {
            let mut ps: PAINTSTRUCT = std::mem::zeroed();
            let dc = BeginPaint(window, &mut ps);
            paint_strip(window, dc);
            EndPaint(window, &ps);
            0
        }
        WM_PRINTCLIENT => {
            paint_strip(window, wparam as HDC);
            0
        }
        WM_STAGE => {
            stage(window, wparam);
            0
        }
        WM_FINISH => {
            MAY_CLOSE.store(true, Ordering::Release);
            KillTimer(window, TIMER);
            if wparam == 0 {
                SetWindowTextW(
                    GetDlgItem(window, TITLE_ID),
                    wide("업데이트 확인 필요").as_ptr(),
                );
                let body = GetDlgItem(window, STATUS_ID);
                MoveWindow(body, PAD, 60, WIDTH - 2 * PAD, 86, 1);
                SetWindowTextW(body,wide("설치가 끝나지 않았다면 다시 설치하지 마세요.\r\n종료 후 DESK에서 버전을 확인해 주세요.\r\n열리지 않으면 관리자에게 문의하세요.").as_ptr());
                InvalidateRect(window, null(), 1);
            } else {
                DestroyWindow(window);
            }
            0
        }
        WM_CLOSE => {
            if MAY_CLOSE.load(Ordering::Acquire) {
                DestroyWindow(window);
            }
            0
        }
        WM_DESTROY => {
            for id in [TITLE_ID, STATUS_ID] {
                let label = GetDlgItem(window, id);
                let font = SendMessageW(label, WM_GETFONT, 0, 0);
                SendMessageW(label, WM_SETFONT, 0, 0);
                if font != 0 {
                    DeleteObject(font as _);
                }
            }
            PostQuitMessage(0);
            0
        }
        _ => DefWindowProcW(window, message, wparam, lparam),
    }
}

pub(super) unsafe fn create() -> HWND {
    let instance = GetModuleHandleW(null());
    let class = wide("BogunonUpdateHelperWindow");
    let mut wc: WNDCLASSW = std::mem::zeroed();
    wc.hCursor = LoadCursorW(null_mut(), IDC_ARROW);
    wc.hInstance = instance;
    wc.lpszClassName = class.as_ptr();
    wc.lpfnWndProc = Some(window_proc);
    wc.hbrBackground = GetStockObject(WHITE_BRUSH) as _;
    RegisterClassW(&wc);
    let style = WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU | WS_CLIPCHILDREN;
    let mut rect = RECT {
        left: 0,
        top: 0,
        right: WIDTH,
        bottom: 150,
    };
    AdjustWindowRectEx(&mut rect, style, 0, WS_EX_TOPMOST);
    CreateWindowExW(
        WS_EX_TOPMOST,
        class.as_ptr(),
        wide("BOGUNON DESK 업데이트").as_ptr(),
        style,
        CW_USEDEFAULT,
        CW_USEDEFAULT,
        rect.right - rect.left,
        rect.bottom - rect.top,
        null_mut(),
        null_mut(),
        instance,
        null(),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use windows_sys::Win32::Foundation::SIZE;

    #[test]
    fn progress_window_only() {
        unsafe {
            let window = create();
            assert!(!window.is_null());
            ShowWindow(window, SW_SHOW);
            for index in 0..4 {
                SendMessageW(window, WM_STAGE, index, 0);
                UpdateWindow(window);
                let label = GetDlgItem(window, STATUS_ID);
                let mut text = [0u16; 256];
                let len = GetWindowTextW(label, text.as_mut_ptr(), 256) as usize;
                let value = String::from_utf16(&text[..len]).unwrap();
                assert!(!value.contains('%'));
                if index == 2 {
                    assert_eq!(value, INSTALL);
                }
                let dc = GetDC(label);
                let old = SelectObject(dc, SendMessageW(label, WM_GETFONT, 0, 0) as _);
                let mut size: SIZE = std::mem::zeroed();
                assert_ne!(
                    GetTextExtentPoint32W(dc, text.as_ptr(), len as _, &mut size),
                    0
                );
                assert!(size.cx <= WIDTH - 2 * PAD && size.cy <= 32);
                SelectObject(dc, old);
                ReleaseDC(label, dc);
            }
            SendMessageW(window, WM_STAGE, 2, 0);
            let start = std::time::Instant::now();
            let mut message: MSG = std::mem::zeroed();
            while GetWindowLongPtrW(window, GWLP_USERDATA) < 24 {
                assert!(start.elapsed().as_secs() < 5);
                if PeekMessageW(&mut message, null_mut(), 0, 0, PM_REMOVE) != 0 {
                    DispatchMessageW(&message);
                } else {
                    std::thread::sleep(std::time::Duration::from_millis(5));
                }
            }
            UpdateWindow(window);
            if let Some(path) = std::env::var_os("PROGRESS_CAPTURE_DIR") {
                std::fs::write(
                    std::path::Path::new(&path).join("ready"),
                    format!("{}", window as usize),
                )
                .unwrap();
                while !std::path::Path::new(&path).join("done").exists() {
                    assert!(start.elapsed().as_secs() < 40);
                    if PeekMessageW(&mut message, null_mut(), 0, 0, PM_REMOVE) != 0 {
                        DispatchMessageW(&message);
                    } else {
                        std::thread::sleep(std::time::Duration::from_millis(5));
                    }
                }
            }
            SendMessageW(window, WM_FINISH, 0, 0);
            let tick = GetWindowLongPtrW(window, GWLP_USERDATA);
            std::thread::sleep(std::time::Duration::from_millis(100));
            assert_eq!(
                PeekMessageW(&mut message, window, WM_TIMER, WM_TIMER, PM_REMOVE),
                0
            );
            assert_eq!(GetWindowLongPtrW(window, GWLP_USERDATA), tick);
            SendMessageW(window, WM_CLOSE, 0, 0);
            assert_eq!(IsWindow(window), 0);
        }
    }
}
