import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFilters, parseAddress, parseBlockRange, parseTopic } from '../src/filter.ts';
import { buildLogsRequest, buildRpcBatch, normalizeEndpoint } from '../src/rpc.ts';

const address = `0x${'a'.repeat(40)}`;
const topic = `0x${'0'.repeat(62)}dd`;

test('parses single blocks and ranges', () => {
  assert.deepEqual(parseBlockRange('7'), { fromBlock: 7, toBlock: 7 });
  assert.deepEqual(parseBlockRange('100-102'), { fromBlock: 100, toBlock: 102 });
});

test('rejects reversed and oversized ranges', () => {
  assert.throws(() => parseBlockRange('10-5'), /start must not exceed end/);
  assert.throws(() => parseBlockRange('0-50000'), /exceeds 50000 blocks/);
});

test('normalizes topic words and wildcards', () => {
  assert.equal(parseTopic('0xDD'), topic);
  assert.equal(parseTopic('*'), null);
});

test('rejects malformed topics', () => {
  assert.throws(() => parseTopic('dd'), /0x-prefixed hex/);
  assert.throws(() => parseTopic(`0x${'f'.repeat(65)}`), /0x-prefixed hex/);
});

test('normalizes addresses', () => {
  assert.equal(parseAddress(`0x${'A'.repeat(40)}`), address);
  assert.throws(() => parseAddress('0x1234'), /20-byte/);
});

test('splits ranges into chunks', () => {
  const filters = buildFilters({ fromBlock: 100, toBlock: 105 }, { chunkSize: 2 });
  assert.equal(filters.length, 3);
  assert.deepEqual(filters[0], { fromBlock: '0x64', toBlock: '0x65' });
  assert.deepEqual(filters[2], { fromBlock: '0x68', toBlock: '0x69' });
});

test('keeps topic and address on every filter', () => {
  const filters = buildFilters(
    { fromBlock: 100, toBlock: 102 },
    { chunkSize: 2, address, topics: [topic, null] },
  );
  assert.equal(filters.length, 2);
  assert.deepEqual(filters[0], {
    fromBlock: '0x64',
    toBlock: '0x65',
    address,
    topics: [topic, null],
  });
  assert.deepEqual(filters[1].topics, [topic, null]);
});

test('builds json rpc requests', () => {
  const request = buildLogsRequest({ fromBlock: '0x64', toBlock: '0x65' }, 3);
  assert.deepEqual(request, {
    jsonrpc: '2.0',
    id: 3,
    method: 'eth_getLogs',
    params: [{ fromBlock: '0x64', toBlock: '0x65' }],
  });
  const batch = buildRpcBatch('https://rpc.local/v1/', [request.params[0]]);
  assert.equal(batch.endpoint, 'https://rpc.local/v1');
  assert.equal(batch.requests.length, 1);
});

test('normalizes rpc endpoints', () => {
  assert.equal(normalizeEndpoint('https://rpc.local/v1/'), 'https://rpc.local/v1');
  assert.throws(() => normalizeEndpoint('ftp://rpc.local'), /http or https/);
});
