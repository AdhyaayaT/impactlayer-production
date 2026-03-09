import { ethers } from "hardhat";

/**
 * Script to create a sample program using USDC
 * Run after deploying contracts: npx hardhat run scripts/create-sample-program-usdc.ts --network localhost
 */
async function main() {
  const IMPACT_CREDIT_ADDRESS = process.env.IMPACT_CREDIT_ADDRESS || "";
  const USDC_ADDRESS = process.env.USDC_ADDRESS || "";
  
  if (!IMPACT_CREDIT_ADDRESS || !USDC_ADDRESS) {
    console.error("Please set IMPACT_CREDIT_ADDRESS and USDC_ADDRESS in .env");
    process.exit(1);
  }

  const [deployer, issuer] = await ethers.getSigners();
  console.log("Creating program with issuer:", issuer.address);

  const ImpactCreditUSDC = await ethers.getContractAt(
    "ImpactCreditUSDC",
    IMPACT_CREDIT_ADDRESS
  );

  const USDC = await ethers.getContractAt("MockUSDC", USDC_ADDRESS);
  
  // Check USDC balance
  const balance = await USDC.balanceOf(issuer.address);
  console.log("Issuer USDC balance:", ethers.formatUnits(balance, 6), "USDC");

  // Create Rural Education Continuity Program
  // Price: 30 USDC = 30 * 10^6 = 30000000 (USDC has 6 decimals)
  const pricePerCredit = ethers.parseUnits("30", 6); // 30 USDC
  
  const tx = await ImpactCreditUSDC.connect(issuer).createProgram(
    "Rural Education Continuity Program",
    "Supporting school attendance in rural Nepal. This program aims to ensure children maintain at least 85% attendance over a 4-month academic term.",
    "Nepal",
    pricePerCredit, // 30 USDC
    500 // 500 credits
  );

  await tx.wait();
  console.log("Program created! Transaction:", tx.hash);

  // Issue 100 credits
  const issueTx = await ImpactCreditUSDC.connect(issuer).issueCredits(0, 100);
  await issueTx.wait();
  console.log("100 credits issued! Transaction:", issueTx.hash);

  // Get program info
  const program = await ImpactCreditUSDC.getProgram(0);
  console.log("\n=== Program Info ===");
  console.log("Program ID:", program.id.toString());
  console.log("Name:", program.name);
  console.log("Location:", program.location);
  console.log("Price per Credit:", ethers.formatUnits(program.pricePerCredit, 6), "USDC");
  console.log("Total Credits:", program.totalCredits.toString());
  console.log("Credits Issued:", program.creditsIssued.toString());
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
