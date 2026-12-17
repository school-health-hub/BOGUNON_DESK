// Independent loader-only probes. No documents, file accesses, sockets, or fallback.
// CRT-linked build reaches main before returning sentinel 0x4D21.
// CRT-free build reaches a WinAPI entry and calls ExitProcess(0x4D22).
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#ifdef DESK22_CRT_CONTROL
int main(void) { return 0x4D21; }
#else
__declspec(noreturn) void WINAPI LoaderEntry(void) {
    ExitProcess(0x4D22);
}
#endif
