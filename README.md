# Parth Mohnot — Portfolio & Engineering Showcase

Interactive engineering portfolio hosted at **[parthmohnot.dev](https://parthmohnot.dev)** .


## Research — [UCSB ArchLab](https://www.arch.cs.ucsb.edu/) (Mar 2026 – Present)

Undergraduate researcher in [UCSB ArchLab](https://www.arch.cs.ucsb.edu/people/index.html) ([UCSB CS](https://cs.ucsb.edu/)) working on memory-efficient machine learning systems, reproducible PyTorch evaluation tooling, and numerical stability for resource-constrained hardware.

---

## Featured Builds

| Build | Focus | Key Engineering & Verified Metrics |
| :--- | :--- | :--- |
| [**Pilot**](https://github.com/parm2006/Pilot) | Accessibility · Computer Vision · Voice | Controls Windows hands-free via webcam & voice. Live human RGB & dark-room Active IR (Windows ALS IR→RGB auto-return, `6fd3684`): **`100%` face det**, **`10/10` left-wink**, **`5/5` eye-drag** (`0` cross-talk), **`100%` blink aim-freeze**, `11.05/26.60/33.20 ms` RGB (`29.7 FPS`) & `14.55/22.64/31.25 ms` IR (`29.9 FPS`, `-53.4%` jitter) compute, `3.25%` diag RGB aiming (`5.64%` IR). Backed by `79.4 FPS` CPU ceiling (`145.7 MB` RSS), 120 Hz cursor interpolation, Win32 UIA click snapping, streaming `LocalAgreement-2` dictation with palm muting, wake listener, and Inno Setup installer. |
| [**Conduit**](https://github.com/parm2006/Conduit) | Systems · Networking · Hardware Video | Shares one mouse, keyboard, clipboard, files, and `60 FPS` screen across nearby Windows PCs over Wi-Fi. Streams DXGI + hardware H.264 (`0.67/1.48/2.95 ms` Snapdragon loopback `first_rx→present`, `0` drops; `0.74 ms` p50 Intel QSV) over `0.8/1.3/1.4 µs` BCrypt AES-256-GCM UDP. 65 s live 2-PC Wi-Fi soak: sender `2b5ce6b` **`2,684 f` (`41.3 FPS`), `0` drops/errs, `13.68/20.59/23.54 ms` QSV enc, `0.50/2.01/8.23 ms` send**; rx `0.41/1.17/3.06 ms` decode, `0.32/0.69/1.75 ms` present, `35,973/35,973` auth, **`1,004` frags / `302` frames live-recovered** by striped XOR FEC. Prod-C++ 36k-frame sweep (`0` corrupt): 3% uniform P `74.4%→97.2%`, IDR `15.3%→87.6%`, 3% Gilbert-Elliott burst `L=3` IDR **`49.7%→93.3%`** (`1.0/1.0/2.0 µs` P / `5.0/7.0/12.0 µs` IDR encode). `791→65 ms` startup diagnostic, Chrome tab handoff, and `13.2` med / `17.6` peak `MiB/s` LAN paste. |
| [**Neural Networks in Rust**](https://github.com/parm2006/NeuralNetworksRust) | Deep Learning · Rust · Autograd | Deep-learning framework from scratch in Rust (`std + rand` only; zero C/C++, PyTorch, or BLAS) with strided broadcasting tensors, reverse-mode autograd, thread-local `no_grad` (`-29.0%` forward allocs, `62→44`), neural layers, and zero-alloc `SGD` (**`18.0/18.1/20.9 µs`**, `2.60×` faster, `0` allocs/step) & `AdamW` optimizers. Reaches `96.69%` MNIST accuracy (`784→128→64→10` MLP). At `e675631` (native i5-9400 x64 MSVC): direct `matmul` backward cuts `b=1` `fwd_bwd` heap **`-98.5%`** (`932.6 KB → 14.0 KB` `MSELoss`) and speeds dense backward **`5.1×–5.9×`** (`1.33×–1.69×` net A/B gain). Keeping `aval == 0.0` delivers `3.9×–4.1×` faster `81%`-zero MNIST forward at `b=32..256` (`37.0 µs` `b=1` native x64; idle `nnrust.wasm` Node v20 V8: `51.8 / 62.7 / 225.9 µs` MNIST p50/p95/p99). |
| [**WinDirStat AI Companion**](https://github.com/parm2006/windirstat_companion) | Local + BYOK LLM · C++/MFC · C#/.NET 10 | Minimal C++ fork of WinDirStat (`v2.9.3`) embedding a WebView2 chat pane (`AiAgentPane.cpp`, Job Object `KILL_ON_JOB_CLOSE`) backed by a loopback `.NET 10` server (`127.0.0.1`, constant-time `X-Wds-Token`: `401` unauth / `0.29 / 0.80 / 5.58 ms` p50/p95/p99 idle ARM64). Streams bounded `20`-child / `1 MiB` JSON snapshots (`77 / 100 / 205 µs` x64 / `159 / 344 / 3,233 µs` idle ARM64; `5/5` oversized rejected) into a `157k` x64 / `226k` idle ARM64 `paths/s` deterministic classifier, zero-LLM known-path KB, DPAPI secrets, PII redaction (`50k/50k` lossless round-trips, `0` leaks), a `500`-path cross-PC guard (`250/250` vital blocked, `0/250` FP) with **NTFS junction & reparse-point resolution** (`e855c592`), `13/13` command guards, and `FOF_ALLOWUNDO` Recycle-Bin-only execution for local Ollama or BYOK cloud LLMs. |
| [**Simple English RAG (SER)**](https://github.com/parm2006/SimpleEnglishRag) | RAG · Hybrid Search · MCP · Qdrant | Local-first federated search engine & MCP server over Simple English Wikipedia (`476,536`-chunk cloud snapshot: Hybrid Dense + BM25 + RRF **`96.9%` Hit@5**, `0.802` MRR, `114 ms` p50; removed INT8 cross-encoder after `-6.3%` Hit@1 & `25×` slowdown) plus local PDFs (`LiteParse` + `OCRia-nano-1`, no Ollama; `2`-page mixed digital/200 DPI scanned sample: `47/47` & `48/48` tokens, `2/2` breadcrumbs, `664.5 ms` warm p50), Python AST code chunking, and SSRF-guarded web ingest. Post-fix `858d986` dump subset (`465` chunks, `N=32`): Hybrid FP32 `100%/100%` Hit@1/5 (`39.4 / 76.6 / 89.0 ms` p50/p95/p99), BM25 `1.13 / 3.35 / 45.10 ms`; full dump `242,710` articles → `776,617` chunks (`66.4%` breadcrumbs, `0` heading leaks), `4×` INT8 quantization, and `0.65` pure-dense cosine guardrail (`0.0%` OOD FPR subset). |
| [**Terraria Pixel Art Converter**](https://github.com/parm2006/terraria-pixel-converter)<br>([Live app](https://terraria-pixel-art-converter.vercel.app/)) | Image Processing · CIE Lab · Web | Turns pixel art into a Terraria blueprint with an in-game material list. Reconstructs the grid and cleans noisy cells via consensus logic, matching `544` blocks & walls in perceptual CIE Lab color space. |

---

## More Projects

- [**OratorAI**](https://github.com/parm2006/Orator-AI) ([Live app](https://oratorai-app.vercel.app)) — Full-stack AI speaking, presentation, and live debate coaching web app (18+) with a 12-week curriculum, branching roleplay, cue-note teleprompter with prosody metrics, and dual voiced AI debaters (React 19, TypeScript, Vercel Serverless, Google Gemini + Gemini 3.8 TTS, Supabase PostgreSQL/RLS).
- [**Freezlit**](https://github.com/parm2006/freezlit) ([Live website](https://parm2006.github.io/freezlit/) · [Releases](https://github.com/parm2006/freezlit/releases/latest)) — Free, offline-first study app (`v1.5.5`) for Windows and Mac with flashcards, spaced review, and zero tracking.
- [**Scholarly Search Engine**](https://github.com/parm2006/Scholarly-Search-Engine) — Search engine foundation for Particle, a YouTube-style feed for scholarly papers to follow researchers, explore related papers, and spotlight underrepresented scholars.
- [**Idea Queue**](https://github.com/parm2006/IdeaQueue) ([Live app](https://ideaqueue.vercel.app) · [iPhone Shortcut](https://www.icloud.com/shortcuts/893e0a8928bf45df9fd9c9e8bec8a7ea)) — Spiral-notebook-inspired priority queue for capturing and ranking ideas, backed by React, Supabase, and Google OAuth.
- [**Clash of Clanker**](https://github.com/parm2006/ClashofClanker) ([Live website](https://parm2006.github.io/ClashofClanker/)) — Automates Clash of Clans battles, resource collection, and upgrades without locking up your PC (`20+` users).

---

## License

Copyright (c) 2026 Parth Mohnot. Licensed under the [MIT License](LICENSE).
