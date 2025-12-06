import { Connection, PublicKey } from '@solana/web3.js';

// Solana network configuration
export const SOLANA_RPC_URL = process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
export const connection = new Connection(SOLANA_RPC_URL, 'confirmed');

// wSOL token address
export const WSOL_MINT = new PublicKey('So11111111111111111111111111111111111111112');

// Jupiter API configuration
export const JUPITER_API_BASE = 'https://quote-api.jup.ag/v6';
export const JUPITER_ULTRA_API_BASE = 'https://api.jup.ag/ultra/v1';