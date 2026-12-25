import assert from "node:assert/strict";
import { resolveAddress } from "../../js/ui/workbenchAddress.js";

// The resolver is A3 code. Scopes, versions, pause identities and decisions
// below are synthetic. No commands are dispatched.
const purpose = "[{ domain.journeyAssist.purpose }]";
const a = { domainName: "journeyAssist", domainId: "A", status: "active",
    purpose: "Plan a journey", version: 17 };
const b = { ...a, domainId: "B" };
const reviewed = resolveAddress(purpose, [a], []);

// A reference to a mutable row cannot preserve what was reviewed.
const row = { ...a };
const live = resolveAddress(purpose, [row], []);
const captured = live.domain.version;
row.version = 19;
assert.equal(live.domain.version, 19);
assert.equal(captured, 17);
console.log("retained row now", live.domain.version, "captured version", captured);

// Minimal scalar inputs for this comparison only. A real plan also carries
// the requested operation, proposed value and explanation of its effects.
function bind(scope, domain, property) {
    return Object.freeze({ scope, id: domain.domainId, property, version: domain.version });
}
const expected = bind("lab", reviewed.domain, "purpose");

function compare(left, right) {
    const keys = Object.keys(left);
    if (keys.some(k => left[k] == null || right[k] == null)) return "unknown";
    return keys.find(k => left[k] !== right[k]) ?? "match";
}

let checks = 0;
function check(label, actual, wanted) {
    assert.equal(actual, wanted, label);
    console.log(label, "=>", actual);
    checks++;
}

function inspect(address, domains, scope) {
    // Controlled fixture accepts exactly these two fields.
    const property = address === purpose ? "purpose" : "capability";
    assert.equal(address, "[{ domain.journeyAssist." + property + " }]");
    if (domains === null) return "unavailable";
    const matches = domains.filter(d => d.domainName === "journeyAssist");
    if (matches.length !== 1) {
        assert.throws(() => resolveAddress(address, domains, []), /Cannot identify/);
        return matches.length ? "ambiguous" : "missing";
    }
    const result = resolveAddress(address, domains, []);
    const difference = compare(expected, bind(scope, result.domain, property));
    if (difference !== "match") return difference;
    return result.domain.status === "active" ? "match" : "ineligible";
}

assert.equal(resolveAddress(purpose, [b], []).domain.domainId, "B");
check("same subject", inspect(purpose, [a], "lab"), "match");
check("unrelated Domain", inspect(purpose, [a, { ...b, domainName: "other" }], "lab"), "match");
check("same name and value", inspect(purpose, [b], "lab"), "id");
check("same IDs elsewhere", inspect(purpose, [a], "copy"), "scope");
check("different property", inspect("[{ domain.journeyAssist.capability }]", [a], "lab"), "property");
check("restored wording", inspect(purpose, [row], "lab"), "version");
check("no version", inspect(purpose, [{ ...a, version: undefined }], "lab"), "unknown");
check("inactive", inspect(purpose, [{ ...a, status: "inactive" }], "lab"), "ineligible");
check("missing", inspect(purpose, [], "lab"), "missing");
check("ambiguous", inspect(purpose, [a, b], "lab"), "ambiguous");
check("unavailable", inspect(purpose, null, "lab"), "unavailable");

// Select only the dependencies of "resume this reviewed pause".
// A host lifetime scopes the local batch and pause numbers in this fixture.
const state = { host: "H1", batch: 4, pause: 2, view: "left", grant: 7 };
const pauseKey = ({ host, batch, pause }) => ({ host, batch, pause });
function assess(current) {
    const result = compare(pauseKey(state), pauseKey(current));
    if (result !== "match") return result;
    return current.grant === state.grant ? "match" : "authority changed";
}
check("reattached", assess({ ...state, view: "right" }), "match");
check("later pause", assess({ ...state, pause: 3 }), "pause");
check("next batch", assess({ ...state, batch: 5 }), "batch");
check("host restarted", assess({ ...state, host: "H2" }), "host");
check("host unknown", assess({ ...state, host: undefined }), "unknown");
check("new grant", assess({ ...state, grant: 9 }), "authority changed");
console.log(checks, "cases passed");