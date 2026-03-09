import { ethers } from "hardhat";

/**
 * Authorize the oracle service address to submit verification data
 * Run: npx hardhat run scripts/authorize-oracle.ts --network localhost
 */

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("=".repeat(60));
  console.log("Authorizing Oracle Service");
  console.log("=".repeat(60));
  console.log();

  // Contract addresses
  const VERIFICATION_ORACLE_ADDRESS = process.env.VERIFICATION_ORACLE_ADDRESS || 
    "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9";
  
  // Oracle service address (derived from PRIVATE_KEY in verification-service/.env)
  // PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
  // This is the deployer/admin wallet address
  const ORACLE_SERVICE_ADDRESS = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";

  console.log("Oracle Contract:", VERIFICATION_ORACLE_ADDRESS);
  console.log("Oracle Service Address:", ORACLE_SERVICE_ADDRESS);
  console.log("Deployer (Owner):", deployer.address);
  console.log();

  // Load VerificationOracle contract
  const VerificationOracle = await ethers.getContractAt(
    "VerificationOracle",
    VERIFICATION_ORACLE_ADDRESS
  );

  // Check current authorization
  const isAuthorized = await VerificationOracle.authorizedDataProviders(ORACLE_SERVICE_ADDRESS);
  console.log(`Current authorization status: ${isAuthorized ? "✅ Authorized" : "❌ Not Authorized"}`);
  console.log();

  if (isAuthorized) {
    console.log("✅ Oracle service is already authorized!");
    return;
  }

  // Authorize the oracle service
  console.log("Authorizing oracle service address...");
  const gasLimit = 15000000; // Within Hardhat's gas cap
  const tx = await VerificationOracle.setDataProvider(ORACLE_SERVICE_ADDRESS, true, { gasLimit });
  await tx.wait();
  
  console.log("✅ Oracle service authorized successfully!");
  console.log("Transaction hash:", tx.hash);
  console.log();

  // Verify authorization
  const nowAuthorized = await VerificationOracle.authorizedDataProviders(ORACLE_SERVICE_ADDRESS);
  console.log(`Verification: ${nowAuthorized ? "✅ Authorized" : "❌ Not Authorized"}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
