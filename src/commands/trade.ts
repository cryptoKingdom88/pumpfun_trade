import { Command } from 'commander';
import { PublicKey, VersionedTransaction } from '@solana/web3.js';
import axios from 'axios';
import { Buffer } from 'buffer';
import { connection, WSOL_MINT, JUPITER_ULTRA_API_BASE } from '../config/solana';
import { loadWallet } from '../utils/wallet';

// Helper function to format token amounts to readable format
function formatTokenAmount(amount: string, decimals: number = 9): string {
  const numAmount = parseFloat(amount);
  const readableAmount = numAmount / Math.pow(10, decimals);
  return readableAmount.toLocaleString('en-US', { 
    minimumFractionDigits: 0, 
    maximumFractionDigits: 6 
  });
}

export const tradeCommands = new Command('trade')
  .description('Trading commands via Jupiter');

// Buy token
tradeCommands
  .command('buy')
  .description('Buy token with wSOL')
  .argument('<token>', 'Token address to buy')
  .argument('<amount>', 'Amount of wSOL to use')
  .option('-k, --key-path <path>', 'Wallet key file path')
  .option('-s, --slippage <bps>', 'Slippage in basis points (default: 50)', '50')
  .action(async (tokenAddress: string, amount: string, options: any) => {
    try {
      const wallet = loadWallet(options.keyPath);
      const inputMint = WSOL_MINT.toString();
      const outputMint = tokenAddress;
      const amountLamports = Math.floor(parseFloat(amount) * 1e9); // wSOL has 9 decimals

      console.log(`Buying ${tokenAddress} token with ${amount} wSOL...`);

      // Create order via Jupiter Ultra API
      const apiKey = process.env.JUPITER_API_KEY;
      if (!apiKey) {
        throw new Error('JUPITER_API_KEY environment variable is required');
      }

      const orderResponse = await axios.get(`${JUPITER_ULTRA_API_BASE}/order`, {
        params: {
          inputMint,
          outputMint,
          amount: amountLamports,
          taker: wallet.publicKey.toString()
        },
        headers: {
          'x-api-key': apiKey
        }
      });

      console.log('Order Response:', JSON.stringify(orderResponse.data, null, 2));

      const { requestId, transaction, inAmount, outAmount } = orderResponse.data;
      console.log(`Request ID: ${requestId}`);
      console.log(`Expected Input: ${formatTokenAmount(inAmount, 9)} wSOL`);
      console.log(`Expected Output: ${formatTokenAmount(outAmount, 6)} tokens`);

      // Sign transaction
      const txBuffer = Buffer.from(transaction, 'base64');
      const tx = VersionedTransaction.deserialize(txBuffer);
      tx.sign([wallet]);

      // Serialize signed transaction
      const signedTransaction = Buffer.from(tx.serialize()).toString('base64');

      // Execute order
      const executeResponse = await axios.post(`${JUPITER_ULTRA_API_BASE}/execute`, {
        signedTransaction,
        requestId
      }, {
        headers: {
          'x-api-key': apiKey,
          'Content-Type': 'application/json'
        }
      });

      console.log('Execute Response:', JSON.stringify(executeResponse.data, null, 2));

      const { status, code, signature, totalInputAmount, totalOutputAmount } = executeResponse.data;

      console.log('Purchase completed!');
      console.log(`Status: ${status}`);
      console.log(`Code: ${code}`);
      console.log(`Signature: ${signature}`);
      console.log(`Input Amount: ${formatTokenAmount(totalInputAmount, 9)} wSOL (${totalInputAmount} lamports)`);
      console.log(`Output Amount: ${formatTokenAmount(totalOutputAmount, 6)} tokens (${totalOutputAmount} raw)`);

    } catch (error: any) {
      console.error('Purchase failed:', error.response?.data || error.message);
    }
  });

