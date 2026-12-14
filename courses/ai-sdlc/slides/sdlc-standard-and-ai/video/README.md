# Local Qwen TTS

the workspace root). An empty, missing or other `TTS` exits 64 before any work. The qwen option launches the installed
official `qwen-tts-demo` CLI as a child process, calls its Gradio interface
through the JavaScript client, and binds the demo to `127.0.0.1`. The wrapper
sets `HF_HUB_OFFLINE=1` and `TRANSFORMERS_OFFLINE=1` by default. Set
`TTS_ONLINE=1` only when an intentional model download is wanted.

The voice sample `voice/female-ref.wav` is not in Git: the first `TTS=qwen` run downloads it from the
[voice-sample release](https://github.com/apolenkov/onec-ai-guide-site/releases/tag/voice-sample).

The JavaScript client `@gradio/client` is a dependency of the workspace root and comes with
`npm ci --ignore-scripts` there. Its typings do not resolve under NodeNext, so `tts-neural/gradio.ts` declares the
methods it uses and checks them at run time.

Install `qwen-tts` and cache `Qwen/Qwen3-TTS-12Hz-1.7B-Base` separately in the
local `~/.local/share/tts-qwen3` environment. The wrapper does not install Python
packages or fetch model weights by default. It resolves a cached Hugging Face
snapshot and passes its local path to the CLI. Use `TTS_NEURAL_CLI` to point at a
compatible `qwen-tts-demo` executable and `QWEN_TTS_MODEL` / `TTS_DEVICE` to
select a checkpoint and device. From the workspace root, run `npm run tts:onec -- OUTDIR
courses/ai-sdlc/slides/sdlc-standard-and-ai/video/talk-spoken.txt
courses/ai-sdlc/slides/sdlc-standard-and-ai/video/voice/female-ref.wav
courses/ai-sdlc/slides/sdlc-standard-and-ai/video/voice/female-ref.txt --dry-run`
to inspect line count without starting inference.

Each non-empty spoken line becomes one WAV. The wrapper splits at sentence
boundaries and inserts 0.3 seconds of silence between sentence audio.

The official Gradio `run_voice_clone` callback does not expose a random seed
parameter, so the wrapper sets none: repeated inference can produce different audio.

The subprocess tests (`npm run test:onec-builds` from
the root, together with the briefing build test; they need ffmpeg) use a synthetic loopback CLI; they neither fetch weights nor send audio off-device.
The parsing tests in `tts-neural.test.ts` run with `npm test`.
