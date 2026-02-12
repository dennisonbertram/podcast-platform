# Local/Open-Source TTS Research for Podcast Production

**Date:** 2026-02-07
**Purpose:** Evaluate local/open-source TTS models as alternatives to ElevenLabs for generating ~40 episodes of 20-30 minute podcast audio (~4,000-6,000 words per episode) with voice cloning.

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Model-by-Model Analysis](#model-by-model-analysis)
3. [Additional Notable Models (2025-2026)](#additional-notable-models-2025-2026)
4. [Comparison Matrix](#comparison-matrix)
5. [Voice Cloning Best Practices](#voice-cloning-best-practices)
6. [Long-Form Generation Strategies](#long-form-generation-strategies)
7. [Hybrid Approaches](#hybrid-approaches)
8. [Cost Analysis](#cost-analysis)
9. [Recommendations](#recommendations)

---

## Executive Summary

The open-source TTS landscape has evolved dramatically in 2025-2026. Several models now approach or match ElevenLabs quality for voice cloning and narration. For a podcast project requiring voice cloning, long-form stability, and Mac/Apple Silicon compatibility, the top contenders are:

1. **Chatterbox (Resemble AI)** -- Best overall for voice cloning quality, beats ElevenLabs in blind tests (63.75% preference), MIT license, Mac compatible via MPS
2. **F5-TTS** -- Excellent voice cloning from 10s of audio, dedicated MLX port for Apple Silicon, MIT license
3. **Fish Speech / OpenAudio S1** -- Top-ranked on TTS-Arena among open-source models, strong voice cloning, emotion control
4. **Qwen3-TTS** -- 3-second voice cloning, Apache 2.0, but Mac/MLX support is still maturing

For your specific use case (single narrator, long-form storytelling, Mac), **Chatterbox + F5-TTS** would be the strongest combination to evaluate first.

---

## Model-by-Model Analysis

### 1. F5-TTS

**Overview:** A fully non-autoregressive TTS system based on flow matching with Diffusion Transformer (DiT). Considered one of the best single-speaker voice cloning models available.

| Attribute | Details |
|---|---|
| **Voice Cloning** | Zero-shot cloning from ~10 seconds of reference audio. High fidelity reproduction of timbre, intonation, and expressiveness. |
| **Quality** | Excellent naturalness. Well-rounded performer in both speech quality and controllability. Sub-7-second processing times for typical passages. |
| **Mac/Apple Silicon** | Dedicated MLX port available (`f5-tts-mlx`). Generates audio in ~4 seconds on M3 Max. Quantized versions (4-bit, 8-bit) available for memory-constrained setups. |
| **Long-Form Stability** | Moderate. Users report pacing issues and chunking seams on very long passages. Requires intelligent chunking strategy. Not inherently designed for 90-minute generation. |
| **Setup** | Simple: `pip install f5-tts-mlx`. CLI and Python API available. Reference audio must be mono, 24kHz WAV, 5-10 seconds. |
| **License** | MIT -- fully commercial use permitted |
| **Parameters** | 335M |
| **Limitations** | Higher VRAM needs (~8GB on CUDA). Long-form requires chunking. Some users report macOS output quality issues with non-MLX version. |

**Verdict for Podcast:** Strong candidate. The MLX port makes it practical on Mac. Voice cloning quality is excellent. Long-form will require a chunking pipeline but this is solvable.

---

### 2. Kokoro TTS

**Overview:** Extremely lightweight (82M parameters) TTS model. Fast and efficient, but uses preset voices rather than cloning.

| Attribute | Details |
|---|---|
| **Voice Cloning** | **NOT SUPPORTED.** Kokoro uses a library of ~54 preset voice tensors. You cannot clone your own voice. |
| **Quality** | Good quality for its size. 96x real-time on consumer GPUs, ~210x on high-end. |
| **Mac/Apple Silicon** | Works via MPS. Very fast due to small model size. |
| **Long-Form Stability** | Good stability due to non-autoregressive design. |
| **Setup** | Simple pip install. Multiple community wrappers available. |
| **License** | Apache 2.0 -- commercial use OK |
| **Parameters** | 82M |
| **Limitations** | No voice cloning is a dealbreaker for this project. Preset voices only. |

**Verdict for Podcast:** **Not suitable.** No voice cloning capability means you cannot use your own voice. Eliminated from consideration.

---

### 3. Coqui TTS / XTTS-v2

**Overview:** One of the most downloaded TTS models on Hugging Face. Pioneered accessible voice cloning. However, the company (Coqui AI) shut down in December 2025.

| Attribute | Details |
|---|---|
| **Voice Cloning** | 6-second audio sample for zero-shot cloning. Supports 17 languages. Well-tested cloning pipeline. |
| **Quality** | Good but showing its age compared to 2025-2026 models. Naturalness has been surpassed by Chatterbox, F5-TTS, and Fish Speech. |
| **Mac/Apple Silicon** | Works via PyTorch MPS backend. Not MLX-native. Performance is acceptable but not optimized. |
| **Long-Form Stability** | Moderate. Autoregressive architecture can cause drift on very long passages. |
| **Setup** | `pip install coqui-tts`. Well-documented. Large community. |
| **License** | **Coqui Public Model License -- NON-COMMERCIAL ONLY.** This is a significant limitation. |
| **Parameters** | ~500M |
| **Limitations** | Non-commercial license. Company shut down, so future development relies on community. Quality gap growing vs. newer models. |

**Verdict for Podcast:** Viable but not ideal. The non-commercial license is problematic if you ever monetize. Quality is being surpassed by newer options. Legacy choice.

---

### 4. Bark (Suno)

**Overview:** Transformer-based text-to-audio model. Highly expressive with support for laughter, sighing, music, and sound effects.

| Attribute | Details |
|---|---|
| **Voice Cloning** | Technically capable of voice cloning, but Suno intentionally limits it to preset synthetic voices to prevent misuse. Community forks (e.g., `bark-with-voice-clone`) exist but are unofficial. |
| **Quality** | Excellent expressiveness -- can generate laughter, sighing, crying, music. However, raw speech quality is below F5-TTS and Chatterbox. |
| **Mac/Apple Silicon** | Works via PyTorch MPS. Requires significant VRAM. |
| **Long-Form Stability** | Poor. Bark generates in short segments (~14 seconds). Long-form requires extensive chunking with noticeable seams. |
| **Setup** | `pip install suno-bark`. Straightforward. |
| **License** | MIT -- commercial use OK (recent change) |
| **Parameters** | ~1B |
| **Limitations** | Voice cloning is artificially restricted. Long-form stability is poor. Better suited for short expressive clips than 20-30 minute narration. |

**Verdict for Podcast:** **Not recommended for this use case.** The voice cloning restrictions and poor long-form stability make it impractical for podcast narration. Great for short sound effects or expressive snippets, not sustained narration.

---

### 5. Parler TTS (Hugging Face)

**Overview:** Lightweight TTS model that uses text descriptions to control voice characteristics (e.g., "A female speaker with a warm, low-pitched voice speaking slowly in a quiet room").

| Attribute | Details |
|---|---|
| **Voice Cloning** | **NOT SUPPORTED in the traditional sense.** Uses text descriptions to specify voice characteristics, not audio reference samples. You describe the voice you want, you don't clone from a sample. |
| **Quality** | Good quality for described voices. Natural sounding. Controllable via text prompts for gender, pitch, speaking rate, reverb. |
| **Mac/Apple Silicon** | Works via PyTorch. No dedicated MLX port found. |
| **Long-Form Stability** | Moderate. Autoregressive decoder can cause drift. |
| **Setup** | `pip install parler-tts`. Well-documented by Hugging Face team. |
| **License** | Permissive open-source (Apache 2.0 for code, model weights publicly available) |
| **Parameters** | Mini: ~880M, Large: 2.2B |
| **Limitations** | No voice cloning from audio samples. Voice control is via text description, which is creative but won't replicate YOUR specific voice. |

**Verdict for Podcast:** **Not suitable.** Cannot clone your specific voice. The text-description approach is innovative but does not meet the requirement of using your own cloned voice.

---

### 6. Fish Speech / OpenAudio S1

**Overview:** State-of-the-art open-source TTS from Fish Audio. Has evolved into the OpenAudio series. Currently ranked #1 among open-source models on TTS-Arena.

| Attribute | Details |
|---|---|
| **Voice Cloning** | Zero-shot cloning from 10-30 seconds of reference audio. Captures timbre, speaking style, and emotional tendencies. No fine-tuning required. |
| **Quality** | Excellent. CER ~0.4%, WER ~0.8% on Seed-TTS Eval. #1 on TTS-Arena among open-source models. Supports emotion tags and prosody markers in text. |
| **Mac/Apple Silicon** | Works via PyTorch MPS. The S1-mini (0.5B) variant is more practical for local use. Only 4GB VRAM needed. |
| **Long-Form Stability** | Good. Supports multilingual and cross-lingual scenarios. Emotion/tone markers help maintain consistency. |
| **Setup** | Available via GitHub and Hugging Face. WebUI available. Fish Audio also offers hosted API at $9.99/mo for 200 minutes. |
| **License** | Apache 2.0 for open-source version. Commercial use permitted. |
| **Parameters** | S1-mini: 0.5B, S1: larger |
| **Limitations** | Mac MPS support works but is not as optimized as dedicated MLX implementations. Primarily optimized for CUDA GPUs. |

**Verdict for Podcast:** Strong candidate. Excellent voice cloning quality. The emotion tag system is valuable for storytelling. The low VRAM requirement (4GB) makes local Mac use feasible. Consider the hosted API ($9.99/mo) as a cost-effective hybrid option.

---

### 7. MARS5-TTS (Camb.ai)

**Overview:** Voice cloning model from Dubai-based Camb AI, focused on prosody and realism. Released June 2024.

| Attribute | Details |
|---|---|
| **Voice Cloning** | 2-12 seconds of reference audio (6s optimal). "Deep clone" mode uses transcript of reference for higher quality. |
| **Quality** | Strong prosody -- handles rhythm, emotion, intonation well. Good for sports commentary, anime-style narration. |
| **Mac/Apple Silicon** | No dedicated Mac/MLX support found. Primarily CUDA-focused. May work via MPS with effort. |
| **Long-Form Stability** | Moderate. Two-stage AR-NAR pipeline. Not specifically designed for long-form. |
| **Setup** | Available on GitHub and Hugging Face. Requires some setup. |
| **License** | **GNU AGPL 3.0** -- copyleft license. Commercial use requires contacting Camb.ai for alternative licensing. |
| **Parameters** | Not widely documented |
| **Limitations** | English-only in open-source version. AGPL license is restrictive. No Mac optimization. Has not received major updates in 2025-2026 compared to competitors. |

**Verdict for Podcast:** Not the strongest option. The AGPL license, lack of Mac optimization, and English-only limitation (less relevant for your use) make it less attractive than Chatterbox or F5-TTS. The deep clone feature is interesting but other models have caught up.

---

### 8. Sesame CSM (Conversational Speech Model)

**Overview:** 1B parameter model from Sesame AI Labs, designed specifically for conversational speech with natural pauses and intonation.

| Attribute | Details |
|---|---|
| **Voice Cloning** | Supported via reference audio samples. Community implementations for voice cloning exist. Quality is "decent but not perfect" -- captures some characteristics but not the best cloner available. |
| **Quality** | Excellent for conversational, multi-speaker scenarios. Natural pauses, turn-taking, and intonation. Uses Llama backbone. |
| **Mac/Apple Silicon** | **MLX support available** via `csm-mlx` and `mlx-audio`. ~8.1GB VRAM on MLX. Gradio UI supports CUDA, MLX, and CPU. |
| **Long-Form Stability** | Default max audio length is 10 seconds per generation. Designed for conversational turns, not sustained monologue. Requires chunking for long-form. |
| **Setup** | Multiple community implementations with Gradio UI. OpenAI-compatible API available. |
| **License** | Apache 2.0 -- commercial use OK |
| **Parameters** | 1B |
| **Limitations** | Primarily designed for multi-speaker conversation, not single-narrator long-form. 10-second default generation limit. Voice cloning quality is behind dedicated cloning models. |

**Verdict for Podcast:** Interesting but not ideal for this use case. CSM excels at conversational back-and-forth but your use case is single-narrator storytelling. Voice cloning quality is not best-in-class. Consider if you ever add a multi-speaker format.

---

## Additional Notable Models (2025-2026)

### Chatterbox (Resemble AI) -- HIGHLY RECOMMENDED

| Attribute | Details |
|---|---|
| **Voice Cloning** | Zero-shot cloning from 5 seconds of audio. No training required. Consistently outperforms ElevenLabs (63.75% preference in blind tests). |
| **Quality** | State-of-the-art. MOS 4.11 naturalness. Emotion exaggeration control (first open-source model with this). Paralinguistic tags: [cough], [laugh], [chuckle]. |
| **Mac/Apple Silicon** | **Works via MPS on MacBook Pro M1-M4.** Turbo variant is very efficient at 350M parameters. |
| **Long-Form Stability** | Good. Community `chatterbox-Audiobook` project exists specifically for long-form generation with smart chunking. |
| **Setup** | `pip install chatterbox-tts`. Available on Hugging Face, RunPod, Modal, Replicate. |
| **License** | **MIT -- fully commercial use permitted** |
| **Parameters** | 350M (Turbo), larger for standard |
| **Limitations** | English-only. Audio includes imperceptible Resemble AI watermark (Perth Watermarker). |

**Verdict for Podcast:** **Top recommendation.** Best voice cloning quality among open-source models, MIT license, Mac compatible, audiobook tooling exists. The watermark is imperceptible and should not affect podcast quality.

---

### Qwen3-TTS (Alibaba Cloud)

| Attribute | Details |
|---|---|
| **Voice Cloning** | 3-second voice cloning. 0.95 similarity scores. Outperforms ElevenLabs on speaker similarity (0.789 vs 0.646). |
| **Quality** | State-of-the-art. Outperforms MiniMax, ElevenLabs, and SeedTTS in benchmarks. 97ms latency for real-time. |
| **Mac/Apple Silicon** | MLX implementation exists (`qwen3-tts-apple-silicon`), but as of January 2026, Mac users may experience slower performance or limited functionality. Primarily optimized for CUDA. |
| **Long-Form Stability** | The 1.7B-Base model is recommended for long-form with voice cloning for optimal consistency. |
| **Setup** | Available on GitHub and Hugging Face. Community MLX ports available but not as mature. |
| **License** | Apache 2.0 -- commercial use OK |
| **Parameters** | 0.6B and 1.7B variants |
| **Limitations** | Mac/Apple Silicon support is still maturing. CUDA is the primary target. The 1.7B model may be too large for comfortable local Mac inference. |

**Verdict for Podcast:** Excellent quality but Mac support is the weak point. If you have access to a CUDA GPU (even a cloud instance), this would be a top contender. On Mac alone, other options are more practical right now.

---

### VibeVoice (Microsoft)

| Attribute | Details |
|---|---|
| **Voice Cloning** | Supported. Multi-speaker support with up to 4 distinct speakers. |
| **Quality** | Excellent. Purpose-built for podcasts, audiobooks, and e-learning. Natural turn-taking and prosody over long sequences. |
| **Mac/Apple Silicon** | No specific Mac/MLX support documented. CUDA-focused. |
| **Long-Form Stability** | **Best-in-class: up to 90 minutes of continuous speech.** 64K token context length. |
| **Setup** | Was open-sourced on GitHub but Microsoft subsequently removed the code due to misuse concerns. |
| **License** | **Research only. Microsoft does not recommend commercial use.** Code was pulled from repository. |
| **Parameters** | 1.5B (standard), 0.5B (realtime) |
| **Limitations** | Code removed from GitHub. Research-only license. Not commercially viable. Requires finding archived versions. |

**Verdict for Podcast:** Despite excellent long-form capabilities, **not recommended** due to code removal and research-only licensing. Not a viable option for production use.

---

### IndexTTS-2 (Bilibili)

| Attribute | Details |
|---|---|
| **Voice Cloning** | Zero-shot voice cloning with lowest WER (0.2418) among tested models. Independent control over timbre and emotion. |
| **Quality** | Considered "the most realistic and expressive TTS model" by community. Outperforms SOTA in WER, speaker similarity, and emotional fidelity. |
| **Mac/Apple Silicon** | Not well-documented for Mac. Primarily CUDA-focused. |
| **Long-Form Stability** | Good. Designed for audiobook and video dubbing production. Duration control features. |
| **Setup** | Open-sourced September 2025. Available on GitHub. |
| **License** | Apache 2.0 |
| **Parameters** | Not widely documented |
| **Limitations** | Mac support unclear. Primarily developed for Chinese market, though English is supported. |

---

### Pocket TTS (Kyutai)

| Attribute | Details |
|---|---|
| **Voice Cloning** | 5 seconds of reference audio. Few-shot learning approach. |
| **Quality** | Good quality for its tiny size. Real-time on CPU. |
| **Mac/Apple Silicon** | **Excellent.** 6x faster than real-time on MacBook Air M4 using just 2 CPU cores. MLX backend available (`pocket-tts-mlx`). |
| **Long-Form Stability** | Not specifically documented for long-form. |
| **Setup** | Very simple. Runs on CPU without GPU. |
| **License** | Open source (specific license TBD) |
| **Parameters** | ~100M |
| **Limitations** | Very new (January 2026). Less community testing. Quality may not match larger models for sustained narration. |

**Verdict for Podcast:** Interesting lightweight option worth testing. The CPU-only performance on Mac is remarkable, but quality may fall short of Chatterbox or F5-TTS for long-form narration.

---

### Spark TTS (SparkAudio)

| Attribute | Details |
|---|---|
| **Voice Cloning** | Zero-shot voice cloning for cross-lingual and code-switching scenarios. |
| **Quality** | Good. Built entirely on Qwen2.5 LLM backbone. Direct audio reconstruction from LLM-predicted codes. |
| **Mac/Apple Silicon** | No specific Mac/MLX documentation found. |
| **Long-Form Stability** | Not specifically documented. |
| **Setup** | Available on GitHub and Hugging Face. Nvidia Triton serving supported. |
| **License** | Open source |
| **Parameters** | 0.5B |
| **Limitations** | Chinese and English only. Less community adoption than top-tier models. |

---

## Comparison Matrix

| Model | Voice Cloning | Quality (1-5) | Mac/Apple Silicon | Long-Form | License | Best For |
|---|---|---|---|---|---|---|
| **Chatterbox** | 5s sample, excellent | 5 | MPS, works well | Good (audiobook tools) | MIT | **Overall best for this project** |
| **F5-TTS** | 10s sample, excellent | 4.5 | MLX native, fast | Moderate (needs chunking) | MIT | Single-speaker narration |
| **Fish Speech S1** | 10-30s, excellent | 5 | MPS, 4GB VRAM | Good | Apache 2.0 | Expressive narration |
| **Qwen3-TTS** | 3s sample, SOTA | 5 | MLX (maturing) | Good (1.7B model) | Apache 2.0 | Best quality, needs CUDA |
| **XTTS-v2** | 6s sample, good | 3.5 | MPS, workable | Moderate | Non-commercial | Legacy option |
| **Sesame CSM** | Supported, decent | 4 | MLX, 8.1GB | 10s chunks default | Apache 2.0 | Multi-speaker conversation |
| **Bark** | Restricted | 3.5 | MPS, high VRAM | Poor (14s chunks) | MIT | Short expressive clips |
| **Parler TTS** | None (text desc.) | 3.5 | MPS | Moderate | Apache 2.0 | Described voice styles |
| **MARS5** | 2-12s, good | 4 | No Mac opt. | Moderate | AGPL 3.0 | Prosodic speech |
| **Kokoro** | None | 4 | MPS, fast | Good | Apache 2.0 | Preset voices only |
| **IndexTTS-2** | Zero-shot, SOTA | 5 | Unclear | Good | Apache 2.0 | Professional dubbing |
| **VibeVoice** | Supported | 5 | No Mac opt. | Best (90 min) | Research only | Not viable (pulled) |
| **Pocket TTS** | 5s, good | 3.5 | CPU, 6x RT on M4 | Unknown | Open source | Lightweight/CPU |

---

## Voice Cloning Best Practices

### Reference Audio Requirements

| Model | Minimum Audio | Optimal Audio | Format |
|---|---|---|---|
| Qwen3-TTS | 3 seconds | 5-10 seconds | WAV |
| Chatterbox | 5 seconds | 10 seconds | WAV |
| F5-TTS | 5 seconds | 10 seconds | Mono, 24kHz WAV |
| Fish Speech | 10 seconds | 30 seconds | WAV |
| XTTS-v2 | 6 seconds | 15-30 seconds | WAV |
| MARS5 | 2 seconds | 6 seconds | WAV |

### Recording Tips for Reference Audio

1. **Quality over quantity:** 10 seconds of clean audio beats 60 seconds of noisy audio
2. **Environment:** Record in a quiet room with minimal reverb. Use a decent microphone (your podcast mic is ideal)
3. **Content:** Speak naturally in the style you want for the podcast. Include varied intonation -- don't read monotonously
4. **Format:** Convert to mono WAV at the model's preferred sample rate (usually 22050Hz or 24000Hz):
   ```bash
   ffmpeg -i input.wav -ac 1 -ar 24000 -sample_fmt s16 -t 10 reference.wav
   ```
5. **Remove noise:** Use tools like Audacity's noise reduction or `noisereduce` Python library
6. **Multiple references:** Some models benefit from multiple reference clips. Try 3-5 different 10-second clips covering different emotional tones
7. **Transcript matching:** Models like MARS5 support "deep clone" mode where you provide the transcript of the reference audio -- this significantly improves quality

### Since You Have an ElevenLabs Clone

Your existing ElevenLabs voice samples are excellent reference material for local models. You can:
- Use the same clean audio you uploaded to ElevenLabs as reference for local models
- Generate a few minutes of high-quality ElevenLabs audio and use THAT as reference (though check ToS)
- Record fresh 30-60 seconds of clean narration-style speech specifically for local cloning

---

## Long-Form Generation Strategies

For generating 4,000-6,000 word episodes (roughly 20-30 minutes of audio), you need a chunking strategy since no model natively generates that much audio in one pass.

### Recommended Chunking Approach

1. **Split by paragraphs** -- preserve natural pause points
2. **Fall back to sentences** if paragraphs exceed max length
3. **Target chunk size:** 80-120 words per chunk (some models handle up to 500 characters well)
4. **Overlap strategy:** Include the last sentence of the previous chunk as context for the next
5. **Consistent reference:** Use the same reference audio for every chunk to maintain voice consistency

### Available Tools

- **chatterbox-Audiobook** (`github.com/psdwizzard/chatterbox-Audiobook`): Purpose-built for long-form generation with Chatterbox. Smart chunking, speaker grouping (up to 500 chars), automatic stitching.
- **tts-audiobook-tool** (`github.com/zeropointnine/tts-audiobook-tool`): Multi-model support (including Chatterbox, IndexTTS2, Fish S1-mini). Focus on high-quality output. Includes player/reader web app.
- **Qwen3-Audiobook-Converter** (`github.com/WhiskeyCoder/Qwen3-Audiobook-Converter`): Converts PDFs, EPUBs, DOCX to audiobooks using Qwen3-TTS with voice cloning.

### Post-Processing Pipeline

After generating chunked audio:
1. **Normalize volume** across all chunks (use `ffmpeg-normalize` or `pyloudnorm`)
2. **Add crossfades** between chunks (50-100ms) to smooth transitions
3. **Remove artifacts** -- automated silence trimming, de-clicking
4. **Master** -- apply light compression, EQ for podcast standards (LUFS -16 for podcasts)

```bash
# Example normalization
ffmpeg-normalize output_*.wav -o normalized/ -t -16 -tp -1.5

# Concatenate with crossfades
ffmpeg -i "concat:chunk1.wav|chunk2.wav|..." -c:a pcm_s16le final_episode.wav
```

---

## Hybrid Approaches

### Option 1: Local Generation + Cloud Post-Processing
- Generate raw audio locally with Chatterbox or F5-TTS (free)
- Use Adobe Podcast AI or Descript for noise reduction and enhancement (paid but cheap)
- Apply podcast mastering locally with Auphonic (free tier: 2 hours/month)

### Option 2: Local for Drafts, ElevenLabs for Final
- Generate draft episodes locally for review and iteration (free, unlimited)
- Only send final approved scripts to ElevenLabs for production quality (saves API costs significantly)
- This reduces your ElevenLabs usage from ~40 episodes to perhaps the 10-15 that truly need cloud quality

### Option 3: Fish Audio Hosted API
- Fish Audio offers hosted API at $9.99/month for 200 minutes
- At ~25 minutes per episode, you would need ~1,000 minutes total (40 episodes)
- Total cost: roughly $50-60 (5-6 months at $9.99/mo) vs. potentially hundreds on ElevenLabs
- Quality is competitive with ElevenLabs

### Option 4: Rent a Cloud GPU for Local Models
- Rent an A100/H100 on RunPod, Lambda, or Vast.ai ($1-3/hour)
- Run Qwen3-TTS 1.7B or IndexTTS-2 for maximum quality
- Generate all 40 episodes in a few sessions
- Total cost: roughly $20-50 for all episodes

---

## Cost Analysis

### ElevenLabs Estimated Cost (for comparison)
- ~40 episodes x ~5,000 words x ~6,500 characters per episode = ~260,000 characters total
- ElevenLabs Starter plan: $5/mo for 30,000 characters
- ElevenLabs Scale plan: $99/mo for 2,000,000 characters
- **Estimated cost: $99-$200** depending on plan and overages

### Local/Open-Source Cost
- **Hardware you already have:** Mac with Apple Silicon -- $0 incremental
- **Electricity:** Negligible
- **Time investment:** 10-20 hours setting up pipeline, testing, refining
- **Total: $0** (pure local generation)

### Hybrid Cost
- Local generation + cloud post-processing: $10-30
- Fish Audio API for everything: $50-60
- Cloud GPU rental for heavy models: $20-50

---

## Recommendations

### Primary Recommendation: Chatterbox (Resemble AI)

**Why:**
- Best voice cloning quality among open-source models (beats ElevenLabs in blind tests)
- MIT license -- no commercial restrictions
- Works on Mac via MPS
- Emotion exaggeration control is excellent for storytelling
- Dedicated audiobook generation tooling exists
- 350M Turbo model is efficient enough for local Mac use
- Active development and community

**Getting Started:**
```bash
pip install chatterbox-tts
# or use the audiobook tool:
git clone https://github.com/psdwizzard/chatterbox-Audiobook
```

### Secondary Recommendation: F5-TTS (via MLX)

**Why:**
- Native MLX support -- best Apple Silicon optimization
- Excellent single-speaker voice cloning
- MIT license
- ~4 second generation time on M3 Max
- Quantized models available for lower memory

**Getting Started:**
```bash
pip install f5-tts-mlx
python -m f5_tts_mlx.generate --text "Test narration" --ref-audio reference.wav --ref-text "Transcript of reference audio"
```

### Tertiary Recommendation: Fish Speech (if you want hosted API as backup)

**Why:**
- #1 on TTS-Arena among open-source
- Excellent emotion/prosody control
- Affordable hosted API ($9.99/mo) as safety net
- Apache 2.0 license

### Testing Plan

1. Record 30 seconds of clean narration-style speech as reference audio
2. Install Chatterbox and F5-TTS-MLX on your Mac
3. Generate a 2-minute test passage with each
4. Compare quality against your ElevenLabs output
5. If satisfied, build the chunking/stitching pipeline
6. Generate a full test episode before committing to all 40

### Models to Skip

- **Kokoro** -- no voice cloning
- **Parler TTS** -- no voice cloning (text description only)
- **Bark** -- voice cloning restricted, poor long-form
- **VibeVoice** -- code pulled, research-only license
- **MARS5** -- AGPL license, no Mac optimization, aging
- **XTTS-v2** -- non-commercial license, quality surpassed

---

## Sources

- [F5-TTS GitHub](https://github.com/SWivid/F5-TTS)
- [F5-TTS MLX Implementation](https://github.com/lucasnewman/f5-tts-mlx)
- [Kokoro-82M on Hugging Face](https://huggingface.co/hexgrad/Kokoro-82M)
- [Coqui XTTS-v2 on Hugging Face](https://huggingface.co/coqui/XTTS-v2)
- [Fish Speech GitHub](https://github.com/fishaudio/fish-speech)
- [Bark GitHub](https://github.com/suno-ai/bark)
- [Parler TTS GitHub](https://github.com/huggingface/parler-tts)
- [MARS5-TTS GitHub](https://github.com/Camb-ai/MARS5-TTS)
- [Sesame CSM GitHub](https://github.com/SesameAILabs/csm)
- [Sesame CSM MLX](https://github.com/senstella/csm-mlx)
- [Chatterbox GitHub](https://github.com/resemble-ai/chatterbox)
- [Chatterbox Audiobook Tool](https://github.com/psdwizzard/chatterbox-Audiobook)
- [TTS Audiobook Tool (Multi-Model)](https://github.com/zeropointnine/tts-audiobook-tool)
- [Qwen3-TTS GitHub](https://github.com/QwenLM/Qwen3-TTS)
- [Qwen3-TTS Apple Silicon](https://github.com/kapi2800/qwen3-tts-apple-silicon)
- [VibeVoice GitHub](https://github.com/microsoft/VibeVoice)
- [MLX Audio Library](https://github.com/Blaizzy/mlx-audio)
- [Pocket TTS by Kyutai](https://kyutai.org/pocket-tts-technical-report)
- [IndexTTS Project Page](https://index-tts.github.io/)
- [Best Open-Source TTS Models 2026 (BentoML)](https://www.bentoml.com/blog/exploring-the-world-of-open-source-text-to-speech-models)
- [Best ElevenLabs Alternatives 2026](https://ocdevel.com/blog/20250720-tts)
- [Best Open Source Models for Voice Cloning 2026](https://www.siliconflow.com/articles/en/best-open-source-models-for-voice-cloning)
- [Qwen3-TTS Complete 2026 Guide](https://dev.to/czmilo/qwen3-tts-the-complete-2026-guide-to-open-source-voice-cloning-and-ai-speech-generation-1in6)
