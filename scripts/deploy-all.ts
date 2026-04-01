import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

/**
 * Deploy all ImpactLayer contracts
 * 
 * Deployment order:
 * 1. MockUSDC (local/testnet) or use existing USDC (mainnet)
 * 2. UserRoleRegistry
 * 3. ImpactCreditUSDC
 * 4. VerificationOracle
 * 5. EscrowManager (optional)
 * 
 * Usage:
 *   Local: npx hardhat run scripts/deploy-all.ts --network localhost
 *   Testnet: npx hardhat run scripts/deploy-all.ts --network mumbai
 *   Mainnet: npx hardhat run scripts/deploy-all.ts --network polygon
 */

async function main() {
  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();
  
  console.log("=".repeat(60));
  console.log("ImpactLayer Contract Deployment");
  console.log("=".repeat(60));
  console.log("Network:", network.name, `(Chain ID: ${network.chainId})`);
  console.log("Deployer:", deployer.address);
  console.log("Balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH");
  console.log("=".repeat(60));
  console.log();

  // Determine if we should use MockUSDC or real USDC
  const isMainnet = network.chainId === 1n || network.chainId === 137n || network.chainId === 8453n;
  const useMockUSDC = !isMainnet;
  
  let usdcAddress: string;

  // Step 1: Deploy or use USDC
  if (useMockUSDC) {
    console.log("📦 Step 1: Deploying MockUSDC...");
    const MockUSDC = await ethers.getContractFactory("MockUSDC");
    const mockUSDC = await MockUSDC.deploy({ gasLimit: 5000000 }); // 5M gas should be enough
    await mockUSDC.waitForDeployment();
    usdcAddress = await mockUSDC.getAddress();
    console.log("✅ MockUSDC deployed to:", usdcAddress);
    
    // Mint some USDC to deployer for testing
    const mintAmount = ethers.parseUnits("1000000", 6); // 1M USDC
    const mintTx = await mockUSDC.transfer(deployer.address, mintAmount, { gasLimit: 100000 });
    await mintTx.wait();
    console.log("✅ Minted 1,000,000 USDC to deployer");
  } else {
    // Use real USDC addresses for mainnets
    const usdcAddresses: Record<number, string> = {
      1: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", // Ethereum
      137: "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174", // Polygon
      8453: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", // Base
    };
    
    usdcAddress = usdcAddresses[Number(network.chainId)] || process.env.USDC_ADDRESS || "";
    
    if (!usdcAddress) {
      throw new Error(`No USDC address configured for chain ${network.chainId}. Set USDC_ADDRESS in .env`);
    }
    
    console.log("📦 Step 1: Using existing USDC contract");
    console.log("✅ USDC Address:", usdcAddress);
  }
  console.log();

  // Step 2: Deploy UserRoleRegistry
  console.log("📦 Step 2: Deploying UserRoleRegistry...");
  const UserRoleRegistry = await ethers.getContractFactory("UserRoleRegistry");
  const roleRegistry = await UserRoleRegistry.deploy(deployer.address, { gasLimit: 3000000 });
  await roleRegistry.waitForDeployment();
  const roleRegistryAddress = await roleRegistry.getAddress();
  console.log("✅ UserRoleRegistry deployed to:", roleRegistryAddress);
  console.log("   (Deployer is automatically set as ADMIN)");
  console.log();

  // Step 3: Deploy ImpactCreditUSDC
  console.log("📦 Step 3: Deploying ImpactCreditUSDC...");
  const ImpactCreditUSDC = await ethers.getContractFactory("ImpactCreditUSDC");
  const impactCredit = await ImpactCreditUSDC.deploy(usdcAddress, deployer.address, { gasLimit: 5000000 });
  await impactCredit.waitForDeployment();
  const impactCreditAddress = await impactCredit.getAddress();
  console.log("✅ ImpactCreditUSDC deployed to:", impactCreditAddress);
  console.log();

  // Step 4: Deploy VerificationOracle
  console.log("📦 Step 4: Deploying VerificationOracle...");
  const VerificationOracle = await ethers.getContractFactory("VerificationOracle");
  const verificationOracle = await VerificationOracle.deploy(impactCreditAddress, deployer.address, { gasLimit: 3000000 });
  await verificationOracle.waitForDeployment();
  const oracleAddress = await verificationOracle.getAddress();
  console.log("✅ VerificationOracle deployed to:", oracleAddress);
  console.log();

  // Step 5: Deploy EscrowManager (optional)
  console.log("📦 Step 5: Deploying EscrowManager...");
  const EscrowManager = await ethers.getContractFactory("EscrowManager");
  const escrowManager = await EscrowManager.deploy(impactCreditAddress, deployer.address, { gasLimit: 3000000 });
  await escrowManager.waitForDeployment();
  const escrowAddress = await escrowManager.getAddress();
  console.log("✅ EscrowManager deployed to:", escrowAddress);
  console.log();

  // Step 6: Configure contracts
  console.log("⚙️  Step 6: Configuring contracts...");
  
  // Authorize oracle contract as the sole verifier on ImpactCreditUSDC
  const authTx = await impactCredit.setVerifier(oracleAddress, true, { gasLimit: 100000 });
  await authTx.wait();
  console.log("✅ VerificationOracle authorized as verifier");
  
  // Authorize oracle CONTRACT ADDRESS as a data provider on the oracle itself
  // (owner is no longer an implicit provider — must be explicit)
  const providerTx = await verificationOracle.setDataProvider(oracleAddress, true, { gasLimit: 100000 });
  await providerTx.wait();
  console.log("✅ VerificationOracle contract authorized as data provider");

  // Authorize deployer address as a data provider so the verification service can submit
  // In production, replace this with the verification service's dedicated wallet address
  const deployerProviderTx = await verificationOracle.setDataProvider(deployer.address, true, { gasLimit: 100000 });
  await deployerProviderTx.wait();
  console.log("✅ Deployer authorized as data provider (replace with service wallet in production)");
  console.log();

  // Step 7: Summary
  console.log("=".repeat(60));
  console.log("🎉 Deployment Complete!");
  console.log("=".repeat(60));
  console.log();
  console.log("Contract Addresses:");
  console.log("─".repeat(60));
  if (useMockUSDC) {
    console.log("MockUSDC:              ", usdcAddress);
  } else {
    console.log("USDC (existing):       ", usdcAddress);
  }
  console.log("UserRoleRegistry:      ", roleRegistryAddress);
  console.log("ImpactCreditUSDC:      ", impactCreditAddress);
  console.log("VerificationOracle:     ", oracleAddress);
  console.log("EscrowManager:          ", escrowAddress);
  console.log();
  console.log("Frontend Environment Variables:");
  console.log("─".repeat(60));
  if (useMockUSDC) {
    console.log(`NEXT_PUBLIC_MOCK_USDC_ADDRESS=${usdcAddress}`);
  }
  console.log(`NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS=${impactCreditAddress}`);
  console.log(`NEXT_PUBLIC_USER_ROLE_REGISTRY_ADDRESS=${roleRegistryAddress}`);
  console.log(`NEXT_PUBLIC_VERIFICATION_ORACLE_ADDRESS=${oracleAddress}`);
  console.log();
  console.log("Backend Environment Variables:");
  console.log("─".repeat(60));
  console.log(`VERIFICATION_ORACLE_ADDRESS=${oracleAddress}`);
  console.log(`RPC_URL=${network.name === "hardhat" ? "http://localhost:8545" : "SET_YOUR_RPC_URL"}`);
  console.log();
  // Auto-update frontend .env.local
  console.log("📝 Updating frontend environment...");
  const envPath = path.join(__dirname, "../frontend/.env.local");
  const envLines: string[] = [];
  
  // Read existing .env.local if it exists
  if (fs.existsSync(envPath)) {
    const existing = fs.readFileSync(envPath, "utf-8");
    const lines = existing.split("\n");
    
    // Keep non-address lines (like WALLETCONNECT_PROJECT_ID, etc.)
    for (const line of lines) {
      if (!line.includes("ADDRESS") && !line.includes("USDC") && line.trim() && !line.startsWith("#")) {
        envLines.push(line);
      }
    }
  }
  
  // Add contract addresses
  if (useMockUSDC) {
    envLines.push(`NEXT_PUBLIC_MOCK_USDC_ADDRESS=${usdcAddress}`);
  }
  envLines.push(`NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS=${impactCreditAddress}`);
  envLines.push(`NEXT_PUBLIC_USER_ROLE_REGISTRY_ADDRESS=${roleRegistryAddress}`);
  envLines.push(`NEXT_PUBLIC_VERIFICATION_ORACLE_ADDRESS=${oracleAddress}`);
  
  // Write to file
  fs.writeFileSync(envPath, envLines.join("\n") + "\n");
  console.log("✅ Frontend .env.local updated automatically");
  console.log();
  
  // Verify deployment
  console.log("🔍 Verifying deployment...");
  try {
    // Verify UserRoleRegistry - check admin role
    const adminRole = await roleRegistry.userRoles(deployer.address);
    if (adminRole.toString() === "5") {
      console.log("✅ Admin role correctly assigned to deployer");
    } else {
      console.log("⚠️  Warning: Admin role not set correctly");
    }
    
    // Verify ImpactCreditUSDC - check owner authorization
    const isAuthorized = await impactCredit.authorizedProgramCreators(deployer.address);
    if (isAuthorized) {
      console.log("✅ Deployer authorized to create programs");
    } else {
      console.log("⚠️  Warning: Deployer not authorized to create programs");
    }
  } catch (error: any) {
    console.log("⚠️  Could not verify deployment state:", error.message);
  }
  console.log();
  
  console.log("💡 Next Steps:");
  console.log("   1. ✅ Frontend environment updated automatically");
  console.log("   2. Restart Next.js dev server to pick up new addresses");
  console.log("   3. Update verification service environment variables");
  console.log("   4. Assign additional roles via /admin/roles (if needed)");
  console.log("   5. Create your first program!");
  console.log();
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
