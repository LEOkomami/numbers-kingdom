const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = name => fs.readFileSync(path.join(__dirname, '..', name));
const worker = vm.runInNewContext(read('sw.js') + '\n({ASSETS, audioRange})', {
  self: {registration: {scope: 'https://example.com/numbers-kingdom/'}, addEventListener() {}},
  Response
});

test('each number has a distinct Hebrew clip available offline', () => {
  const clips = new Set();
  for (let i = 0; i <= 10; i++) {
    const file = './sounds/he-' + i + '.mp3';
    assert.ok(worker.ASSETS.includes(file), file);
    const clip = read(file);
    assert.ok(clip.length > 1024, file);
    clips.add(clip.toString('base64'));
  }
  assert.equal(clips.size, 11);
});

test('cached speech supports initial probes, playback and invalid ranges', async () => {
  const clip = read('sounds/he-2.mp3');
  const request = range => worker.audioRange(
    new Response(clip, {headers: {'Content-Type': 'audio/mpeg'}}), range
  );
  const probe = await request('bytes=0-1');
  assert.equal(probe.status, 206);
  assert.equal(probe.headers.get('Content-Range'), 'bytes 0-1/' + clip.length);
  assert.deepEqual(Buffer.from(await probe.arrayBuffer()), clip.subarray(0, 2));
  const rest = await request('bytes=2-');
  assert.deepEqual(Buffer.from(await rest.arrayBuffer()), clip.subarray(2));
  assert.equal((await request('bytes=' + clip.length + '-')).status, 416);
});
