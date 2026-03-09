import { ethers } from "hardhat";

/**
 * Setup script for local Hardhat development
 * 
 * This script:
 * 1. Assigns roles to test accounts
 * 2. Creates a sample program
 * 3. Issues some credits
 * 
 * Run after deploying contracts:
 * npx hardhat run scripts/setup-local.ts --network localhost
 */

async function main() {
  const [deployer, teacher, parent, auditor, programManager] = await ethers.getSigners();
  
  console.log("=".repeat(60));
  console.log("Setting up ImpactLayer Local Environment");
  console.log("=".repeat(60));
  console.log();

  // Contract addresses (from deployment)
  const MOCK_USDC_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const USER_ROLE_REGISTRY_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";
  const IMPACT_CREDIT_ADDRESS = "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9";

  // Load contracts
  const UserRoleRegistry = await ethers.getContractAt(
    "UserRoleRegistry",
    USER_ROLE_REGISTRY_ADDRESS
  );
  
  const ImpactCreditUSDC = await ethers.getContractAt(
    "ImpactCreditUSDC",
    IMPACT_CREDIT_ADDRESS
  );

  const MockUSDC = await ethers.getContractAt(
    "MockUSDC",
    MOCK_USDC_ADDRESS
  );

  console.log("👥 Step 1: Assigning roles to test accounts...");
  
  // Use gas limit within Hardhat's default cap (16,777,216)
  const gasLimit = 15000000;
  
  // Assign roles (using enum values: TEACHER=1, PARENT=2, AUDITOR=3, PROGRAM_MANAGER=4)
  const tx1 = await UserRoleRegistry.assignRole(teacher.address, 1, { gasLimit }); // TEACHER
  await tx1.wait();
  console.log("   ✅ Teacher role assigned to:", teacher.address);

  const tx2 = await UserRoleRegistry.assignRole(parent.address, 2, { gasLimit }); // PARENT
  await tx2.wait();
  console.log("   ✅ Parent role assigned to:", parent.address);

  const tx3 = await UserRoleRegistry.assignRole(auditor.address, 3, { gasLimit }); // AUDITOR
  await tx3.wait();
  console.log("   ✅ Auditor role assigned to:", auditor.address);

  const tx4 = await UserRoleRegistry.assignRole(programManager.address, 4, { gasLimit }); // PROGRAM_MANAGER
  await tx4.wait();
  console.log("   ✅ Program Manager role assigned to:", programManager.address);
  console.log();

  console.log("💰 Step 2: Funding test accounts with USDC...");
  
  // Use mint function to fund accounts directly
  const usdcAmount = ethers.parseUnits("1000000", 6); // 1M USDC each
  
  const fund1 = await MockUSDC.mint(teacher.address, usdcAmount, { gasLimit });
  await fund1.wait();
  console.log("   ✅ Funded teacher with 1M USDC");

  const fund2 = await MockUSDC.mint(parent.address, usdcAmount, { gasLimit });
  await fund2.wait();
  console.log("   ✅ Funded parent with 1M USDC");

  const fund3 = await MockUSDC.mint(auditor.address, usdcAmount, { gasLimit });
  await fund3.wait();
  console.log("   ✅ Funded auditor with 1M USDC");

  const fund4 = await MockUSDC.mint(programManager.address, usdcAmount, { gasLimit });
  await fund4.wait();
  console.log("   ✅ Funded program manager with 1M USDC");
  console.log();

  console.log("📋 Step 3: Authorizing Program Manager to create programs...");
  
  // Authorize program manager to create programs
  const authTx = await ImpactCreditUSDC.setProgramCreator(programManager.address, true, { gasLimit });
  await authTx.wait();
  console.log("   ✅ Program Manager authorized to create programs");
  console.log();

  console.log("📋 Step 4: Creating sample program...");
  
  // Create a sample program using programManager (30 USDC per credit, 500 credits)
  const pricePerCredit = ethers.parseUnits("30", 6); // 30 USDC
  const totalCredits = 500;
  const attendanceThreshold = 90; // 90% for Scenario 1
  const semesterStartDate = Math.floor(new Date('2024-01-15').getTime() / 1000);
  const semesterEndDate = Math.floor(new Date('2024-05-15').getTime() / 1000);
  
  const createTx = await ImpactCreditUSDC.connect(programManager).createProgram(
    "Rural Education Continuity Program",
    "Supporting school attendance in rural Nepal through outcome-based financing",
    "Nepal",
    pricePerCredit,
    totalCredits,
    attendanceThreshold,
    semesterStartDate,
    semesterEndDate,
    { gasLimit }
  );
  const receipt = await createTx.wait();
  
  // Get program ID from event or try to find it
  // For simplicity, we'll try program ID 0 first, then increment if needed
  let programId = 0;
  try {
    const program = await ImpactCreditUSDC.getProgram(0);
    if (program.issuer.toLowerCase() === programManager.address.toLowerCase()) {
      programId = 0;
    } else {
      // Try next program ID
      programId = 1;
    }
  } catch {
    programId = 0;
  }
  
  console.log("   ✅ Program created!");
  console.log("   Program ID:", programId);
  console.log();

  console.log("🎫 Step 5: Generating student IDs and issuing sample credits...");
  
  // Generate student IDs for 10 students
  const creditCount = 10;
  const studentIds: string[] = [];
  for (let i = 1; i <= creditCount; i++) {
    studentIds.push(`PROG-${programId}-STU-${String(i).padStart(3, '0')}`);
  }
  
  console.log(`   Generated ${studentIds.length} student IDs:`, studentIds.slice(0, 3).join(', '), '...');
  
  // Issue credits with student IDs (programManager is now the issuer)
  // Using smaller number to avoid gas issues
  const issueTx = await ImpactCreditUSDC.connect(programManager).issueCredits(
    programId, 
    studentIds,
    { gasLimit }
  );
  await issueTx.wait();
  console.log("   ✅ Issued", creditCount, "credits with student assignments for program", programId);
  console.log();

  console.log("=".repeat(60));
  console.log("✅ Local Environment Setup Complete!");
  console.log("=".repeat(60));
  console.log();
  console.log("Test Accounts:");
  console.log("─".repeat(60));
  console.log("Deployer (Admin):     ", deployer.address);
  console.log("Teacher:              ", teacher.address);
  console.log("Parent:               ", parent.address);
  console.log("Auditor:              ", auditor.address);
  console.log("Program Manager:      ", programManager.address);
  console.log();
  console.log("💡 All test accounts have:");
  console.log("   • 10,000 ETH (from Hardhat)");
  console.log("   • 1,000,000 USDC (minted)");
  console.log("   • Assigned roles");
  console.log();
  console.log("📝 Next Steps:");
  console.log("   1. Import these accounts into MetaMask");
  console.log("   2. Connect to Hardhat Local (Chain ID: 1337)");
  console.log("   3. Start using the application!");
  console.log();
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
