import { Keypair } from '@solana/web3.js';
import * as fs from 'fs';
import * as bs58 from 'bs58';

export function loadWallet(keyPath?: string): Keypair {
  if (keyPath) {
    // Load key from file
    const keyData = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
    return Keypair.fromSecretKey(new Uint8Array(keyData));
  }
  
  // Load private key from environment variable
  const privateKey = process.env.SOLANA_PRIVATE_KEY;
  if (!privateKey) {
    throw new Error('Please set SOLANA_PRIVATE_KEY environment variable or use --key-path option');
  }
  
  try {
    // Try Base58 format
    const secretKey = bs58.decode(privateKey);
    return Keypair.fromSecretKey(secretKey);
  } catch {
    // Try JSON array format
    const secretKey = new Uint8Array(JSON.parse(privateKey));
    return Keypair.fromSecretKey(secretKey);
  }
}