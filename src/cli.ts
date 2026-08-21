#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { buildFilters, parseAddress, parseBlockRange, parseTopic } from './filter.ts';
import { buildRpcBatch } from './rpc.ts';

const HELP = `Usage: evfilter <from>-<to> [options]

Options:
  --topic <hex|*>   Topic word to match. Repeat for multiple positions.
  --address <hex>   Restrict logs to one contract address.
  --chunk <n>       Blocks per filter window (default 1000).
  --rpc <url>       Wrap filters in eth_getLogs JSON-RPC requests.
  --help            Show this message.
`;

function main(argv: string[]): number {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        topic: { type: 'string', multiple: true },
        address: { type: 'string' },
        chunk: { type: 'string' },
        rpc: { type: 'string' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
  const { values, positionals } = parsed;
  if (values.help) {
    console.log(HELP.trimEnd());
    return 0;
  }
  if (positionals.length !== 1) {
    console.error('expected exactly one block range');
    return 2;
  }
  try {
    const range = parseBlockRange(positionals[0]);
    const topics = (values.topic ?? []).map(parseTopic);
    const chunkSize = values.chunk === undefined ? undefined : Number(values.chunk);
    const address = values.address === undefined ? undefined : parseAddress(values.address);
    const filters = buildFilters(range, { chunkSize, address, topics });
    const output = values.rpc === undefined ? filters : buildRpcBatch(values.rpc, filters);
    console.log(JSON.stringify(output, null, 2));
    return 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

process.exitCode = main(process.argv.slice(2));