// Sell token
tradeCommands
  .command('sell')
  .description('Sell token for wSOL')
  .argument('<token>', 'Token address to sell')
  .argument('<amount>', 'Amount of token to sell')
  .option('-k, --key-path <path>', 'Wallet key file path')
  .option('-s, --slippage <bps>', 'Slippage in basis points (default: 50)', '50')
  .action(async (tokenAddress: string, amount: string, options: any) => {
    try {
      const wallet = loadWallet(options.keyPath);
      const inputMint = tokenAddress;
      const outputMint = WSOL_MINT.toString();

      console.log(`Selling ${amount} ${tokenAddress} token for wSOL...`);

      // Get token decimals info (assuming 6 for simplicity, should query token info in practice)
      const decimals = 6; // Most tokens have 6 decimals
      const amountWithDecimals = Math.floor(parseFloat(amount) * Math.pow(10, decimals));

      // Create order via Jupiter Ultra API
      const apiKey = process.env.JUPITER_API_KEY;
      if (!apiKey) {
        throw new Error('JUPITER_API_KEY environment variable is required');
      }

      const orderResponse = await axios.get(`${JUPITER_ULTRA_API_BASE}/order`, {
        params: {
          inputMint,
          outputMint,
          amount: amountWithDecimals,
          taker: wallet.publicKey.toString()
        },
        headers: {
          'x-api-key': apiKey
        }
      });

      console.log('Order Response:', JSON.stringify(orderResponse.data, null, 2));

      const { requestId, transaction, inAmount, outAmount } = orderResponse.data;
      console.log(`Request ID: ${requestId}`);
      console.log(`Expected Input: ${formatTokenAmount(inAmount, 6)} tokens`);
      console.log(`Expected Output: ${formatTokenAmount(outAmount, 9)} wSOL`);

      // Sign transaction
      const txBuffer = Buffer.from(transaction, 'base64');
      const tx = VersionedTransaction.deserialize(txBuffer);
      tx.sign([wallet]);

      // Serialize signed transaction
      const signedTransaction = Buffer.from(tx.serialize()).toString('base64');

      // Execute order
      const executeResponse = await axios.post(`${JUPITER_ULTRA_API_BASE}/execute`, {
        signedTransaction,
        requestId
      }, {
        headers: {
          'x-api-key': apiKey,
          'Content-Type': 'application/json'
        }
      });

      console.log('Execute Response:', JSON.stringify(executeResponse.data, null, 2));

      const { status, code, signature, totalInputAmount, totalOutputAmount } = executeResponse.data;

      console.log('Sale completed!');
      console.log(`Status: ${status}`);
      console.log(`Code: ${code}`);
      console.log(`Signature: ${signature}`);
      console.log(`Input Amount: ${formatTokenAmount(totalInputAmount, 6)} tokens (${totalInputAmount} raw)`);
      console.log(`Output Amount: ${formatTokenAmount(totalOutputAmount, 9)} wSOL (${totalOutputAmount} lamports)`);

    } catch (error: any) {
      console.error('Sale failed:', error.response?.data || error.message);
    }
  });

// Get token info
tradeCommands
  .command('info')
  .description('Get token information')
  .argument('<token>', 'Token address to query')
  .action(async (tokenAddress: string) => {
    try {
      const mint = new PublicKey(tokenAddress);
      const mintInfo = await connection.getParsedAccountInfo(mint);

      if (mintInfo.value?.data && 'parsed' in mintInfo.value.data) {
        const data = mintInfo.value.data.parsed.info;
        console.log(`Token Address: ${tokenAddress}`);
        console.log(`Decimals: ${data.decimals}`);
        console.log(`Total Supply: ${data.supply}`);
        console.log(`Mint Authority: ${data.mintAuthority || 'None'}`);
        console.log(`Freeze Authority: ${data.freezeAuthority || 'None'}`);
      } else {
        console.log('Token information not found');
      }

    } catch (error: any) {
      console.error('Failed to get token info:', error);
    }
  });