import { Command } from 'commander';
import { LAMPORTS_PER_SOL, SystemProgram, Transaction } from '@solana/web3.js';
import {
    getAssociatedTokenAddress,
    createAssociatedTokenAccountInstruction,
    createSyncNativeInstruction,
    createCloseAccountInstruction,
    getAccount
} from '@solana/spl-token';
import { connection, WSOL_MINT } from '../config/solana';
import { loadWallet } from '../utils/wallet';

export const wsolCommands = new Command('wsol')
    .description('wSOL related commands');

// Check wSOL balance
wsolCommands
    .command('balance')
    .description('Check wSOL balance')
    .option('-k, --key-path <path>', 'Wallet key file path')
    .action(async (options: any) => {
        try {
            const wallet = loadWallet(options.keyPath);
            const wsolTokenAccount = await getAssociatedTokenAddress(WSOL_MINT, wallet.publicKey);

            try {
                const accountInfo = await getAccount(connection, wsolTokenAccount);
                const balance = Number(accountInfo.amount) / LAMPORTS_PER_SOL;
                console.log(`wSOL Balance: ${balance} wSOL`);
            } catch (error) {
                console.log('wSOL Balance: 0 wSOL (no token account found)');
            }

            // Also display SOL balance
            const solBalance = await connection.getBalance(wallet.publicKey);
            console.log(`SOL Balance: ${solBalance / LAMPORTS_PER_SOL} SOL`);

        } catch (error: any) {
            console.error('Failed to check balance:', error);
        }
    });

// Wrap SOL to wSOL
wsolCommands
    .command('wrap')
    .description('Wrap SOL to wSOL')
    .argument('<amount>', 'Amount of SOL to wrap')
    .option('-k, --key-path <path>', 'Wallet key file path')
    .action(async (amount: string, options: any) => {
        try {
            const wallet = loadWallet(options.keyPath);
            const lamports = parseFloat(amount) * LAMPORTS_PER_SOL;

            const wsolTokenAccount = await getAssociatedTokenAddress(WSOL_MINT, wallet.publicKey);

            const transaction = new Transaction();

            // Create wSOL token account if it doesn't exist
            try {
                await getAccount(connection, wsolTokenAccount);
            } catch {
                transaction.add(
                    createAssociatedTokenAccountInstruction(
                        wallet.publicKey,
                        wsolTokenAccount,
                        wallet.publicKey,
                        WSOL_MINT
                    )
                );
            }

            // Transfer SOL to wSOL account
            transaction.add(
                SystemProgram.transfer({
                    fromPubkey: wallet.publicKey,
                    toPubkey: wsolTokenAccount,
                    lamports: lamports
                })
            );

            // Sync native token
            transaction.add(createSyncNativeInstruction(wsolTokenAccount));

            const signature = await connection.sendTransaction(transaction, [wallet]);
            await connection.confirmTransaction(signature);

            console.log(`Successfully wrapped ${amount} SOL to wSOL`);
            console.log(`Transaction: ${signature}`);

        } catch (error: any) {
            console.error('Failed to wrap:', error);
        }
    });

// Unwrap wSOL to SOL
wsolCommands
    .command('unwrap')
    .description('Unwrap wSOL to SOL (all wSOL)')
    .option('-k, --key-path <path>', 'Wallet key file path')
    .action(async (options: any) => {
        try {
            const wallet = loadWallet(options.keyPath);
            const wsolTokenAccount = await getAssociatedTokenAddress(WSOL_MINT, wallet.publicKey);

            const accountInfo = await getAccount(connection, wsolTokenAccount);
            const balance = Number(accountInfo.amount) / LAMPORTS_PER_SOL;

            if (balance === 0) {
                console.log('No wSOL to unwrap');
                return;
            }

            const transaction = new Transaction().add(
                createCloseAccountInstruction(
                    wsolTokenAccount,
                    wallet.publicKey,
                    wallet.publicKey
                )
            );

            const signature = await connection.sendTransaction(transaction, [wallet]);
            await connection.confirmTransaction(signature);

            console.log(`Successfully unwrapped ${balance} wSOL to SOL`);
            console.log(`Transaction: ${signature}`);

        } catch (error: any) {
            console.error('Failed to unwrap:', error);
        }
    });