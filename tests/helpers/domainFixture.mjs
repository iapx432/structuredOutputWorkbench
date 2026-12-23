import assert from "node:assert/strict";
import { activationErrors } from "../../js/domain/domainRepository.js";

const identity = i => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
export function sampleDomain(i, name, status = "draft") {
    return {
        domainId: identity(i),
        domainName: name, capability: "", purpose: "", scope: "", boundaries: "", context: "",
        status, createdAt: "2026-12-18T00:00:00Z", updatedAt: "2026-12-18T00:00:00Z"
    };
}

// Stateful fake Neo4j boundary for exercising the production repository.
// Does not interpret Cypher or replace live Neo4j query tests.
export function domainFixture(initial = []) {
    let revision = 0;
    const state = {
        records: initial.map(record => ({ ...record })),
        calls: [],
        fail: null, delay: null
    };
    const copy = domain => ({ ...domain });
    const response = (...domains) => ({ records: domains.map(domain => ({ domain: copy(domain) })) });
    const duplicate = () => Object.assign(new Error("Duplicate name"), { code: "Neo.ClientError.Schema.ConstraintValidationFailed" });
    async function execute(query, parameters = {}) {
        assert.doesNotMatch(query, /CREATE CONSTRAINT|DROP CONSTRAINT|CREATE INDEX|DROP INDEX|A3GraphMetadata/i);
        state.calls.push({ query, parameters });
        if (state.delay) await state.delay;
        if (state.fail) throw state.fail;
        const { domainId, properties, from, to } = parameters;
        if (query.startsWith("CREATE (d:Domain)")) {
            if (state.records.some(d => d.domainName === properties.domainName)) throw duplicate();
            const domain = { ...sampleDomain(99, properties.domainName), ...properties, domainId };
            state.records.push(domain);
            return response(domain);
        }
        if (query.startsWith("MATCH (d:Domain)")) return response(...state.records);
        assert.ok(query.startsWith("MATCH (d:Domain {domainId:"));
        const domain = state.records.find(d => d.domainId === domainId);
        if (!domain) return response();
        if (query.includes("NOT EXISTS { MATCH (d)--() }")) {
            if (domain.status !== "inactive" || state.hasRelationships) return response();
            if (query.includes("DELETE d RETURN domain")) {
                if (domain.domainName !== parameters.expectedName) return response();
                state.records = state.records.filter(d => d.domainId !== domainId);
            }
        } else if (query.includes("SET d += $properties")) {
            if (state.records.some(d => d.domainId !== domainId && d.domainName === properties.domainName)) throw duplicate();
            if (domain.status === "inactive" || (domain.status === "active" && activationErrors({ ...domain, ...properties }).length)) return response();
            Object.assign(domain, properties, { updatedAt: `updated-${++revision}` });
        } else if (query.includes("SET d.status = $to")) {
            if (domain.status !== from || (to === "active" && activationErrors(domain).length)) return response();
            Object.assign(domain, { status: to, updatedAt: `updated-${++revision}` });
        }
        return response(domain);
    }
    return { state, execute };
}
