# Helios — Voice, Speech & Browser Compatibility Guide

## 1. Speech Recognition (STT) Compatibility

Helios uses standard Web Speech API interfaces with zero external binary dependencies:
- **Primary Interface**: `window.SpeechRecognition` (Standard) and `window.webkitSpeechRecognition` (Chromium / Safari).
- **Supported Languages**:
  - `hi-IN` (Hindi — India)
  - `en-IN` (English — India)
- **Browser Compatibility**:
  - **Google Chrome / Chromium**: Full native support (Android, Windows, macOS, Linux, ChromeOS).
  - **Microsoft Edge**: Full native support.
  - **Safari (iOS & macOS)**: Supported via `webkitSpeechRecognition`.
  - **Firefox**: Speech recognition flag required in default desktop build; when unavailable, Helios displays the text input fallback with clear alert message.

---

## 2. Speech Synthesis (TTS) Compatibility

- **Primary Interface**: `window.speechSynthesis` and `SpeechSynthesisUtterance`.
- **Voice Resolution Hierarchy**:
  1. Exact language match: `hi-IN` (e.g. Google हिन्दी, Microsoft Hemant / Kalpana).
  2. Fallback prefix: `hi` or `en-IN`.
  3. Default device synthesis voice.
- **Autoplay Handling**:
  - Modern mobile browsers restrict audio playback until first user gesture.
  - Helios handles this with an accessible "🎤 शुरू करें / Tap to Begin" button on the Welcome screen.
  - `unlockAudio()` initializes a silent micro-utterance on first user interaction, ensuring subsequent speech playback executes smoothly.
- **Audio Control**:
  - Prominent 🔊 / 🔇 toggle in the header allows citizens to mute spoken audio at any moment.
  - Tapping the Voice Orb while the assistant is speaking immediately stops audio playback and allows user interruption.

---

## 3. Graceful Fallbacks & Keyboard Navigation

1. **Microphone Denied**: Displays user-friendly banner in Hindi and English explaining how to enable microphone permissions in browser settings.
2. **Unsupported Browser**: When running in environments without SpeechRecognition (e.g. headless browsers or older WebViews), the voice orb transitions to an accessible click-to-type trigger and reveals the persistent text input bar.
3. **Speech Typos**: The live `TranscriptCard` includes an inline edit button ("सुधारें / Edit") allowing citizens to correct any misrecognized words before submitting.
4. **Code-Switching**: The hybrid language detector dynamically identifies both Devanagari script and Latin/Roman transliterated Hindi (Hinglish) keywords (e.g. `kisan`, `yojna`, `chahiye`, `aavedan`).
