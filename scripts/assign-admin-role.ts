import { ethers } from "hardhat";

/**
 * Assign ADMIN role to the deployer account in UserRoleRegistry
 * This ensures the admin wallet can access role management pages
 * 
 * Run: npx hardhat run scripts/assign-admin-role.ts --network localhost
 */

async function main() {
  const [deployer] = await ethers.getSigners();
  const adminAddress = deployer.address;

  console.log("=".repeat(60));
  console.log("Assigning ADMIN Role to Deployer");
  console.log("=".repeat(60));
  console.log();
  console.log("Deployer Address:", adminAddress);
  console.log();

  // Get contract addresses from environment or use defaults
  const USER_ROLE_REGISTRY_ADDRESS = process.env.USER_ROLE_REGISTRY_ADDRESS || "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";
  
  console.log("UserRoleRegistry Address:", USER_ROLE_REGISTRY_ADDRESS);
  console.log();

  // Get the UserRoleRegistry contract
  const UserRoleRegistry = await ethers.getContractFactory("UserRoleRegistry");
  const roleRegistry = UserRoleRegistry.attach(USER_ROLE_REGISTRY_ADDRESS);

  // First check if contract exists by checking owner
  let owner;
  try {
    owner = await roleRegistry.owner();
    console.log("Contract Owner:", owner);
    console.log("Is Deployer the Owner?", owner.toLowerCase() === adminAddress.toLowerCase());
    console.log();
  } catch (error: any) {
    console.error("❌ Error: Could not connect to UserRoleRegistry at address:", USER_ROLE_REGISTRY_ADDRESS);
    console.error("   Error:", error.message);
    console.log();
    console.log("💡 Make sure:");
    console.log("   1. Contracts are deployed (run: npx hardhat run scripts/deploy-all.ts --network localhost)");
    console.log("   2. Hardhat node is running (npx hardhat node)");
    console.log("   3. Correct contract address is set");
    console.log();
    return;
  }

  // Check current role
  let currentRole;
  try {
    currentRole = await roleRegistry.userRoles(adminAddress);
  console.log("Current Role:", currentRole.toString());
  console.log("   (0 = NONE, 1 = TEACHER, 2 = PARENT, 3 = AUDITOR, 4 = PROGRAM_MANAGER, 5 = ADMIN)");
  console.log();

  // Check if already ADMIN
  if (currentRole.toString() === "5") {
    console.log("✅ Admin address already has ADMIN role!");
    console.log();
    return;
  }

  } catch (error: any) {
    console.error("❌ Error reading user role:", error.message);
    console.log();
    return;
  }

  if (owner.toLowerCase() !== adminAddress.toLowerCase()) {
    console.log("⚠️  Warning: Deployer is not the contract owner.");
    console.log("   Only the owner can assign roles.");
    console.log("   Please use the owner account to assign the ADMIN role.");
    console.log();
    return;
  }

  // Assign ADMIN role (5)
  try {
    console.log("Assigning ADMIN role to deployer...");
    const tx = await roleRegistry.assignRole(adminAddress, 5); // 5 = ADMIN
    console.log("   Transaction hash:", tx.hash);
    console.log("   Waiting for confirmation...");
    await tx.wait();
    console.log("   ✅ ADMIN role assigned successfully!");
    console.log();

    // Verify the role was assigned
    const newRole = await roleRegistry.userRoles(adminAddress);
    console.log("Verified Role:", newRole.toString());
    if (newRole.toString() === "5") {
      console.log("   ✅ Confirmed: Admin address now has ADMIN role!");
    } else {
      console.log("   ⚠️  Warning: Role assignment may have failed.");
    }
    console.log();
    console.log("💡 You can now access the role management page at /admin/roles");
  } catch (error: any) {
    console.error("❌ Error assigning role:", error.message);
    console.log();
    console.log("💡 Alternative: Use the admin UI at /admin/roles to assign roles");
    console.log("   (But you'll need ADMIN role first - catch-22!)");
    console.log();
    console.log("💡 Or manually call assignRole on the contract:");
    console.log(`   await roleRegistry.assignRole("${adminAddress}", 5)`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
