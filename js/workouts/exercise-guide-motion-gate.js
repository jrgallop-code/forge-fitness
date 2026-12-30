// Do not present a poster or decoded-but-paused first frame as the demonstration.
export function createGuideMotionGate(video, reveal) {
    let initialTime = Number(video.currentTime) || 0;
    let playing = false, revealed = false, disposed = false, callbackId = null;
    const cancelFrame = () => {
        if (callbackId !== null) video.cancelVideoFrameCallback?.(callbackId);
        callbackId = null;
    };
    function check(time) {
        if (disposed || revealed || !playing || video.paused || video.seeking || video.readyState < 2) return false;
        if (!Number.isFinite(time) || Math.abs(time - initialTime) < .001) return false;
        revealed = true;
        cancelFrame();
        reveal();
        return true;
    }
    function watchFrame() {
        if (disposed || revealed || callbackId !== null || typeof video.requestVideoFrameCallback !== "function") return;
        callbackId = video.requestVideoFrameCallback((_now, metadata) => {
            callbackId = null;
            if (!check(metadata?.mediaTime)) watchFrame();
        });
    }
    return {
        onPlaying() { if (disposed) return; playing = true; watchFrame(); },
        onTimeUpdate() { check(video.currentTime); },
        reset() { cancelFrame(); initialTime = 0; playing = false; revealed = false; },
        dispose() { disposed = true; cancelFrame(); }
    };
}
