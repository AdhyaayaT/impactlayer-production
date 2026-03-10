import { ethers } from "hardhat";

/**
 * Check authorization status for addresses
 * Usage: npx hardhat run scripts/check-oracle-auth.ts --network localhost
 */

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("=".repeat(60));
  console.log("Checking Oracle Authorization Status");
  console.log("=".repeat(60));
  console.log();

  const VERIFICATION_ORACLE_ADDRESS = process.env.VERIFICATION_ORACLE_ADDRESS || 
    "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9";
  const USER_ROLE_REGISTRY_ADDRESS = process.env.USER_ROLE_REGISTRY_ADDRESS || 
    "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";
  
  const addressesToCheck = [
    "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266", // Deployer/admin
    "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", // Admin
  ];

  // Check VerificationOracle authorization
  console.log("📋 Checking VerificationOracle Authorization:");
  console.log("Oracle Contract:", VERIFICATION_ORACLE_ADDRESS);
  console.log();
  
  const VerificationOracle = await ethers.getContractAt(
    "VerificationOracle",
    VERIFICATION_ORACLE_ADDRESS
  );

  for (const address of addressesToCheck) {
    const isAuthorized = await VerificationOracle.authorizedDataProviders(address);
    console.log(`  ${address}: ${isAuthorized ? "✅ Authorized" : "❌ Not Authorized"}`);
  }
  console.log();

  // Check UserRoleRegistry ADMIN role
  console.log("📋 Checking UserRoleRegistry ADMIN Role:");
  console.log("Registry Contract:", USER_ROLE_REGISTRY_ADDRESS);
  console.log();
  
  const UserRoleRegistryABI = [
    'function userRoles(address) external view returns (uint8)',
  ];
  const userRoleRegistry = new ethers.Contract(
    USER_ROLE_REGISTRY_ADDRESS,
    UserRoleRegistryABI,
    deployer
  );

  for (const address of addressesToCheck) {
    try {
      const role = await userRoleRegistry.userRoles(address);
      const roleNum = Number(role);
      const isAdmin = roleNum === 5;
      console.log(`  ${address}: Role ${roleNum} ${isAdmin ? "(✅ ADMIN)" : ""}`);
    } catch (error: any) {
      console.log(`  ${address}: ❌ Error checking role - ${error.message}`);
    }
  }
  console.log();

  // Check contract owner
  const owner = await VerificationOracle.owner();
  console.log("📋 VerificationOracle Owner:", owner);
  console.log();
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
