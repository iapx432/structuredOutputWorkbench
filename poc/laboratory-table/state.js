import { collect, perspectives } from "./signals.js";
import { dimensions } from "./trace/dimensions.js";
import { measures } from "./trace/measures.js";
import { features } from "./cycles/fold.js";
export const groups = collect();
export const groupAt = day => groups.find(group => group.batch.day === day);
export const find = (items, id) => items.find(item => item.id === id);
export const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const bounds = (x, min, max) => Number.isInteger(x) && x >= min && x <= max;
export const labels = {
    trace: ["Dimension of Understanding", "Trace"],
    cycles: ["Ways of Seeing", "Cycles"],
    signals: ["Signals of Interest", "Signals"],
    record: ["Arrival inspector", "Arrival"]
};
export const modes = t => ["trace", "cycles"].includes(t) ? ["Linked", "Batch", "Held"] : ["Linked", "Held"];
export const defaults = {
    revision: 5,
    dimension: "eligibility",
    attribute: "retries",
    period: 9,
    by: "slot",
    feature: "retry"
};
const currentSignal = w => groupAt(w.day)?.items.find(s => s.id === w.signal);
// Batch and Linked track the same arrival. Only a signal routes the question.
// A held instrument can still be explored locally without publishing its selection.

export function follow(w, focus, route = false) {
    if (w.mode === "Held") return;
    Object.assign(w, focus);
    const signal = currentSignal(w);
    if (route && signal && w.mode === "Linked") {
        const p = perspectives(groupAt(w.day), signal);
        if (w.type === "trace") {
            const {
                revision,
                dimension,
                attribute
            } = p.trace;
            Object.assign(w, {
                revision,
                dimension,
                attribute
            });
        } else if (w.type === "cycles") {
            const {
                feature,
                by,
                period
            } = p.cycles;
            Object.assign(w, {
                feature,
                by,
                period
            });
        }
    }
}
export const settings = w => Object.fromEntries([...Object.keys(defaults), "mode", "type", "day", "slot", "signal"].map(k => [k, w[k]]));

function validFocus(v) {
    return v && bounds(v.day, 0, 83) && bounds(v.slot, 1, 8)
        && (v.signal === "" || currentSignal(v)?.slot === v.slot);
}

function validBounds(w) {
    return w && [w.x, w.y, w.width, w.height].every(Number.isFinite)
        && w.width > 0 && w.height > 0;
}

function validWindow(w) {
    return validFocus(w) && typeof w.type === "string" && Object.hasOwn(labels, w.type)
        && modes(w.type).includes(w.mode)
        && bounds(w.revision, 1, 5) && find(dimensions, w.dimension) && find(measures, w.attribute)
        && bounds(w.period, 1, 14) && ["slot", "case"].includes(w.by) && find(features, w.feature)
        && validBounds(w) && Number.isFinite(w.z);
}

// Validate the whole file before disturbing the present arrangement.
export function validate(snapshot) {
    const { windows, size, focus } = snapshot ?? {};
    if (snapshot?.version !== 1 || snapshot.fixture !== "synthetic-84-2026"
        || (snapshot.narrator !== undefined && !validBounds(snapshot.narrator))
        || !validFocus(focus) || !Array.isArray(windows) || !windows.every(validWindow)
        || !Array.isArray(size) || size.length !== 2 || !size.every(n => Number.isFinite(n) && n > 0)) {
        throw new Error("Invalid laboratory table layout");
    }
    return snapshot;
}
