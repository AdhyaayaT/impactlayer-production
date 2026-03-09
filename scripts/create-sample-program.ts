import { ethers } from "hardhat";

/**
 * Script to create a sample program for testing
 * Run after deploying contracts: npx hardhat run scripts/create-sample-program.ts --network localhost
 */
async function main() {
  const IMPACT_CREDIT_ADDRESS = process.env.IMPACT_CREDIT_ADDRESS || "";
  
  if (!IMPACT_CREDIT_ADDRESS) {
    console.error("Please set IMPACT_CREDIT_ADDRESS in .env");
    process.exit(1);
  }

  const [deployer, issuer] = await ethers.getSigners();
  console.log("Creating program with issuer:", issuer.address);

  const ImpactCredit = await ethers.getContractAt(
    "ImpactCredit",
    IMPACT_CREDIT_ADDRESS
  );

  // Create Rural Education Continuity Program
  const tx = await ImpactCredit.connect(issuer).createProgram(
    "Rural Education Continuity Program",
    "Supporting school attendance in rural Nepal. This program aims to ensure children maintain at least 85% attendance over a 4-month academic term.",
    "Nepal",
    ethers.parseEther("30"), // $30 per credit (assuming ETH = $2000, this is ~0.015 ETH)
    500 // 500 credits
  );

  await tx.wait();
  console.log("Program created! Transaction:", tx.hash);

  // Issue 100 credits
  const issueTx = await ImpactCredit.connect(issuer).issueCredits(0, 100);
  await issueTx.wait();
  console.log("100 credits issued! Transaction:", issueTx.hash);

  // Get program info
  const program = await ImpactCredit.getProgram(0);
  console.log("\n=== Program Info ===");
  console.log("Program ID:", program.id.toString());
  console.log("Name:", program.name);
  console.log("Location:", program.location);
  console.log("Price per Credit:", ethers.formatEther(program.pricePerCredit), "ETH");
  console.log("Total Credits:", program.totalCredits.toString());
  console.log("Credits Issued:", program.creditsIssued.toString());
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
