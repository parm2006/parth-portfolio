# Parth Mohnot — Portfolio & Engineering Showcase

Interactive engineering portfolio hosted at **[parthmohnot.dev](https://parthmohnot.dev)** .


## Research — [UCSB ArchLab](https://www.arch.cs.ucsb.edu/) (Mar 2026 – Present)

Undergraduate researcher in [UCSB ArchLab](https://www.arch.cs.ucsb.edu/people/index.html) ([UCSB CS](https://cs.ucsb.edu/)) working on memory-efficient machine learning systems, reproducible PyTorch evaluation tooling, and numerical stability for resource-constrained hardware.

---

## Featured Builds

| Build | Focus | Key Engineering & Verified Metrics |
| :--- | :--- | :--- |
| [**Pilot**](https://github.com/parm2006/Pilot) | Accessibility · Computer Vision · Voice | Controls Windows hands-free using a standard webcam and voice (`79.4 FPS` at `640×480`, `12.25 ms` p50, `145.7 MB` peak RSS on Snapdragon X Elite CPU). Stabilizes MediaPipe gaze with 9-point Ridge calibration (`31.5 px` / `0.83°` held-out mean), a 1-Euro filter (`12.1 µs` p50 post-landmark pass; `-91.0%` jitter, `-72.4%` dwell error), and 120 Hz bubble-glide interpolation. Pairs wink-to-click (`0.0%` sym blink FP, mid-wink dip `0%→100%`) and right-eye drag with Windows Hello active IR night vision, Win32 UIA click snapping + voice number grid, streaming `LocalAgreement-2` Moonshine/Whisper dictation, 2D palm muting, and a PowerShell 5.1 wake listener. |
| [**Conduit**](https://github.com/parm2006/Conduit) | Systems · Networking · Hardware Video | Shares one mouse, keyboard, clipboard, files, and `60 FPS` screen across nearby Windows PCs over Wi-Fi. Streams DXGI + hardware H.264 at `1.17 ms` p50 receive-to-present latency (`~12×` faster first-frame startup: `791 ms → 65 ms`) and `10.9 ms` median cursor switching over AES-256-GCM UDP, plus TLS/RSA pairing, Chrome tab handoff, BLAKE3 LAN paste (`13.2 MiB/s` median, `~2.4×` faster), and `1,135` Python + C++17 tests (`/guard:cf`). |
| [**Neural Networks in Rust**](https://github.com/parm2006/NeuralNetworksRust) | Deep Learning · Rust · Autograd | Deep-learning framework from scratch in Rust (`std + rand` only; zero C/C++, PyTorch, or BLAS) with strided broadcasting tensors, reverse-mode autograd, neural layers, and SGD/AdamW. Passes `152/152` tests and reaches `96.69%` MNIST accuracy with `32.5 µs` single-sample inference (`3.87×` vs. NumPy, `4.6×` vs. 1-thread PyTorch, `89×` vs. pure Python). |
| [**WinDirStat AI Companion**](https://github.com/parm2006/windirstat_companion) | Local LLM · C++23/MFC · C#/.NET 10 | Adds a local Ollama assistant to WinDirStat by streaming bounded C++23/MFC scan metadata to an isolated C#/.NET 10 UI in `2.0 ms` (median) without full-tree serialization. A `372k paths/s` deterministic classifier keeps LLM explanations strictly separate from NTFS delete controls. |
| [**Simple English RAG (SER)**](https://github.com/parm2006/SimpleEnglishRag) | RAG · Hybrid Search · MCP · Qdrant | Offline knowledge engine & MCP server searching `476k+` Simple English Wikipedia chunks via hybrid dense + BM25 RRF (`48.9 ms` median, `+6.2%` Hit@k over dense-only) with `4×` INT8 vector RAM savings. Adds `10.9×` faster PDF parsing (`0.873` F1), streaming XML chunking (`143k chunks/s`), and `≥ 0.40` citation guardrails. |
| [**Terraria Pixel Art Converter**](https://github.com/parm2006/terraria-pixel-converter)<br>([Live app](https://terraria-pixel-art-converter.vercel.app/)) | Image Processing · CIE Lab · Web | Turns pixel art into a Terraria blueprint with an in-game material list. Reconstructs the grid and cleans noisy cells via consensus logic, matching `544` blocks & walls in perceptual CIE Lab color space (`15.8 ms` median native `32×32`). |

---

## More Projects

- [**Freezlit**](https://github.com/parm2006/freezlit) ([Live website](https://parm2006.github.io/freezlit/) · [Releases](https://github.com/parm2006/freezlit/releases/latest)) — Free, offline-first study app (`v1.5.5`) for Windows and Mac with flashcards, spaced review, and zero tracking.
- [**Scholarly Search Engine**](https://github.com/parm2006/Scholarly-Search-Engine) — Search engine foundation for Particle, a YouTube-style feed for scholarly papers to follow researchers, explore related papers, and spotlight underrepresented scholars.
- [**Idea Queue**](https://github.com/parm2006/IdeaQueue) ([Live app](https://ideaqueue.vercel.app) · [iPhone Shortcut](https://www.icloud.com/shortcuts/893e0a8928bf45df9fd9c9e8bec8a7ea)) — Spiral-notebook-inspired priority queue for capturing and ranking ideas, backed by React, Supabase, and Google OAuth.
- [**Clash of Clanker**](https://github.com/parm2006/ClashofClanker) ([Live website](https://parm2006.github.io/ClashofClanker/)) — Automates Clash of Clans battles, resource collection, and upgrades without locking up your PC (`20+` users).

---

## License

Copyright (c) 2026 Parth Mohnot. Licensed under the [MIT License](LICENSE).
