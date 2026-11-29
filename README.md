# Project Portfolio

Software and ML projects by Parth Mohnot, spanning machine learning frameworks, local-first RAG and desktop AI tools, accessibility software, low-latency networking, and full-stack web apps.

**Research:** Undergraduate researcher at UCSB ArchLab working on zeroth-order ML optimization and reproducible evaluation in PyTorch and Hugging Face (including an on-device zeroth-order training manuscript currently under peer review).

---

## Featured Projects

| Name | Focus | What it is |
| :--- | :--- | :--- |
| [**Pilot**](https://github.com/parm2006/Pilot) | Accessibility, Computer Vision, Local Voice AI | Hands-free Windows desktop control combining webcam eye-gaze pointer tracking, intentional blink gestures (click, double-click, drag), local voice commands, Whisper speech-to-text dictation, palm-gesture voice muting, emergency-stop shortcuts, an optional local Windows Speech wake listener, and a `PilotSetup.exe` installer. |
| [**SimpleEnglishRag**](https://github.com/parm2006/SimpleEnglishRag) | RAG, Hybrid Search, MCP, Qdrant | Local-first RAG engine and CLI/MCP server indexing 476k+ Simple English Wikipedia chunks with automatic fallback to main English Wikipedia, FastEmbed ONNX dense + BM25 sparse retrieval, RRF fusion, cross-encoder re-ranking, multi-format ingestion (audio, vision, PDFs, tabular, web, AST code), Qdrant Cloud/Local transfer with suspended-cluster auto-wake, INT8 quantization, and confidence-threshold citation guardrails. |
| [**NeuralNetworksRust**](https://github.com/parm2006/NeuralNetworksRust) | Deep Learning, Rust, Autograd | Pure-Rust deep-learning framework built from scratch using only the standard library, featuring dynamic reverse-mode automatic differentiation, strided multidimensional tensors with broadcasting, Linear/Conv2d/MaxPool2d/ReLU/Softmax modules, SGD/Adam/AdamW optimizers, binary `.bin` checkpoints, and finite-difference gradient verification against PyTorch. |
| [**WinDirStat AI Companion**](https://github.com/parm2006/windirstat_companion) | Local LLM, C++23/MFC, C#/.NET 10 | Unofficial WinDirStat fork (`v2.8.5-ai.1`) bridging native C++23/MFC scan metadata across a versioned JSON boundary to an isolated C#/.NET 10 WPF Ollama assistant, keeping nondeterministic model explanations strictly separate from deterministic cleanup and temp-file safety controls. |
| [**Conduit**](https://github.com/parm2006/Conduit) | Systems, Networking, Hardware Video | Windows wireless KVM (`v7.3.1` / `v7.3.2-beta.1`) sharing mouse/keyboard (hardware scan-code injection and 1:1 cursor projection), visual multi-monitor layout and Remote Mode, 60 FPS DXGI Desktop Duplication + hardware H.264 MFT video over AES-256-GCM UDP + Direct3D 11 rendering, bidirectional Chrome tab/window handoff, rich clipboard sync, on-paste file relay, TLS/RSA pairing, and SHA-256-verified in-app updates. |

---

## More Applications & Tools

| Name | Focus | What it is |
| :--- | :--- | :--- |
| [**Freezlit**](https://github.com/parm2006/freezlit)<br>[Releases](https://github.com/parm2006/freezlit/releases/latest) | Desktop Study App, SQLite, Windows | Free offline-first Windows study app (`v1.5.5`) storing decks, images, and SQLite progress locally with zero telemetry or accounts. Includes Flashcards, SM-2-inspired Spaced Review, continuous Learn mode (no study caps or completion gates), Write & Spell, configurable Tests, six study games, cloze/image-occlusion authoring, Quizlet/CSV/TSV/JSON import-export, and a self-updating `FreezlitSetup.exe` installer. |
| [**IdeaQueue**](https://github.com/parm2006/IdeaQueue)<br>[Live app](https://ideaqueue.vercel.app) | React, TypeScript, Supabase, MCP | Spiral-notebook priority queue backed by React 19, TypeScript, Supabase Postgres, and Google OAuth with row-level security. Keeps a browser binary heap synchronized with indexed Postgres priority aging, supports typed/dictated capture and an [iPhone Shortcut](https://www.icloud.com/shortcuts/ace61478ef2547c68fb6341b2e522e24) Wi-Fi outbox, configurable reviewed-note retention, storage caps, and OAuth/MCP agent API integration. |
| [**Orator / Debate Fight Club**](https://github.com/parm2006/Orator_Debate_Sim) | Voice AI, TypeScript, Express, tRPC | Collaborative AI debate and conversation-practice web app (Debate, Sandbox, and Dojo modes) built with React 19, TypeScript, Express, tRPC, MySQL, AWS S3, Deepgram, Gemini, and ElevenLabs. |
| [**StarWarsRag**](https://github.com/parm2006/StarWarsRAG) | RAG CLI, LangChain, Ollama | Command-line question-answering pipeline over Star Wars scripts using FastEmbed embeddings, local Qdrant vector search, and Llama 3.3 via LangChain. |
| [**Scholarly Search Engine**](https://github.com/parm2006/Scholarly-Search-Engine) | Information Retrieval, FastAPI, React | Academic paper search prototype built with FastAPI, SQLAlchemy, PostgreSQL, and arXiv/Crossref ingestion, spotlighting contributions from women and underrepresented researchers. |
| [**Terraria Pixel Art Converter**](https://github.com/parm2006/terraria-pixel-converter)<br>[Live app](https://terraria-pixel-art-converter.vercel.app/) | Image Processing, Python, Web | Converts pixel art images into Terraria block and wall previews and material lists via palette quantization and CIE Lab color matching. |
| [**AI Screenshot Organizer**](https://github.com/parm2006/AI_Screenshot_Organizer) | Multimodal Automation, Gemini, Python | Windows utility that batches screenshots through Google Gemini vision to generate descriptive names and sort files into local folders with path sanitization. |
| [**MathFinder**](https://github.com/parm2006/MathFinder) | Search Algorithms, Python | Algorithmic search tool (DFS, BFS, iterative-deepening DFS, and beam search) for discovering mathematical expressions approximating numeric targets. |
| [**UCSB Coursework**](https://github.com/parm2006/UCSB-coursework) | Coursework Index | Portfolio index for UCSB computer science coursework spanning object-oriented design, data structures and algorithms, computer architecture, and operating systems. |

---

## License

Copyright (c) 2026 Parth Mohnot.

This portfolio repository is licensed under the [MIT License](LICENSE). Linked project repositories may use different licenses or include third-party assets and dependencies with their own terms.
