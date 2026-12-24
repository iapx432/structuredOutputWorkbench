// Run with Node 24. Only the existing navigation API is exercised.
// No application startup, connection, script execution or graph access.
import assert from "node:assert/strict";
import { addressContinuations, resolveAddress } from "../../../js/ui/workbenchAddress.js";

const collections = [{ key: "assets", pathPart: "asset", icon: "asset" }];
const original = {
    domainId: "10000000-0000-4000-8000-000000000001",
    domainName: "journeyAssist",
    status: "active",
    purpose: "Plan a journey"
};
const inactive = { ...original, status: "inactive" };
const replacement = { ...original, domainId: "20000000-0000-4000-8000-000000000002" };

function visit(domain, prefix, name) {
    const choices = addressContinuations(prefix, [domain], collections);
    const choice = choices.find(item => item.name === name);
    assert.ok(choice, `Missing continuation ${name} at ${prefix}`);
    const result = resolveAddress(choice.value, [domain], collections);
    assert.ok(result.field);
    assert.equal(result.domain.domainId, domain.domainId);
    console.log(domain.status, choice.value, result.field, result.domain.domainId);
    return { address: choice.value, field: result.field, id: result.domain.domainId };
}

const root = "[{ domain.journeyAssist. }]";
const purpose = visit(original, root, "purpose");
visit(original, root, "domainName");
visit(original, "[{ domain.journeyAssist.asset.schema. }]", "description");
const locked = visit(inactive, root, "purpose");
assert.equal(locked.field, purpose.field);
const reused = visit(replacement, root, "purpose");
assert.equal(reused.address, purpose.address);
assert.equal(reused.field, purpose.field);
assert.notEqual(reused.id, purpose.id);
assert.throws(() => resolveAddress(purpose.address, [], collections), /Cannot identify/);
assert.throws(() => resolveAddress(purpose.address, [original, replacement], collections), /Cannot identify/);
