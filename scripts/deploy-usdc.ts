import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying USDC-based contracts with account:", deployer.address);
  console.log("Account balance:", (await ethers.provider.getBalance(deployer.address)).toString());

  // Deploy MockUSDC for local testing
  // For production, use real USDC address: 0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48 (Ethereum)
  const MockUSDC = await ethers.getContractFactory("MockUSDC");
  const mockUSDC = await MockUSDC.deploy();
  await mockUSDC.waitForDeployment();
  const usdcAddress = await mockUSDC.getAddress();
  console.log("MockUSDC deployed to:", usdcAddress);
  console.log("USDC balance:", (await mockUSDC.balanceOf(deployer.address)).toString());

  // Deploy ImpactCreditUSDC contract
  const ImpactCreditUSDC = await ethers.getContractFactory("ImpactCreditUSDC");
  const impactCredit = await ImpactCreditUSDC.deploy(usdcAddress, deployer.address);
  await impactCredit.waitForDeployment();
  const impactCreditAddress = await impactCredit.getAddress();
  console.log("ImpactCreditUSDC deployed to:", impactCreditAddress);

  // Deploy VerificationOracle contract
  const VerificationOracle = await ethers.getContractFactory("VerificationOracle");
  const verificationOracle = await VerificationOracle.deploy(impactCreditAddress, deployer.address);
  await verificationOracle.waitForDeployment();
  const oracleAddress = await verificationOracle.getAddress();
  console.log("VerificationOracle deployed to:", oracleAddress);

  // Deploy EscrowManager contract
  const EscrowManager = await ethers.getContractFactory("EscrowManager");
  const escrowManager = await EscrowManager.deploy(impactCreditAddress, deployer.address);
  await escrowManager.waitForDeployment();
  const escrowAddress = await escrowManager.getAddress();
  console.log("EscrowManager deployed to:", escrowAddress);

  // Authorize oracle as verifier
  const tx = await impactCredit.setVerifier(oracleAddress, true);
  await tx.wait();
  console.log("VerificationOracle authorized as verifier");

  console.log("\n=== Deployment Summary ===");
  console.log("MockUSDC:", usdcAddress);
  console.log("ImpactCreditUSDC:", impactCreditAddress);
  console.log("VerificationOracle:", oracleAddress);
  console.log("EscrowManager:", escrowAddress);
  console.log("\n💡 USDC uses 6 decimals (not 18 like ETH)");
  console.log("   Example: 30 USDC = 30000000 (30 * 10^6)");
  console.log("\nSave these addresses for frontend configuration!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
