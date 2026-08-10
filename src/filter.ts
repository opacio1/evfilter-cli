export const MAX_BLOCK_SPAN = 50_000;
export const DEFAULT_CHUNK_SIZE = 1_000;

export interface BlockRange {
  fromBlock: number;
  toBlock: number;
}

export interface LogFilter {
  fromBlock: string;
  toBlock: string;
  address?: string;
  topics?: Array<string | null>;
}

export interface BuildOptions {
  chunkSize?: number;
  address?: string;
  topics?: Array<string | null>;
}

function toQuantity(value: number): string {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error('block number must be a non-negative safe integer');
  }
  return `0x${value.toString(16)}`;
}

export function parseBlockRange(input: string): BlockRange {
  const match = /^(\d+)(?:-(\d+))?$/.exec(input.trim());
  if (!match) {
    throw new Error('block range must look like 18000000-18001000');
  }
  const fromBlock = Number(match[1]);
  const toBlock = match[2] === undefined ? fromBlock : Number(match[2]);
  if (!Number.isSafeInteger(fromBlock) || !Number.isSafeInteger(toBlock)) {
    throw new Error('block numbers must be safe integers');
  }
  if (fromBlock < 0 || toBlock < 0) {
    throw new Error('block numbers must not be negative');
  }
  if (fromBlock > toBlock) {
    throw new Error('block range start must not exceed end');
  }
  if (toBlock - fromBlock + 1 > MAX_BLOCK_SPAN) {
    throw new Error(`block range exceeds ${MAX_BLOCK_SPAN} blocks`);
  }
  return { fromBlock, toBlock };
}

export function parseTopic(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed === '*') return null;
  if (!/^0x[0-9a-fA-F]{1,64}$/.test(trimmed)) {
    throw new Error('topic must be 0x-prefixed hex, 1 to 64 digits, or *');
  }
  return `0x${trimmed.slice(2).toLowerCase().padStart(64, '0')}`;
}

export function parseAddress(value: string): string {
  const trimmed = value.trim();
  if (!/^0x[0-9a-fA-F]{40}$/.test(trimmed)) {
    throw new Error('address must be a 20-byte 0x-prefixed hex value');
  }
  return trimmed.toLowerCase();
}

export function buildFilters(range: BlockRange, options: BuildOptions = {}): LogFilter[] {
  const chunkSize = options.chunkSize ?? DEFAULT_CHUNK_SIZE;
  if (!Number.isSafeInteger(chunkSize) || chunkSize < 1) {
    throw new Error('chunk size must be a positive integer');
  }
  if (chunkSize > MAX_BLOCK_SPAN) {
    throw new Error(`chunk size must not exceed ${MAX_BLOCK_SPAN}`);
  }
  if (range.fromBlock > range.toBlock) {
    throw new Error('block range start must not exceed end');
  }
  const topics = options.topics && options.topics.length > 0 ? [...options.topics] : undefined;
  const filters: LogFilter[] = [];
  for (let start = range.fromBlock; start <= range.toBlock; start += chunkSize) {
    const end = Math.min(start + chunkSize - 1, range.toBlock);
    const filter: LogFilter = { fromBlock: toQuantity(start), toBlock: toQuantity(end) };
    if (options.address !== undefined) filter.address = options.address;
    if (topics !== undefined) filter.topics = [...topics];
    filters.push(filter);
  }
  return filters;
}
