"""
kaggle_run.py — renders THE FINE PRINT end to end on a free Kaggle CPU (or GPU) session
and saves the master to the Hugging Face Hub. No manual editing, no tokens in code.

  1. Node.js 20 + ffmpeg (static) + huggingface_hub
  2. npm install (canvas ships a prebuilt Linux binary)
  3. narration  → node tools/synthesize.mjs        (Edge TTS → build/tts/manifest.json + voice audio)
  4. presenter  → the 3D character sprite atlas (Cycles, CPU):
                   --atlas build    render it with the Blender Python module (≈1 h on 4 vCPU; resumable)
                   --atlas download pull it from the Hub dataset repo set with --atlas-repo (fast)
  5. picture    → node tools/render-clip.mjs --cut full --scale 1 --from/--to for segment ranges
  6. upload     → HfApi.upload_file(...) with the token from the Kaggle secret HF_TOKEN

Kaggle (no manual editing):
  • New notebook → Settings → Accelerator: None (CPU, 4 vCPU / 30 GB) — the film is a 2D engine
    with pre-rendered 3D sprites, so no GPU is needed. Internet: ON.
  • Add-ons → Secrets → add HF_TOKEN (a Hub WRITE token). Never paste it into a cell.
  • Clone this repo into /kaggle/working, then in a cell:
      !cd film && python kaggle_run.py --repo YOURNAME/ria-takeover-film
  • The renderer skips frames that already exist, so re-run the same command in a new
    session (12 h limit) to continue a long render. --segments 0-11 / 12-23 splits the film.

Tested locally: steps 3–5 (the atlas build, the full-res segment render and the encode).
NOT tested here: the Kaggle-specific steps (Node/ffmpeg install, the Hub upload) — see README.
"""
import argparse
import os
import shutil
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))


def run(cmd, cwd=None, env=None, check=True):
    print("$", " ".join(cmd), flush=True)
    r = subprocess.run(cmd, cwd=cwd, env=env)
    if check and r.returncode != 0:
        sys.exit(f"step failed ({r.returncode}): {' '.join(cmd)}")
    return r


def ensure_node(env):
    if shutil.which("node") and int(subprocess.run(["node", "-v"], capture_output=True, text=True).stdout.strip()[1:].split(".")[0]) >= 20:
        return
    print("installing Node.js 20 …", flush=True)
    run(["curl", "-fsSL", "https://nodejs.org/dist/v20.19.0/node-v20.19.0-linux-x64.tar.xz", "-o", "/tmp/node.tar.xz"])
    run(["tar", "-xJf", "/tmp/node.tar.xz", "-C", "/opt"], check=False) if os.access("/opt", os.W_OK) else run(["tar", "-xJf", "/tmp/node.tar.xz", "-C", os.path.expanduser("~")])
    base = "/opt/node-v20.19.0-linux-x64" if os.path.exists("/opt/node-v20.19.0-linux-x64") else os.path.expanduser("~/node-v20.19.0-linux-x64")
    env["PATH"] = os.path.join(base, "bin") + os.pathsep + env["PATH"]


def ensure_ffmpeg(env):
    if shutil.which("ffmpeg"):
        return
    print("installing a static ffmpeg …", flush=True)
    run([sys.executable, "-m", "pip", "install", "-q", "imageio-ffmpeg", "huggingface_hub"])
    import imageio_ffmpeg  # noqa: E402
    exe = imageio_ffmpeg.get_ffmpeg_exe()
    os.makedirs("/tmp/bin", exist_ok=True)
    os.symlink(exe, "/tmp/bin/ffmpeg") if not os.path.exists("/tmp/bin/ffmpeg") else None
    env["PATH"] = "/tmp/bin" + os.pathsep + env["PATH"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", required=True, help="Hugging Face repo id, e.g. user/ria-takeover-film")
    ap.add_argument("--atlas", default="build", choices=["build", "download", "skip"])
    ap.add_argument("--atlas-repo", default="", help="Hub dataset repo holding build/figure3d (for --atlas download)")
    ap.add_argument("--segments", default="", help="e.g. 0-11 (default: all)")
    ap.add_argument("--scale", default="1")
    ap.add_argument("--samples", default="4")
    ap.add_argument("--no-upload", action="store_true")
    a = ap.parse_args()

    env = dict(os.environ)
    ensure_node(env)
    ensure_ffmpeg(env)
    run(["node", "-v"], env=env)
    run(["ffmpeg", "-version"], env=env, check=False)
    run(["npm", "install", "--no-audit", "--no-fund"], cwd=HERE, env=env)

    # narration (cached on disk; re-runs only when the script changes)
    if not os.path.exists(os.path.join(HERE, "build", "tts", "manifest.json")):
        run(["node", "tools/synthesize.mjs"], cwd=HERE, env=env)

    # the 3D presenter
    if a.atlas == "build":
        if subprocess.run([sys.executable, "-c", "import bpy"], capture_output=True).returncode:
            run([sys.executable, "-m", "pip", "install", "-q", "bpy"], env=env)
        run([sys.executable, "blender/character_atlas.py", "--", "--out", "build/figure3d", "--samples", a.samples], cwd=HERE, env=env)
    elif a.atlas == "download":
        from huggingface_hub import snapshot_download
        snapshot_download(repo_id=a.atlas_repo or f"{a.repo}-assets", repo_type="dataset", local_dir=os.path.join(HERE, "build"), token=os.environ.get("HF_TOKEN"))
    if a.atlas != "skip":
        # the same two gates as `npm run qa` — a layout OR motion violation fails the pipeline
        run(["node", "tools/qa-layout.mjs", "--json", "build/qa/layout.json"], cwd=HERE, env=env)
        run(["node", "tools/qa-motion.mjs", "--csv", "build/qa/motion.csv"], cwd=HERE, env=env)

    # picture + sound → H.264 master
    cmd = ["node", "tools/render-clip.mjs", "--cut", "full", "--scale", a.scale]
    if a.segments:
        lo, hi = a.segments.split("-")
        cmd += ["--from", lo, "--to", hi]
    t0 = time.time()
    run(cmd, cwd=HERE, env=env)
    print(f"render: {time.time() - t0:.0f} s", flush=True)

    # upload
    if a.no_upload:
        return
    token = os.environ.get("HF_TOKEN") or os.environ.get("HUGGING_FACE_HUB_TOKEN")
    if not token:
        sys.exit("HF_TOKEN is not set — add it as a Kaggle secret (Add-ons → Secrets).")
    from huggingface_hub import HfApi
    api = HfApi(token=token)
    api.create_repo(repo_id=a.repo, exist_ok=True)
    final = os.path.abspath(os.path.join(HERE, "..", "..", "download"))
    for name in sorted(os.listdir(final)):
        if name.endswith(".mp4"):
            api.upload_file(path_or_fileobj=os.path.join(final, name), path_in_repo=name, repo_id=a.repo, repo_type="model")
            print(f"uploaded {name} → https://huggingface.co/{a.repo}", flush=True)


if __name__ == "__main__":
    main()
