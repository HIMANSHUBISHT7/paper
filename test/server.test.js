const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../server');

let server;
let base;
let calls = 0;
app.locals.generate = async () => { calls += 1; return '<script>alert(1)</script>'; };

before((_, done) => {
    server = app.listen(0, '127.0.0.1', () => {
        base = `http://127.0.0.1:${server.address().port}`;
        done();
    });
});
after(() => server.close());

const post = (fields) => fetch(`${base}/generate`, { method: 'POST', body: new URLSearchParams(fields) });
const good = { syllabus: 'arrays', difficulty: 'easy', description: '10 marks' };

test('serves the form but not the source or package files', async () => {
    assert.match(await (await fetch(`${base}/`)).text(), /Question Paper Generator/);
    for (const file of ['server.js', 'package.json', '.env', '.env.example']) {
        assert.equal((await fetch(`${base}/${file}`)).status, 404, file);
    }
});

test('rejects missing or oversized fields without calling the model', async () => {
    assert.equal((await post({ syllabus: 'x' })).status, 400);
    assert.equal((await post({ ...good, syllabus: 'x'.repeat(4001) })).status, 400);
    assert.equal(calls, 0);
});

test('escapes the model output', async () => {
    const html = await (await post(good)).text();
    assert.ok(html.includes('&#60;script&#62;'));
    assert.ok(!html.includes('<script>alert'));
});

test('stops after five generations a minute', async () => {
    const statuses = [];
    for (let i = 0; i < 5; i += 1) statuses.push((await post(good)).status);
    assert.deepEqual(statuses, [200, 200, 200, 200, 429]);
    assert.equal(calls, 5);
});
