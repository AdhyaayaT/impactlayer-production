import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await ethers.provider.getBalance(deployer.address)).toString());

  // Deploy ImpactCredit contract
  const ImpactCredit = await ethers.getContractFactory("ImpactCredit");
  const impactCredit = await ImpactCredit.deploy(deployer.address);
  await impactCredit.waitForDeployment();
  const impactCreditAddress = await impactCredit.getAddress();
  console.log("ImpactCredit deployed to:", impactCreditAddress);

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
  console.log("ImpactCredit:", impactCreditAddress);
  console.log("VerificationOracle:", oracleAddress);
  console.log("EscrowManager:", escrowAddress);
  console.log("\nSave these addresses for frontend configuration!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
