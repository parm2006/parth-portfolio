# Parth Mohnot — Portfolio & Engineering Showcase

Interactive engineering portfolio hosted at **[parthmohnot.dev](https://parthmohnot.dev)** ([Resume view](https://parthmohnot.dev/resume)).

The web frontend lives in [`pmdev/`](pmdev/) (Three.js 3D orbital hero, Web Audio F-Lydian radar engine, compiled Rust WASM MNIST widget, live terminal search, and interactive demos).

---

## Research — UCSB ArchLab (Mar 2026 – Present)

Memory-efficient zeroth-order optimization (Top-K MeZO) for edge-device language and speech models (manuscript currently under peer review):
- **Llama-3.2-1B (12 Top-K MeZO runs):** `65.6%` SST-2 accuracy at `95.2%` measured activation sparsity without backward-pass activation graphs.
- **Whisper-Tiny:** Evaluated across `2,703` LibriSpeech utterances using paired forward perturbation replay and FP16 overflow/gradient guards.

---

## Featured Builds

| Build | Focus | Key Engineering & Verified Metrics |
| :--- | :--- | :--- |
| [**Pilot**](https://github.com/parm2006/Pilot) | Accessibility · Computer Vision · Voice | Hands-free Windows control using 9-point Ridge calibration, adaptive 1-Euro + dynamic bubble smoothing (`83.6 µs/frame`, `-88.5%` dwell RMS error, `-99.6%` jitter vs. raw MediaPipe), frame-7 left-eye wink click, sustained right-eye drag, offline Whisper dictation, and palm-gesture muting. |
| [**Conduit**](https://github.com/parm2006/Conduit) | Systems · Networking · Hardware Video | Wireless Windows KVM (`v7.3.1`) with hardware scan-code input (`3.3 µs` cursor projection), `60 FPS` DXGI Desktop Duplication + H.264 MFT video (`~12×` faster local decoder startup via `VT_UI4` fix: `791 ms → 65 ms`), `1.19 GiB/s` AES-256-GCM UDP framing (`5.0 µs/pkt`), D3D11 rendering, TLS/RSA pairing, Chrome tab handoff, and `256 KiB` sliding-window file relay (`~5.5 MiB/s` LAN). |
| [**Neural Networks in Rust**](https://github.com/parm2006/NeuralNetworksRust) | Deep Learning · Rust · Autograd | Pure-Rust deep-learning framework (`std + rand` only; zero BLAS or C/C++) implementing strided tensors, reverse-mode autograd, Flatten/Linear/ReLU/Sigmoid/Softmax layers, SGD/AdamW, and binary `.bin` checkpoints. Verified on `152/152` finite-diff tests (`tol ≤ 1e-3`), `96.69%` MNIST test accuracy, `32.5 µs` `batch=1` inference (`4.6×` faster than 1-thread PyTorch CPU, `3.87×` vs. NumPy, `89×` vs. pure Python), and `97×` faster batch-64 steps than pure Python. |
| [**Simple English RAG (SER)**](https://github.com/parm2006/SimpleEnglishRag) | RAG · Hybrid Search · MCP · Qdrant | Local-first RAG engine & MCP server over `476k+` Simple English Wikipedia chunks (`48.9 ms` p50 hybrid FastEmbed ONNX + BM25 RRF, `+6.2%` Hit@k over dense-only), `4×` vector RAM reduction via Qdrant INT8 (`1,536 B → 384 B/vec`), `10.9×` faster local PDF ingest (`4.77` vs `0.44 pages/s`; `0.873` F1), `143k chunks/s` streaming XML, and `≥ 0.40` citation guardrails. |
| [**WinDirStat AI Companion**](https://github.com/parm2006/windirstat_companion) | Local LLM · C++23/MFC · C#/.NET 10 | Unofficial WinDirStat fork bridging native C++23/MFC scan metadata across a bounded v1 JSON IPC contract (`20-child cap`, `1 MiB guard`, `2.0 ms` p50) to an isolated C#/.NET 10 WPF Ollama assistant, paired with a `372k paths/s` deterministic safety classifier separating model text from NTFS deletion controls. |
| [**Terraria Pixel Art Converter**](https://github.com/parm2006/terraria-pixel-converter)<br>([Live app](https://terraria-pixel-art-converter.vercel.app/)) | Image Processing · CIE Lab · Web | Reconstructs pixel grids with consensus filtering, quantizes palettes using CIE Lab `ΔE` perceptual distance, and exports block/wall material lists. |

---

## More Projects

- [**Freezlit**](https://github.com/parm2006/freezlit) ([Releases](https://github.com/parm2006/freezlit/releases/latest)) — Offline-first Windows SQLite study app (`v1.5.5`) with SM-2 spaced repetition, continuous Learn mode, 6 study games, and auto-updating `FreezlitSetup.exe`.
- [**IdeaQueue**](https://github.com/parm2006/IdeaQueue) ([Live app](https://ideaqueue.vercel.app)) — Spiral-notebook priority queue in React 19, TypeScript, and Supabase Postgres with synced binary heap aging, Apple Shortcuts capture, and MCP integration.
- [**Scholarly Search Engine**](https://github.com/parm2006/Scholarly-Search-Engine) — FastAPI, SQLAlchemy, and PostgreSQL paper retrieval platform with arXiv/Crossref ingestion spotlighting women and underrepresented researchers.
- [**Clash of Clanker**](https://github.com/parm2006/Clash-of-Clanker) — Computer-vision Android emulator bot (`100+` community users) combining OpenCV template matching with ADB UI automation.

---

## License

Copyright (c) 2026 Parth Mohnot. Licensed under the [MIT License](LICENSE).
