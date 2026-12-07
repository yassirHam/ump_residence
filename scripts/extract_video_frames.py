"""Extract evenly spaced frames from the reference design videos for review.

Usage: python scripts/extract_video_frames.py [frames_per_video]
Outputs to tmp_frames/<video-index>/frame_XX.jpg (gitignored scratch folder).
"""
import sys
from pathlib import Path

import cv2

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "frontend-desings"
OUT = ROOT / "tmp_frames"
N = int(sys.argv[1]) if len(sys.argv) > 1 else 16

for i, video in enumerate(sorted(SRC.glob("*.mp4"))):
    cap = cv2.VideoCapture(str(video))
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    dest = OUT / str(i)
    dest.mkdir(parents=True, exist_ok=True)
    print(f"[{i}] {video.name}: {total} frames, {total / fps:.1f}s")
    for k in range(N):
        idx = int(total * (k + 0.5) / N)
        cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
        ok, frame = cap.read()
        if not ok:
            continue
        h, w = frame.shape[:2]
        scale = 540 / max(h, w)
        frame = cv2.resize(frame, (int(w * scale), int(h * scale)))
        cv2.imwrite(str(dest / f"frame_{k:02d}.jpg"), frame, [cv2.IMWRITE_JPEG_QUALITY, 70])
    cap.release()
