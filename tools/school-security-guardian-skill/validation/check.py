"""04A only. Run from a trusted fixed checkout, never against PR-supplied tools."""
from hashlib import sha256
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

import jsonschema
import yaml

ROOT = Path(__file__).resolve().parents[1]
NAME = "bogunon-school-security-guardian"
PACKAGE = ROOT / NAME
ENGINE = ROOT.parent / "school-security-guardian"
NODE = shutil.which("node")
assert NODE and __debug__
assert subprocess.check_output([NODE, "-v"], env={}).startswith(b"v24.")
assert not ENGINE.is_symlink()
files = {p.relative_to(PACKAGE).as_posix() for p in PACKAGE.rglob("*") if p.is_file()}
assert not any(p.is_symlink() for p in PACKAGE.rglob("*"))
assert files == {"SKILL.md", "agents/openai.yaml", "references/engine.sha256",
                 "references/profiles.md", "references/run.md", "references/report.md"}
read = lambda name: (PACKAGE/name).read_text(encoding="utf-8")
md = read("SKILL.md")
front = yaml.safe_load(md.split("---", 2)[1])
assert set(front) == {"name", "description"} and front["name"] == NAME
for trigger in ["신규 제품", "인증", "권한", "개인정보", "저장", "IPC", "파일", "Firebase",
                "RLS", "API", "AI Provider", "서명", "commit", "PR", "배포", "UI", "문구", "일반 문서"]:
    assert trigger in front["description"]
meta = yaml.safe_load(read("agents/openai.yaml"))
assert meta["policy"]["allow_implicit_invocation"] is False
assert "$"+NAME in meta["interface"]["default_prompt"]
assert 25 <= len(meta["interface"]["short_description"]) <= 64
assert "dependencies" not in meta
assert set(re.findall(r"\]\((references/[^)]+)\)", md)) == {
    f for f in files if f.startswith("references/") and f.endswith(".md")}
for f, tokens in {
    "SKILL.md": ["Advisory Mode", "검사 생략", "설계만", "재실행하지", "Common AI Safety"],
    "references/run.md": ["Source SHA", "순서", "해시", "재사용하지", "engine.sha256", "출력", "종료 2"],
    "references/report.md": ["LOW", "MEDIUM", "HIGH", "BLOCK", "N/A", "NOT RUN",
                             "UNSUPPORTED", "REVIEW_REQUIRED", "보류", "파일 번호"],
}.items():
    assert all(t in read(f) for t in tokens)
pinned = dict(line.split()[::-1] for line in read("references/engine.sha256").splitlines())
assert set(pinned) == {"cli.mjs","context.mjs","engine.mjs","privacy.mjs",
                       "registry.mjs","risk.mjs","report.schema.json"}
for name, digest in pinned.items():
    path = ENGINE/name
    assert path.is_file() and not path.is_symlink()
    assert sha256(path.read_bytes()).hexdigest() == digest
print("package shape, explicit invocation, routing instructions, links and engine hashes OK")
validator = jsonschema.Draft202012Validator(json.loads((ENGINE/"report.schema.json").read_text()))
cases = [
    ("desk", {"tech":["ipc"]}, "ipcMain.handle('file', (_,p)=>readFile(p))", "MEDIUM"),
    ("sudari", {}, 'generateText("공개 보건소식지 초안")', "LOW"),
    ("mobile", {"tech":["supabase"]}, "CREATE POLICY synthetic ON tasks", "MEDIUM"),
    ("signage", {"tech":[]}, "registerDevice(deviceId)", "MEDIUM"),
    ("clinic", {"tech":[], "features":["visit"]}, 'console.error("보건실 방문: SYN")', "HIGH"),
    ("education", {"tech":["firebase"]}, "allow write: if true;", "HIGH"),
    ("website", {"tech":["web","update"]}, "launchInstaller(path)", "MEDIUM"),
    ("desk", {"tech":[]}, 'localStorage.setItem("theme","mint")', "LOW"),
    ("sudari", {"tech":[]}, "sendToAi(attachment)", "MEDIUM"),
    ("desk", {"features":["visit"]}, "noop", None),
    ("desk", {}, "noop", None),
]
with tempfile.TemporaryDirectory(prefix="guardian04a-") as root:
    base = Path(root)
    inputs = base/"input"
    (inputs/"nested").mkdir(parents=True)
    target = inputs/"nested/probe.js"
    for i,(product,options,body,expected) in enumerate(cases):
        target.write_text(body, encoding="utf-8")
        dest = base/f"output{i}"
        dest.mkdir()
        relative = "../outside.js" if i == 10 else "nested/probe.js"
        proc = subprocess.run([NODE,"cli.mjs",product,str(inputs),str(dest),
                               json.dumps(options),relative], cwd=ENGINE,env={},
                              capture_output=True,timeout=10)
        assert target.read_text(encoding="utf-8") == body
        out = dest/"guardian.json"
        if expected is None:
            assert proc.returncode == 2 and not out.exists()
            print(i,product,"rejected, no report")
            continue
        assert proc.returncode == 0 and not proc.stdout and not proc.stderr
        raw = out.read_text(encoding="utf-8")
        assert "SYN" not in raw and "probe.js" not in raw
        report = json.loads(raw)
        validator.validate(report)
        assert report["version"] == "1.1.0" and report["selection"]["product"] == product
        for key in ["tech","features"]:
            assert report["selection"][key] == sorted(options.get(key,[]))
        assert report["risk"] == expected and report["policy"] == "REVIEW_REQUIRED"
        health = {r["id"]:r["status"] for r in report["rows"] if r["id"].startswith("health.")}
        assert len(health)==8
        assert all(status == "N/A" for rule,status in health.items()
                   if product!="clinic" or rule!="health.visit")
        if product=="clinic":
            assert health["health.visit"]=="REVIEW_REQUIRED"
        if i==8:
            assert any(r["id"]=="ai" and r["count"] for r in report["rows"])
        if expected=="HIGH":
            assert report["technical"]=="BLOCK"
        print(i,product,expected,"exit 0")
print("OK: 9 advisory reports, 2 rejected inputs, 0 changed targets")

