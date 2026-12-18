"""Run the whole comparison, one model at a time. Finished runs are skipped, so it can be stopped and restarted.

    python training/run_all.py tune               pick each method's learning rate (validation only)
    python training/run_all.py final              5 seeds per method with that rate, then score the test set
    python training/run_all.py final --only frozen lora3
"""
import argparse
import json
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
RUNS = HERE / "runs"

# Every method gets the same number of tries.
RATES = {
    "frozen_simple": (3e-4, 1e-3, 3e-3),
    "frozen": (3e-4, 1e-3, 3e-3),
    "last6": (3e-5, 1e-4, 3e-4),
    "lora": (1e-4, 3e-4, 5e-4),
    "lora3": (1e-4, 3e-4, 5e-4),
    "full": (1e-5, 3e-5, 1e-4),
    "unet": (3e-4, 1e-3, 3e-3),
    "radar": (3e-4, 1e-3, 3e-3),
}


def results(kind, split):
    return [json.loads(p.read_text()) for p in sorted((RUNS / kind / split).glob("*/result.json"))]


def tried(method):
    """{learning rate: validation score} on the fair split, with seed 0."""
    return {x["lr"]: x["val_iou"] for x in results("tune", "place")
            if x["method"] == method and x["size"] == 224 and x["steps"] == 5000}


def still_to_try(method):
    done = tried(method)
    return [lr for lr in RATES[method] if lr not in done]


def best_rate(method):
    if still_to_try(method):
        raise SystemExit(f"Run 'tune' first: {method} still has learning rates to try.")
    done = tried(method)
    return max(done, key=done.get)


def run(method, split, seed, lr, final=False):
    cmd = [sys.executable, "-I", str(HERE / "train.py"), "--method", method, "--split", split, "--seed", str(seed), "--lr", str(lr)]
    if subprocess.run(cmd + (["--final"] if final else [])).returncode:
        raise SystemExit(f"{method} on {split}, seed {seed}, failed.")


def main():
    a = argparse.ArgumentParser()
    a.add_argument("stage", choices=("tune", "final"))
    a.add_argument("--only", nargs="+", choices=RATES, default=list(RATES))
    a.add_argument("--splits", nargs="+", choices=("place", "published"), default=["place", "published"])
    a.add_argument("--seeds", type=int, default=5, help="runs per method; finished ones are kept, so 1 now and 5 later is fine")
    a = a.parse_args()
    start = time.time()
    if a.stage == "tune":
        for m in a.only:
            for lr in still_to_try(m):
                run(m, "place", 0, lr)
            print(f"{m}: best learning rate {best_rate(m):g} ({(time.time() - start) / 60:.0f} min)", flush=True)
        return
    jobs = [(m, split, s, best_rate(m)) for split in a.splits for s in range(a.seeds) for m in a.only]
    for n, job in enumerate(jobs, 1):
        print(f"[{n}/{len(jobs)}, {(time.time() - start) / 60:.0f} min]", flush=True)
        run(*job, final=True)
    print(f"All {len(jobs)} runs finished in {(time.time() - start) / 3600:.1f} hours.")


if __name__ == "__main__":
    main()
