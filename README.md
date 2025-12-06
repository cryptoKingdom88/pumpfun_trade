# Solana Trading CLI

A CLI tool for Solana wSOL handling and token trading via Jupiter.

## Installation

```bash
npm install
npm run build
```

## Configuration

1. Create a `.env` file and set up wallet information:
```bash
cp .env.example .env
```

2. Set `SOLANA_PRIVATE_KEY` or specify a key file with the `--key-path` option.

## Usage

### wSOL Commands

```bash
# Check wSOL balance
npm run dev wsol balance

# Wrap SOL to wSOL (0.1 SOL)
npm run dev wsol wrap 0.1

# Unwrap wSOL to SOL (all wSOL)
npm run dev wsol unwrap
```

### Trading Commands

```bash
# Get token information
npm run dev trade info <token_address>

# Buy token (with 0.1 wSOL)
npm run dev trade buy <token_address> 0.1

# Sell token (100 tokens)
npm run dev trade sell <token_address> 100
```

### Options

- `-k, --key-path <path>`: Specify wallet key file path
- `-s, --slippage <bps>`: Set slippage in basis points (default: 50)

## Examples

```bash
# Use wallet from environment variable
npm run dev wsol balance

# Use wallet from key file
npm run dev wsol balance -k ./wallet.json

# Buy token with 100bp slippage
npm run dev trade buy EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v 0.1 -s 100
```

## Important Notes

- Be careful when using real funds on mainnet
- Keep your private keys secure
- Verify token addresses before trading