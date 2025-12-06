#!/usr/bin/env node

import 'dotenv/config';
import { Command } from 'commander';
import { wsolCommands } from './commands/wsol';
import { tradeCommands } from './commands/trade';

const program = new Command();

program
  .name('sol-cli')
  .description('Solana wSOL and Jupiter trading CLI')
  .version('1.0.0');

// wSOL related commands
program.addCommand(wsolCommands);

// Trading related commands  
program.addCommand(tradeCommands);

program.parse();