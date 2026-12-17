pub(crate) fn validate_root(root: &std::path::Path) -> Result<(), &'static str> {
    for path in root.ancestors() {
        if let Ok(meta) = std::fs::symlink_metadata(path) {
            if meta.file_type().is_symlink() || !meta.is_dir() {
                return Err("storage");
            }
        }
    }
    for name in [
        "chatgpt-host.json",
        "chatgpt-registration.bin",
        "chatgpt-auth.bin",
    ] {
        if let Ok(meta) = std::fs::symlink_metadata(root.join(name)) {
            if !meta.is_file() || meta.file_type().is_symlink() || meta.len() > 65536 {
                return Err("storage");
            }
        }
    }
    Ok(())
}
