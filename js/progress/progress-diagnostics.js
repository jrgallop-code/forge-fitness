// Production compatibility shim: diagnostics are intentionally not shipped.
// Original recorder: archive/progress-diagnostics-20261203, same file path.
// Keep these exports so existing instrumentation call sites remain compatible.
export function perfStart() { return null; }
export function perfEnd(_name, _start) {}
export function measureProgress(_name, fn) { return fn(); }
