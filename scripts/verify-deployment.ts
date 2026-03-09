import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

/**
 * Verify deployment state and update frontend environment
 * 
 * This script:
 * 1. Verifies all contracts are deployed correctly
 * 2. Checks contract state (owner, roles, etc.)
 * 3. Updates frontend .env.local with correct addresses
 * 4. Validates contract configuration
 * 
 * Run: npx hardhat run scripts/verify-deployment.ts --network localhost
 */

interface ContractAddresses {
  mockUSDC?: string;
  userRoleRegistry: string;
  impactCreditUSDC: string;
  verificationOracle: string;
  escrowManager: string;
}

async function verifyContract(address: string, name: string): Promise<boolean> {
  try {
    const code = await ethers.provider.getCode(address);
    if (code === "0x") {
      console.error(`❌ ${name}: No contract at address ${address}`);
      return false;
    }
    console.log(`✅ ${name}: Contract verified at ${address}`);
    return true;
  } catch (error: any) {
    console.error(`❌ ${name}: Error checking contract - ${error.message}`);
    return false;
  }
}

async function verifyUserRoleRegistry(address: string, expectedAdmin: string): Promise<boolean> {
  try {
    const UserRoleRegistry = await ethers.getContractFactory("UserRoleRegistry");
    const registry = UserRoleRegistry.attach(address);
    
    // Check owner
    const owner = await registry.owner();
    console.log(`   Owner: ${owner}`);
    
    // Check admin role
    const adminRole = await registry.userRoles(expectedAdmin);
    console.log(`   Admin role (${expectedAdmin}): ${adminRole.toString()} (5 = ADMIN)`);
    
    if (adminRole.toString() !== "5") {
      console.error(`   ⚠️  Warning: Admin address does not have ADMIN role!`);
      return false;
    }
    
    if (owner.toLowerCase() !== expectedAdmin.toLowerCase()) {
      console.error(`   ⚠️  Warning: Owner is not the expected admin address!`);
      return false;
    }
    
    console.log(`   ✅ UserRoleRegistry configuration verified`);
    return true;
  } catch (error: any) {
    console.error(`   ❌ Error verifying UserRoleRegistry: ${error.message}`);
    return false;
  }
}

async function verifyImpactCreditUSDC(address: string, expectedUSDC: string, expectedOwner: string): Promise<boolean> {
  try {
    const ImpactCreditUSDC = await ethers.getContractFactory("ImpactCreditUSDC");
    const impactCredit = ImpactCreditUSDC.attach(address);
    
    // Check USDC token address
    const usdcToken = await impactCredit.usdcToken();
    console.log(`   USDC Token: ${usdcToken}`);
    
    if (usdcToken.toLowerCase() !== expectedUSDC.toLowerCase()) {
      console.error(`   ⚠️  Warning: USDC token address mismatch!`);
      return false;
    }
    
    // Check owner
    const owner = await impactCredit.owner();
    console.log(`   Owner: ${owner}`);
    
    if (owner.toLowerCase() !== expectedOwner.toLowerCase()) {
      console.error(`   ⚠️  Warning: Owner is not the expected address!`);
      return false;
    }
    
    // Check if owner is authorized to create programs
    const isAuthorized = await impactCredit.authorizedProgramCreators(expectedOwner);
    console.log(`   Owner authorized to create programs: ${isAuthorized}`);
    
    if (!isAuthorized) {
      console.error(`   ⚠️  Warning: Owner is not authorized to create programs!`);
      return false;
    }
    
    console.log(`   ✅ ImpactCreditUSDC configuration verified`);
    return true;
  } catch (error: any) {
    console.error(`   ❌ Error verifying ImpactCreditUSDC: ${error.message}`);
    return false;
  }
}

async function updateFrontendEnv(addresses: ContractAddresses, networkName: string) {
  const envPath = path.join(__dirname, "../frontend/.env.local");
  const envLines: string[] = [];
  
  // Read existing .env.local if it exists
  if (fs.existsSync(envPath)) {
    const existing = fs.readFileSync(envPath, "utf-8");
    const lines = existing.split("\n");
    
    // Keep non-address lines
    for (const line of lines) {
      if (!line.includes("ADDRESS") && !line.includes("USDC") && line.trim()) {
        envLines.push(line);
      }
    }
  }
  
  // Add contract addresses
  if (addresses.mockUSDC) {
    envLines.push(`NEXT_PUBLIC_MOCK_USDC_ADDRESS=${addresses.mockUSDC}`);
  }
  envLines.push(`NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS=${addresses.impactCreditUSDC}`);
  envLines.push(`NEXT_PUBLIC_USER_ROLE_REGISTRY_ADDRESS=${addresses.userRoleRegistry}`);
  envLines.push(`NEXT_PUBLIC_VERIFICATION_ORACLE_ADDRESS=${addresses.verificationOracle}`);
  
  // Write to file
  fs.writeFileSync(envPath, envLines.join("\n") + "\n");
  console.log(`\n✅ Updated frontend/.env.local with contract addresses`);
}

