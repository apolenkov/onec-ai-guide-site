# Local Qwen TTS

`build-video-neural.ts` keeps the `TTS=qwen` option. It launches the installed
official `qwen-tts-demo` CLI as a child process, calls its Gradio interface
through the JavaScript client, and binds the demo to `127.0.0.1`. The wrapper
sets `HF_HUB_OFFLINE=1` and `TRANSFORMERS_OFFLINE=1` by default. Set
`TTS_ONLINE=1` only when an intentional model download is wanted.

The voice sample `voice/female-ref.wav` is not in Git: the first `TTS=qwen` run downloads it from the
[voice-sample release](https://github.com/apolenkov/onec-ai-guide-site/releases/tag/voice-sample).

Install the JavaScript client once from the repository root:

```sh
npm ci --prefix courses/ai-sdlc/slides/sdlc-standard-and-ai/video
```

Install `qwen-tts` and cache `Qwen/Qwen3-TTS-12Hz-1.7B-Base` separately in the
local `~/.local/share/tts-qwen3` environment. The wrapper does not install Python
packages or fetch model weights by default. It resolves a cached Hugging Face
snapshot and passes its local path to the CLI. Use `TTS_NEURAL_CLI` to point at a
compatible `qwen-tts-demo` executable and `QWEN_TTS_MODEL` / `TTS_DEVICE` to
select a checkpoint and device. Run `node tts-neural.ts OUTDIR talk-spoken.txt
voice/female-ref.wav voice/female-ref.txt --dry-run` to inspect line count
without starting inference.

Each non-empty spoken line becomes one WAV. The wrapper splits at sentence
boundaries and inserts 0.3 seconds of silence between sentence audio, matching
the former script.

The official Gradio `run_voice_clone` callback does not expose a random seed
parameter. The previous Python script set `torch.manual_seed(1000 + line * 10 + segment)`
for each sentence. Repeated inference with this interface can produce different
audio.

One offline inference smoke test generated a short synthetic line from the
synthetic reference and produced a 2.16-second, mono 24 kHz WAV. The subprocess
tests use a synthetic loopback CLI; they neither fetch weights nor send audio
off-device.
