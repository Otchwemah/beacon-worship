// Minimal browser-API stubs for unit tests running under happy-dom.
// Only defined when missing — node-environment tests are unaffected.

const g = globalThis as any

// @soundtouchjs/audio-worklet extends AudioWorkletNode at module-eval time
if (typeof g.AudioWorkletNode === "undefined") {
    g.AudioWorkletNode = class AudioWorkletNode {
        port = { postMessage() {}, addEventListener() {}, removeEventListener() {} }
        connect() {}
        disconnect() {}
        constructor(_context: any, _name: string, _options?: any) {}
    }
}

if (typeof g.AudioContext === "undefined") {
    g.AudioContext = class AudioContext {
        currentTime = 0
        state = "running"
        sampleRate = 44100
        destination = {}
        createGain() {
            return { gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {}, disconnect() {} }
        }
        createBiquadFilter() {
            return { type: "", frequency: { value: 0, setValueAtTime() {} }, Q: { value: 0 }, gain: { value: 0 }, connect() {}, disconnect() {} }
        }
        createAnalyser() {
            return { fftSize: 0, getByteFrequencyData() {}, connect() {}, disconnect() {} }
        }
        createBufferSource() {
            return { buffer: null, loop: false, playbackRate: { value: 1 }, connect() {}, disconnect() {}, start() {}, stop() {} }
        }
        createBuffer(_channels: number, _length: number, _sampleRate: number) {
            return { getChannelData: () => new Float32Array(0), duration: 0 }
        }
        close() {
            return Promise.resolve()
        }
        suspend() {
            return Promise.resolve()
        }
        resume() {
            return Promise.resolve()
        }
    }
}
