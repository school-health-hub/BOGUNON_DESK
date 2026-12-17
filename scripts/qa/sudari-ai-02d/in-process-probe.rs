// Linux-only ABI probe. This library opens no storage and has no transport.
use std::{ffi::{c_char, c_void}, ptr};

type Handle = *mut c_void;

extern "C" {
    fn napi_create_uint32(env: Handle, value: u32, result: *mut Handle) -> i32;
    fn napi_set_named_property(env: Handle, target: Handle, key: *const c_char, value: Handle) -> i32;
}

#[no_mangle]
extern "C" fn napi_register_module_v1(env: Handle, exports: Handle) -> Handle {
    let mut pid = ptr::null_mut();
    // The loader supplies env and exports for the lifetime of module registration.
    unsafe {
        if napi_create_uint32(env, std::process::id(), &mut pid) != 0
            || napi_set_named_property(env, exports, c"nativePid".as_ptr(), pid) != 0
        {
            return ptr::null_mut();
        }
    }
    exports
}
