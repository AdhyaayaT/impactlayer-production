import { ethers } from "hardhat";

/**
 * Authorize admin account to create programs
 * 
 * Run: npx hardhat run scripts/authorize-admin.ts --network localhost
 */

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("=".repeat(60));
  console.log("Authorizing Admin Account to Create Programs");
  console.log("=".repeat(60));
  console.log();

  const IMPACT_CREDIT_ADDRESS = "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9";
  const adminAddress = deployer.address;

  console.log("Admin Address:", adminAddress);
  console.log("ImpactCreditUSDC Address:", IMPACT_CREDIT_ADDRESS);
  console.log();

  // Load contract
  const ImpactCreditUSDC = await ethers.getContractAt(
    "ImpactCreditUSDC",
    IMPACT_CREDIT_ADDRESS
  );

  // Check if we're the owner
  const owner = await ImpactCreditUSDC.owner();
  console.log("Contract Owner:", owner);
  console.log("Admin Address:", adminAddress);
  console.log("Is Admin the Owner?", owner.toLowerCase() === adminAddress.toLowerCase());
  console.log();

  if (owner.toLowerCase() !== adminAddress.toLowerCase()) {
    console.log("⚠️  Warning: Admin address is not the contract owner.");
    console.log("You may need to authorize through the owner account.");
    console.log();
  }

  // Try to authorize admin
  try {
    console.log("Authorizing admin account...");
    const tx = await ImpactCreditUSDC.setProgramCreator(adminAddress, true);
    console.log("Transaction sent, waiting for confirmation...");
    await tx.wait();
    
    console.log("✅ Admin account authorized successfully!");
    console.log("Transaction hash:", tx.hash);
    console.log();
    console.log("You can now create programs as admin!");
  } catch (error: any) {
    console.error("❌ Error authorizing:", error.message);
    console.log();
    console.log("💡 Alternative: Use the admin UI at /admin/roles to authorize yourself.");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
