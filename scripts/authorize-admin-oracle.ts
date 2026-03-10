import { ethers } from "hardhat";

/**
 * Authorize an admin address to submit verification data
 * Usage: npx hardhat run scripts/authorize-admin-oracle.ts --network localhost
 */

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("=".repeat(60));
  console.log("Authorizing Admin Address for Oracle");
  console.log("=".repeat(60));
  console.log();

  // Contract addresses
  const VERIFICATION_ORACLE_ADDRESS = process.env.VERIFICATION_ORACLE_ADDRESS || 
    "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9";
  
  // Admin address to authorize (the one that was just funded with USDC)
  const ADMIN_ADDRESS = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";

  console.log("Oracle Contract:", VERIFICATION_ORACLE_ADDRESS);
  console.log("Admin Address:", ADMIN_ADDRESS);
  console.log("Deployer (Owner):", deployer.address);
  console.log();

  // Load VerificationOracle contract
  const VerificationOracle = await ethers.getContractAt(
    "VerificationOracle",
    VERIFICATION_ORACLE_ADDRESS
  );

  // Check current authorization
  const isAuthorized = await VerificationOracle.authorizedDataProviders(ADMIN_ADDRESS);
  console.log(`Current authorization status: ${isAuthorized ? "✅ Authorized" : "❌ Not Authorized"}`);
  console.log();

  if (isAuthorized) {
    console.log("✅ Admin address is already authorized!");
    return;
  }

  // Authorize the admin address
  console.log("Authorizing admin address...");
  const gasLimit = 15000000;
  const tx = await VerificationOracle.setDataProvider(ADMIN_ADDRESS, true, { gasLimit });
  await tx.wait();
  
  console.log("✅ Admin address authorized successfully!");
  console.log("Transaction hash:", tx.hash);
  console.log();

  // Verify authorization
  const nowAuthorized = await VerificationOracle.authorizedDataProviders(ADMIN_ADDRESS);
  console.log(`Verification: ${nowAuthorized ? "✅ Authorized" : "❌ Not Authorized"}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
