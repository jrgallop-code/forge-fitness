// Keep an optional task or a read-only request from leaving the login UI waiting
// indefinitely. The caller controls the deadline and any cancellation.
export async function withDeadline(task, timeoutMs, timeoutMessage, onTimeout = () => {}) {
    let timer;
    try {
        return await Promise.race([
            Promise.resolve().then(task),
            new Promise((_, reject) => {
                timer = setTimeout(() => {
                    reject(new Error(timeoutMessage));
                    onTimeout();
                }, timeoutMs);
            })
        ]);
    } finally {
        clearTimeout(timer);
    }
}

export async function requestSignInJson(url, options, {
    timeoutMs = 30000,
    timeoutMessage = "The Level Up server is taking longer than expected. Please try again.",
    fetchImpl = globalThis.fetch
} = {}) {
    const controller = new AbortController();
    return withDeadline(async () => {
        const response = await fetchImpl(url, { ...options, signal: controller.signal });
        let payload = {};
        try {
            payload = await response.json();
        } catch (error) {
            if (controller.signal.aborted) throw error;
        }
        return { response, payload };
    }, timeoutMs, timeoutMessage, () => controller.abort());
}
