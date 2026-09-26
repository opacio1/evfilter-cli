# evfilter-cli

`evfilter` builds `eth_getLogs` filters from a block range and one or more topic words. It is a small TypeScript CLI that runs on Node's built-in type stripping and test runner, so there is no build step and no npm install.

## Why this exists

RPC providers often cap the number of blocks returned by `eth_getLogs`. A large range can fail or time out. This tool splits the range into smaller windows and keeps the topic and address constraints on every request.

## Behavior

- Accepts a single block (`100`) or an inclusive range (`100-102`).
- Splits windows with `--chunk`, defaulting to 1000 blocks.
- Normalizes short topic words by left-padding them to 32 bytes.
- Treats `*` as a wildcard topic (`null`).
- Optionally wraps each filter in an `eth_getLogs` JSON-RPC request with `--rpc`.
- Rejects reversed ranges, oversized ranges, malformed addresses, and RPC URLs with credentials.

## Usage

```sh
node --experimental-strip-types src/cli.ts 100-102 --topic '*' --chunk 2
```

The command prints one filter per window:

```json
[
  {
    "fromBlock": "0x64",
    "toBlock": "0x65",
    "topics": [null]
  },
  {
    "fromBlock": "0x66",
    "toBlock": "0x66",
    "topics": [null]
  }
]
```

Add `--rpc https://rpc.local/v1` to print JSON-RPC request objects instead. The endpoint is only parsed and included in the output; the CLI does not send network calls.

## Edge cases

- Topic words may be 1 to 64 hex digits after `0x`.
- Addresses must be exactly 20 bytes of hex.
- A range may span at most 50,000 blocks.

## Tests

```sh
npm test
```

The tests cover range parsing, topic padding, wildcard handling, chunk splitting, address checks, and RPC envelope construction.
