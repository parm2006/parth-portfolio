# Parth Mohnot — Portfolio & Engineering Showcase

Interactive engineering portfolio hosted at **[parthmohnot.dev](https://parthmohnot.dev)** .


## Research — [UCSB ArchLab](https://www.arch.cs.ucsb.edu/) (Mar 2026 – Present)

Undergraduate researcher in [UCSB ArchLab](https://www.arch.cs.ucsb.edu/people/index.html) ([UCSB CS](https://cs.ucsb.edu/)) working on memory-efficient machine learning systems, reproducible PyTorch evaluation tooling, and numerical stability for resource-constrained hardware.

---

## Featured Builds

| Build | Focus | Key Engineering & Verified Metrics |
| :--- | :--- | :--- |
| [**Pilot**](https://github.com/parm2006/Pilot) | Accessibility · Computer Vision · Voice | Controls Windows hands-free using a standard webcam and voice (`79.4 FPS` at `640×480`, `12.25 / 15.01 / 17.28 ms` p50/p95/p99, `145.7 MB` peak RSS on Snapdragon X Elite CPU). Stabilizes MediaPipe gaze with 9-point Ridge calibration (`31.5 px` / `0.83°` held-out mean), a 1-Euro filter (`12.1 / 20.1 / 83.8 µs` p50/p95/p99 post-landmark pass; `-91.0%` jitter, `-72.4%` dwell error), and 120 Hz bubble-glide interpolation. Pairs wink-to-click (`0.0%` sym blink FP, mid-wink dip `0%→100%`) and right-eye drag with Windows Hello active IR night vision, Win32 UIA click snapping + voice number grid, streaming `LocalAgreement-2` Moonshine/Whisper dictation, 2D palm muting, a PowerShell 5.1 wake listener, and an Inno Setup installer. |
| [**Conduit**](https://github.com/parm2006/Conduit) | Systems · Networking · Hardware Video | Shares one mouse, keyboard, clipboard, files, and `60 FPS` screen across nearby Windows PCs over Wi-Fi. Streams DXGI + hardware H.264 (Intel QSV MFT, `0.74 ms` p50 loopback `first_rx→present`, `0` drops over `2.2 s`) over `0.8 / 1.3 / 1.4 µs` (p50/p95/p99) BCrypt AES-256-GCM UDP with striped XOR FEC (`3%` uniform loss: P-frame `73.1%→97.9%`, IDR `13.5%→86.6%`, `0/20,000` corrupt), `12 ms` reorder queue, and paired JPEG fallback; `VT_BOOL → VT_UI4` decoder fix cut startup diagnostic `791 ms → 65 ms`. Includes SHA-256 TLS pinning, Chrome tab handoff, BLAKE3 LAN paste (`13.2` med / `17.6` peak `MiB/s`), Wi-Fi logs (`1.17 / 9.54 ms` `rx→present`, `10.9 / 29.4 ms` switch), and native `/guard:cf` builds. |
| [**Neural Networks in Rust**](https://github.com/parm2006/NeuralNetworksRust) | Deep Learning · Rust · Autograd | Deep-learning framework from scratch in Rust (`std + rand` only; zero C/C++, PyTorch, or BLAS) with strided broadcasting tensors, reverse-mode autograd, thread-local `no_grad` (`-29.0%` forward allocs, `62→44`), neural layers, and in-place `SGD`/`AdamW` (`0` allocs/step; SGD `19.1 µs`, `2.60×` faster). Reaches `96.69%` MNIST accuracy (`784→128→64→10` MLP). At `e675631` (native i5-9400 x64 MSVC): direct `matmul` backward cuts `b=1` `fwd_bwd` heap **`-98.5%`** (`932.6 KB → 14.0 KB` `MSELoss`) and speeds dense backward **`5.1×–5.9×`** (`176.0 µs` `b=1` `fwd_bwd` vs. `580.1 µs` baseline / `297.1 µs` NumPy 1T; `1.33×–1.69×` net A/B gain because input `x` skips `dL/dx`). Keeping `aval == 0.0` delivers `3.9×–4.1×` faster `81%`-zero MNIST forward at `b=32..256` (`37.0 µs` `b=1` native x64; idle `nnrust.wasm` Node v20 V8: `51.8 / 62.7 / 225.9 µs` MNIST, `151.4 / 244.3 / 589.7 µs` dense p50/p95/p99). |
| [**WinDirStat AI Companion**](https://github.com/parm2006/windirstat_companion) | Local + BYOK LLM · C++/MFC · C#/.NET 10 | Minimal C++ fork of WinDirStat (`v2.9.3`) embedding a WebView2 chat pane (`AiAgentPane.cpp`, Job Object `KILL_ON_JOB_CLOSE`) backed by a loopback `.NET 10` server (`127.0.0.1`, constant-time `X-Wds-Token`: `401` unauth / `0.29 / 0.80 / 5.58 ms` p50/p95/p99 idle ARM64). Streams bounded `20`-child / `1 MiB` JSON snapshots (`77 / 100 / 205 µs` x64 / `159 / 344 / 3,233 µs` idle ARM64; `5/5` oversized rejected) into a `157k` x64 / `226k` idle ARM64 `paths/s` deterministic classifier, zero-LLM known-path KB, DPAPI secrets, PII redaction (`50k/50k` lossless round-trips, `0` leaks), a `500`-path cross-PC guard (`250/250` vital blocked, `0/250` FP), `13/13` command guards, and `FOF_ALLOWUNDO` Recycle-Bin-only execution for local Ollama or BYOK cloud LLMs. |
| [**Simple English RAG (SER)**](https://github.com/parm2006/SimpleEnglishRag) | RAG · Hybrid Search · MCP · Qdrant | Local-first federated search engine & MCP server over Simple English Wikipedia (`476,536`-chunk cloud snapshot: Hybrid Dense + BM25 + RRF **`96.9%` Hit@5**, `0.802` MRR, `114 ms` p50; removed INT8 cross-encoder after `-6.3%` Hit@1 & `25×` slowdown) plus local PDFs (`LiteParse` + `OCRia-nano-1`, no Ollama; `2`-page mixed digital/200 DPI scanned sample: `47/47` & `48/48` tokens, `2/2` breadcrumbs, `664.5 ms` warm p50), Python AST code chunking, and SSRF-guarded web ingest. Post-fix `858d986` dump subset (`465` chunks, `N=32`): Hybrid FP32 `100%/100%` Hit@1/5 (`39.4 / 76.6 / 89.0 ms` p50/p95/p99), BM25 `1.13 / 3.35 / 45.10 ms`; full dump `242,710` articles → `776,617` chunks (`66.4%` breadcrumbs, `0` heading leaks), `4×` INT8 quantization, and `0.65` pure-dense cosine guardrail (`0.0%` OOD FPR subset). |
| [**Terraria Pixel Art Converter**](https://github.com/parm2006/terraria-pixel-converter)<br>([Live app](https://terraria-pixel-art-converter.vercel.app/)) | Image Processing · CIE Lab · Web | Turns pixel art into a Terraria blueprint with an in-game material list. Reconstructs the grid and cleans noisy cells via consensus logic, matching `544` blocks & walls in perceptual CIE Lab color space. |

---

## More Projects

- [**Freezlit**](https://github.com/parm2006/freezlit) ([Live website](https://parm2006.github.io/freezlit/) · [Releases](https://github.com/parm2006/freezlit/releases/latest)) — Free, offline-first study app (`v1.5.5`) for Windows and Mac with flashcards, spaced review, and zero tracking.
- [**Scholarly Search Engine**](https://github.com/parm2006/Scholarly-Search-Engine) — Search engine foundation for Particle, a YouTube-style feed for scholarly papers to follow researchers, explore related papers, and spotlight underrepresented scholars.
- [**Idea Queue**](https://github.com/parm2006/IdeaQueue) ([Live app](https://ideaqueue.vercel.app) · [iPhone Shortcut](https://www.icloud.com/shortcuts/893e0a8928bf45df9fd9c9e8bec8a7ea)) — Spiral-notebook-inspired priority queue for capturing and ranking ideas, backed by React, Supabase, and Google OAuth.
- [**Clash of Clanker**](https://github.com/parm2006/ClashofClanker) ([Live website](https://parm2006.github.io/ClashofClanker/)) — Automates Clash of Clans battles, resource collection, and upgrades without locking up your PC (`20+` users).

---

## License

Copyright (c) 2026 Parth Mohnot. Licensed under the [MIT License](LICENSE).
