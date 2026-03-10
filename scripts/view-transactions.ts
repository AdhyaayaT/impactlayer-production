import { ethers } from "hardhat";

/**
 * View recent transactions on Hardhat local network
 * Usage: npx hardhat run scripts/view-transactions.ts --network localhost
 */

async function main() {
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  
  console.log("=".repeat(80));
  console.log("ImpactLayer Transaction Explorer");
  console.log("=".repeat(80));
  console.log();

  try {
    // Get latest block number
    const latestBlock = await provider.getBlockNumber();
    console.log(`📦 Latest Block: ${latestBlock}`);
    console.log();

    const blockRange = 20; // Show last 20 blocks
    const startBlock = Math.max(0, latestBlock - blockRange);

    console.log(`🔍 Scanning blocks ${startBlock} to ${latestBlock}...`);
    console.log();

    const transactions: any[] = [];

    // Fetch transactions from recent blocks
    for (let i = latestBlock; i >= startBlock; i--) {
      try {
        const block = await provider.getBlock(i, true);
        
        if (block && block.transactions) {
          for (const txHash of block.transactions) {
            if (typeof txHash === 'string') {
              try {
                const tx = await provider.getTransaction(txHash);
                const receipt = await provider.getTransactionReceipt(txHash);
                
                // Determine contract name
                let contractName = 'Unknown';
                if (tx.to) {
                  const txTo = tx.to.toLowerCase();
                  const IMPACT_CREDIT = process.env.NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS?.toLowerCase() || '';
                  const MOCK_USDC = '0x5FbDB2315678afecb367f032d93F642f64180aa3'.toLowerCase();
                  const ORACLE = '0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9'.toLowerCase();
                  
                  if (txTo === IMPACT_CREDIT) {
                    contractName = 'ImpactCreditUSDC';
                  } else if (txTo === MOCK_USDC) {
                    contractName = 'MockUSDC';
                  } else if (txTo === ORACLE) {
                    contractName = 'VerificationOracle';
                  }
                }

                transactions.push({
                  hash: tx.hash,
                  blockNumber: tx.blockNumber || i,
                  from: tx.from,
                  to: tx.to || 'Contract Creation',
                  value: tx.value,
                  gasUsed: receipt?.gasUsed || 0n,
                  status: receipt?.status === 1 ? '✅ Success' : receipt?.status === 0 ? '❌ Failed' : '⏳ Pending',
                  contractName,
                  timestamp: block.timestamp,
                });
              } catch (e) {
                // Skip if transaction not found
              }
            }
          }
        }
      } catch (e) {
        // Skip if block not found
        continue;
      }
    }

    if (transactions.length === 0) {
      console.log("No transactions found in the last", blockRange, "blocks.");
      console.log("Try creating a program or purchasing credits to see transactions.");
      return;
    }

    // Sort by block number (newest first)
    transactions.sort((a, b) => Number(b.blockNumber) - Number(a.blockNumber));

    console.log(`Found ${transactions.length} transactions:\n`);
    console.log("-".repeat(80));

    transactions.forEach((tx, index) => {
      console.log(`\n${index + 1}. ${tx.status} | Block #${tx.blockNumber}`);
      console.log(`   Hash: ${tx.hash}`);
      console.log(`   From: ${tx.from}`);
      console.log(`   To:   ${tx.to} ${tx.contractName ? `(${tx.contractName})` : ''}`);
      console.log(`   Value: ${ethers.formatEther(tx.value)} ETH`);
      console.log(`   Gas Used: ${tx.gasUsed.toString()}`);
      console.log(`   Time: ${new Date(Number(tx.timestamp) * 1000).toLocaleString()}`);
      console.log("-".repeat(80));
    });

    console.log(`\n📊 Summary:`);
    console.log(`   Total Transactions: ${transactions.length}`);
    console.log(`   Successful: ${transactions.filter(t => t.status.includes('✅')).length}`);
    console.log(`   Failed: ${transactions.filter(t => t.status.includes('❌')).length}`);
    console.log(`   Pending: ${transactions.filter(t => t.status.includes('⏳')).length}`);
    console.log();

  } catch (error: any) {
    console.error("Error fetching transactions:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
