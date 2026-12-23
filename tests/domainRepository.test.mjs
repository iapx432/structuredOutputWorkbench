import test from 'node:test';
import assert from 'node:assert/strict';
import { createDomainRepository, activationErrors } from '../js/domain/domainRepository.js';
function fake() {
    const calls = [];
    return { calls, async execute(query, parameters = {}) {
        calls.push({query, parameters});
        assert.doesNotMatch(query, /A3GraphMetadata|CREATE CONSTRAINT|DROP CONSTRAINT|CREATE INDEX|DROP INDEX/i);
        return {records: query.includes('RETURN properties(d)') ? [{domain: parameters}] : []};
    }};
}
test('repository initialisation and read operations perform no schema administration', async () => {
    const client = fake(); const repo = await createDomainRepository(client);
    assert.equal(client.calls.length, 0);
    await repo.get('id'); await repo.list();
    assert.equal(client.calls.length, 2);
    await assert.rejects(createDomainRepository(null));
});
test('creation generates identity and permits incomplete draft', async () => {
    const client = fake(); const repo = await createDomainRepository(client,{newId:()=> '01234567-89ab-cdef-0123-456789abcdef'});
    await repo.create({domainName:' Example '});
    const {query,parameters} = client.calls.at(-1);
    assert.equal(parameters.domainId,'01234567-89ab-cdef-0123-456789abcdef'); assert.equal(parameters.properties.domainName,'Example');
    assert.equal(parameters.properties.purpose,''); assert.match(query,/status = 'draft'/);
    const invalidId = await createDomainRepository(client, {newId: () => 'not-a-guid'});
    await assert.rejects(invalidId.create({domainName:'Invalid'}), /GUID/);
    await assert.rejects(repo.create({domainName:' '})); await assert.rejects(repo.create({domainName:'X',status:'active'}));
});
test('activation requirements exclude optional context', () => {
    assert.equal(activationErrors({domainName:'X'}).length,4);
    assert.deepEqual(activationErrors({domainName:'X',capability:'X',purpose:'X',scope:'X',boundaries:'X'}),[]);
});
test('updates protect identity and lifecycle and preserve active completeness', async () => {
    const client=fake(); const repo=await createDomainRepository(client);
    await assert.rejects(repo.update('id',{domainId:'other'}));
    await assert.rejects(repo.update('id',{domainName:'other'}), /immutable Domain property/);
    assert.equal(client.calls.length, 0);
    await repo.update('id',{purpose:' revised '});
    assert.equal(client.calls.at(-1).parameters.properties.purpose,'revised');
    assert.match(client.calls.at(-1).query,/d.status = 'draft' OR \(d.status = 'active'/);
    assert.match(client.calls.at(-1).query,/coalesce\(\$properties.boundaries/);
});
test('lifecycle transitions are conditional and activation checks composition', async () => {
    const client=fake(); const repo=await createDomainRepository(client);
    for (const [method,from,to] of [['activate','draft','active'],['deactivate','active','inactive'],['reactivate','inactive','active']]) {
        await repo[method]('id'); const call=client.calls.at(-1);
        assert.deepEqual(call.parameters,{domainId:'id',from,to});
        assert.match(call.query,/WHERE d.status = \$from/);
        if(to==='active') assert.match(call.query,/NOT EXISTS.*OWNS/);
    }
    assert.equal(repo.delete,undefined);
});

test('deletion is guarded by lifecycle, confirmed name and absence of relationships; never detaches', async () => {
    const client = { calls: [], async execute(query, parameters) { this.calls.push({query, parameters}); return {records: [{domain: {domainId:'id'}}]}; } };
    const repo = await createDomainRepository(client);
    await repo.deletionPreview('id');
    assert.doesNotMatch(client.calls[0].query, /DELETE|SET /);
    await assert.rejects(repo.deleteDomain('id', ''), /name/);
    await repo.deleteDomain('id', 'Disposable');
    const {query, parameters} = client.calls[1];
    assert.match(query, /WHERE d.status = 'inactive' AND d.domainName = \$expectedName/);
    assert.match(query, /NOT EXISTS \{ MATCH \(d\)--\(\) \}/);
    assert.match(query, /DELETE d RETURN domain/);
    assert.doesNotMatch(query, /DETACH/);
    assert.deepEqual(parameters, {domainId:'id', expectedName:'Disposable'});
});
