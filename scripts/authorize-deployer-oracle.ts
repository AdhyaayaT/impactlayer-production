import { ethers } from "hardhat";

/**
 * Authorize the deployer/admin address to submit verification data
 * Usage: npx hardhat run scripts/authorize-deployer-oracle.ts --network localhost
 */

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("=".repeat(60));
  console.log("Authorizing Deployer/Admin Address for Oracle");
  console.log("=".repeat(60));
  console.log();

  // Contract addresses
  const VERIFICATION_ORACLE_ADDRESS = process.env.VERIFICATION_ORACLE_ADDRESS || 
    "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9";
  
  // Deployer/admin address (first Hardhat account)
  const DEPLOYER_ADDRESS = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";

  console.log("Oracle Contract:", VERIFICATION_ORACLE_ADDRESS);
  console.log("Deployer/Admin Address:", DEPLOYER_ADDRESS);
  console.log("Current Signer:", deployer.address);
  console.log();

  // Load VerificationOracle contract
  const VerificationOracle = await ethers.getContractAt(
    "VerificationOracle",
    VERIFICATION_ORACLE_ADDRESS
  );

  // Check current authorization
  const isAuthorized = await VerificationOracle.authorizedDataProviders(DEPLOYER_ADDRESS);
  console.log(`Current authorization status: ${isAuthorized ? "✅ Authorized" : "❌ Not Authorized"}`);
  console.log();

  if (isAuthorized) {
    console.log("✅ Deployer/admin address is already authorized!");
    return;
  }

  // Authorize the deployer/admin address
  console.log("Authorizing deployer/admin address...");
  const gasLimit = 15000000;
  const tx = await VerificationOracle.setDataProvider(DEPLOYER_ADDRESS, true, { gasLimit });
  await tx.wait();
  
  console.log("✅ Deployer/admin address authorized successfully!");
  console.log("Transaction hash:", tx.hash);
  console.log();

  // Verify authorization
  const nowAuthorized = await VerificationOracle.authorizedDataProviders(DEPLOYER_ADDRESS);
  console.log(`Verification: ${nowAuthorized ? "✅ Authorized" : "❌ Not Authorized"}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
