import { ethers } from "hardhat";

/**
 * Script to mint USDC tokens to a specific address
 * Usage: npx hardhat run scripts/mint-usdc.ts --network localhost
 */

async function main() {
  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();
  
  console.log("=".repeat(60));
  console.log("Mint USDC Tokens");
  console.log("=".repeat(60));
  console.log("Network:", network.name, `(Chain ID: ${network.chainId})`);
  console.log("Deployer:", deployer.address);
  console.log("=".repeat(60));
  console.log();

  // Get USDC address from environment or use default localhost address
  const MOCK_USDC_ADDRESS = process.env.MOCK_USDC_ADDRESS || 
                            process.env.NEXT_PUBLIC_MOCK_USDC_ADDRESS || 
                            "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  
  const TARGET_ADDRESS = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
  const MINT_AMOUNT = ethers.parseUnits("1000000", 6); // 1M USDC

  console.log("📦 Connecting to MockUSDC contract...");
  console.log("   USDC Address:", MOCK_USDC_ADDRESS);
  console.log("   Target Address:", TARGET_ADDRESS);
  console.log("   Amount:", ethers.formatUnits(MINT_AMOUNT, 6), "USDC");
  console.log();

  try {
    const MockUSDC = await ethers.getContractAt("MockUSDC", MOCK_USDC_ADDRESS);
    
    // Check current balance
    const currentBalance = await MockUSDC.balanceOf(TARGET_ADDRESS);
    console.log("   Current balance:", ethers.formatUnits(currentBalance, 6), "USDC");
    
    // Mint tokens
    console.log("💰 Minting USDC tokens...");
    const gasLimit = 100000;
    const mintTx = await MockUSDC.mint(TARGET_ADDRESS, MINT_AMOUNT, { gasLimit });
    console.log("   Transaction hash:", mintTx.hash);
    
    await mintTx.wait();
    console.log("   ✅ Transaction confirmed!");
    
    // Check new balance
    const newBalance = await MockUSDC.balanceOf(TARGET_ADDRESS);
    console.log("   New balance:", ethers.formatUnits(newBalance, 6), "USDC");
    
    console.log();
    console.log("=".repeat(60));
    console.log("✅ Successfully minted USDC tokens!");
    console.log("=".repeat(60));
  } catch (error: any) {
    console.error("❌ Error:", error.message);
    
    if (error.message.includes("contract does not exist")) {
      console.error("\n💡 Tip: Make sure MockUSDC is deployed at:", MOCK_USDC_ADDRESS);
      console.error("   Run: npx hardhat run scripts/deploy-all.ts --network localhost");
    }
    
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
