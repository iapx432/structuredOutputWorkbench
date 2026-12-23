// Operational data access only. The opening screen verifies the graph schema before use.

const fields = ['domainName', 'capability', 'purpose', 'scope', 'boundaries', 'context'];
const required = fields.slice(0, 5);
const projection = 'RETURN properties(d) AS domain';
const guidPattern = '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
const guid = new RegExp(guidPattern);

function clean(input, partial = false) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Domain properties must be an object.');
    const result = {};
    for (const key of Object.keys(input)) {
        if (!fields.includes(key) || (partial && key === 'domainName')) throw new Error(`Unknown or immutable Domain property: ${key}`);
        if (typeof input[key] !== 'string') throw new Error(`${key} must be a string.`);
        result[key] = input[key].trim();
    }
    if (!partial) for (const key of fields) result[key] ??= '';
    if ('domainName' in result && !result.domainName) throw new Error('Domain name is required.');
    return result;
}

export function activationErrors(domain) {
    return required.filter(key => typeof domain[key] !== 'string' || !domain[key].trim())
        .map(key => `${key} is required.`);
}

// Acquire a node write lock before checking lifecycle state. Removing the temporary
// property in the same transaction leaves no persisted lock metadata.
const lock = 'SET d._a3WriteLock = true REMOVE d._a3WriteLock WITH d';
const complete = required.map(key => `trim(coalesce(d.${key}, '')) <> ''`).join(' AND ');

export async function createDomainRepository(client, { newId = () => globalThis.crypto.randomUUID() } = {}) {
    if (!client || typeof client.execute !== "function") throw new Error("A connected A3 Neo4j client is required.");

    async function rows(query, parameters = {}) {
        const result = await client.execute(query, parameters);
        return result.records.map(row => row.domain);
    }
    async function one(query, parameters, message) {
        const result = await rows(query, parameters);
        if (result.length !== 1) throw new Error(message);
        return result[0];
    }
    async function create(input) {
        const properties = clean(input);
        const domainId = newId();
        if (typeof domainId !== 'string' || !guid.test(domainId)) throw new Error('Domain identity must be a GUID.');
        return one(`CREATE (d:Domain) SET d = $properties, d.domainId = $domainId,
            d.status = 'draft', d.createdAt = datetime(), d.updatedAt = datetime() ${projection}`,
            { properties, domainId }, 'Domain creation failed.');
    }
    async function get(domainId) {
        return (await rows(`MATCH (d:Domain {domainId: $domainId}) ${projection}`, { domainId }))[0] ?? null;
    }
    async function list() {
        return rows(`MATCH (d:Domain) ${projection} ORDER BY domain.domainName`);
    }
    async function update(domainId, changes) {
        const properties = clean(changes, true);
        if (!Object.keys(properties).length) throw new Error('No Domain changes supplied.');
        // Active Domains must remain descriptively complete.
        const validChanges = required.map(key => `trim(coalesce($properties.${key}, d.${key}, '')) <> ''`).join(' AND ');
        return one(`MATCH (d:Domain {domainId: $domainId}) ${lock}
            WHERE d.status = 'draft' OR (d.status = 'active' AND ${validChanges})
            SET d += $properties, d.updatedAt = datetime() ${projection}`,
            { domainId, properties }, 'Domain not found, inactive, or required active Domain properties would be missing.');
    }
    async function transition(domainId, from, to, validate) {
        // No owned child entities exist at this milestone. Reject unexpected composition
        // rather than claim to validate a future ownership model.
        const integrity = validate ? `AND ${complete} AND d.domainId =~ '${guidPattern}' AND NOT EXISTS { MATCH (d)-[:OWNS]-() }` : '';
        return one(`MATCH (d:Domain {domainId: $domainId}) ${lock}
            WHERE d.status = $from ${integrity}
            SET d.status = $to, d.updatedAt = datetime() ${projection}`,
            { domainId, from, to }, 'Domain not found, invalid lifecycle transition, or activation integrity check failed.');
    }
    async function deletionPreview(domainId) {
        return one(`MATCH (d:Domain {domainId: $domainId})
            WHERE d.status = 'inactive' AND NOT EXISTS { MATCH (d)--() }
            ${projection}`, { domainId }, 'Deletion requires an inactive, standalone Domain with no relationships.');
    }
    async function deleteDomain(domainId, expectedName) {
        if (typeof expectedName !== 'string' || !expectedName.trim()) throw new Error('Confirmed Domain name is required.');
        // One implicit transaction; never detach unexpected relationships.
        return one(`MATCH (d:Domain {domainId: $domainId}) ${lock}
            WHERE d.status = 'inactive' AND d.domainName = $expectedName AND NOT EXISTS { MATCH (d)--() }
            WITH d, properties(d) AS domain DELETE d RETURN domain`,
            { domainId, expectedName }, 'Deletion refused: Domain missing, changed, active, or has relationships. Refresh and inspect.');
    }
    return Object.freeze({ create, get, list, update, deletionPreview, deleteDomain,
        activate: id => transition(id, 'draft', 'active', true),
        deactivate: id => transition(id, 'active', 'inactive', false),
        reactivate: id => transition(id, 'inactive', 'active', true)
    });
}