async function main() {
  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();
  
  console.log("=".repeat(60));
  console.log("ImpactLayer Deployment Verification");
  console.log("=".repeat(60));
  console.log("Network:", network.name, `(Chain ID: ${network.chainId})`);
  console.log("Deployer:", deployer.address);
  console.log("=".repeat(60));
  console.log();
  
  // Get addresses from environment or deployment artifacts
  // For now, we'll read from a deployment log or require them as input
  // In production, this would read from deployment artifacts
  
  const addresses: ContractAddresses = {
    userRoleRegistry: process.env.USER_ROLE_REGISTRY_ADDRESS || "",
    impactCreditUSDC: process.env.IMPACT_CREDIT_USDC_ADDRESS || "",
    verificationOracle: process.env.VERIFICATION_ORACLE_ADDRESS || "",
    escrowManager: process.env.ESCROW_MANAGER_ADDRESS || "",
  };
  
  if (network.chainId === 31337n) {
    // Hardhat local - try to get from recent deployment
    addresses.mockUSDC = process.env.MOCK_USDC_ADDRESS || "";
  }
  
  // Verify all addresses are provided
  const missing = Object.entries(addresses)
    .filter(([key, value]) => !value && key !== "mockUSDC")
    .map(([key]) => key);
  
  if (missing.length > 0) {
    console.error("❌ Missing contract addresses:");
    missing.forEach(addr => console.error(`   - ${addr}`));
    console.log();
    console.log("💡 Run deployment script first:");
    console.log("   npx hardhat run scripts/deploy-all.ts --network localhost");
    console.log();
    process.exit(1);
  }
  
  console.log("📋 Step 1: Verifying contract deployments...");
  console.log();
  
  let allVerified = true;
  
  // Verify each contract exists
  if (addresses.mockUSDC) {
    allVerified = (await verifyContract(addresses.mockUSDC, "MockUSDC")) && allVerified;
  }
  allVerified = (await verifyContract(addresses.userRoleRegistry, "UserRoleRegistry")) && allVerified;
  allVerified = (await verifyContract(addresses.impactCreditUSDC, "ImpactCreditUSDC")) && allVerified;
  allVerified = (await verifyContract(addresses.verificationOracle, "VerificationOracle")) && allVerified;
  allVerified = (await verifyContract(addresses.escrowManager, "EscrowManager")) && allVerified;
  
  console.log();
  
  if (!allVerified) {
    console.error("❌ Some contracts failed verification. Please check deployment.");
    process.exit(1);
  }
  
  console.log("📋 Step 2: Verifying contract configuration...");
  console.log();
  
  // Verify UserRoleRegistry
  const usdcAddress = addresses.mockUSDC || process.env.USDC_ADDRESS || "";
  if (!usdcAddress) {
    console.error("❌ USDC address not found");
    process.exit(1);
  }
  
  const roleRegistryOk = await verifyUserRoleRegistry(addresses.userRoleRegistry, deployer.address);
  console.log();
  
  const impactCreditOk = await verifyImpactCreditUSDC(
    addresses.impactCreditUSDC,
    usdcAddress,
    deployer.address
  );
  console.log();
  
  if (!roleRegistryOk || !impactCreditOk) {
    console.error("❌ Contract configuration verification failed.");
    console.log();
    console.log("💡 Fix issues above, then run this script again.");
    process.exit(1);
  }
  
  console.log("📋 Step 3: Updating frontend environment...");
  await updateFrontendEnv(addresses, network.name);
  console.log();
  
  console.log("=".repeat(60));
  console.log("✅ Deployment Verification Complete!");
  console.log("=".repeat(60));
  console.log();
  console.log("Contract Addresses:");
  console.log("─".repeat(60));
  if (addresses.mockUSDC) {
    console.log("MockUSDC:              ", addresses.mockUSDC);
  }
  console.log("UserRoleRegistry:      ", addresses.userRoleRegistry);
  console.log("ImpactCreditUSDC:      ", addresses.impactCreditUSDC);
  console.log("VerificationOracle:     ", addresses.verificationOracle);
  console.log("EscrowManager:          ", addresses.escrowManager);
  console.log();
  console.log("💡 Frontend environment has been updated.");
  console.log("   Restart your Next.js dev server to pick up new addresses.");
  console.log();
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
