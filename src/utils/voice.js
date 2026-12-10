// Voice playback utility: uses Sarvam AI Bulbul TTS via backend when configured,
// and falls back automatically to free browser SpeechSynthesis (hi-IN / en-IN).

import { BASE_URL } from './api';

let currentAudio = null;

export function stopSpeaking() {
    if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
    }
}

function speakWithBrowser(text, lang = 'hi', onEnd) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        if (onEnd) onEnd();
        return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.92;
    utterance.onend = () => { if (onEnd) onEnd(); };
    utterance.onerror = () => { if (onEnd) onEnd(); };
    window.speechSynthesis.speak(utterance);
}

export async function speakAdvisory(text, lang = 'hi', onEnd) {
    stopSpeaking();
    if (!text || !text.trim()) {
        if (onEnd) onEnd();
        return;
    }

    try {
        const res = await fetch(`${BASE_URL}/api/voice/tts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                text,
                language_code: lang === 'hi' ? 'hi-IN' : 'en-IN',
            }),
        });

        if (res.ok) {
            const data = await res.json();
            if (!data.fallback && data.audio_base64) {
                const audio = new Audio(`data:${data.mime_type || 'audio/wav'};base64,${data.audio_base64}`);
                currentAudio = audio;
                audio.onended = () => {
                    currentAudio = null;
                    if (onEnd) onEnd();
                };
                audio.onerror = () => {
                    currentAudio = null;
                    speakWithBrowser(text, lang, onEnd);
                };
                await audio.play();
                return;
            }
        }
    } catch {
        // Silent fallback to browser voice
    }

    speakWithBrowser(text, lang, onEnd);
}
