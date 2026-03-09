import { expect } from "chai";
import { ethers } from "hardhat";
import { ImpactCredit, VerificationOracle, EscrowManager } from "../typechain-types";

describe("ImpactCredit", function () {
  let impactCredit: ImpactCredit;
  let verificationOracle: VerificationOracle;
  let escrowManager: EscrowManager;
  let owner: any;
  let issuer: any;
  let donor: any;
  let verifier: any;

  beforeEach(async function () {
    [owner, issuer, donor, verifier] = await ethers.getSigners();

    // Deploy ImpactCredit
    const ImpactCreditFactory = await ethers.getContractFactory("ImpactCredit");
    impactCredit = await ImpactCreditFactory.deploy(owner.address);
    await impactCredit.waitForDeployment();

    // Deploy VerificationOracle
    const OracleFactory = await ethers.getContractFactory("VerificationOracle");
    verificationOracle = await OracleFactory.deploy(
      await impactCredit.getAddress(),
      owner.address
    );
    await verificationOracle.waitForDeployment();

    // Authorize oracle as verifier
    await impactCredit.setVerifier(await verificationOracle.getAddress(), true);

    // Authorize oracle's data provider
    await verificationOracle.setDataProvider(verifier.address, true);
  });

  describe("Program Creation", function () {
    it("Should create a new program", async function () {
      const tx = await impactCredit.connect(issuer).createProgram(
        "Rural Education Continuity Program",
        "Supporting school attendance in rural Nepal",
        "Nepal",
        ethers.parseEther("30"), // $30 per credit
        500 // 500 credits
      );

      await expect(tx)
        .to.emit(impactCredit, "ProgramCreated")
        .withArgs(0, "Rural Education Continuity Program", issuer.address);

      const program = await impactCredit.getProgram(0);
      expect(program.name).to.equal("Rural Education Continuity Program");
      expect(program.issuer).to.equal(issuer.address);
      expect(program.pricePerCredit).to.equal(ethers.parseEther("30"));
    });
  });

  describe("Credit Issuance", function () {
    beforeEach(async function () {
      await impactCredit.connect(issuer).createProgram(
        "Test Program",
        "Test Description",
        "Nepal",
        ethers.parseEther("30"),
        500
      );
    });

    it("Should issue credits", async function () {
      await impactCredit.connect(issuer).issueCredits(0, 100);

      const program = await impactCredit.getProgram(0);
      expect(program.creditsIssued).to.equal(100);

      const credit = await impactCredit.getCreditInfo(0);
      expect(credit.programId).to.equal(0);
      expect(credit.status).to.equal(0); // Issued
    });
  });

  describe("Credit Purchase", function () {
    beforeEach(async function () {
      await impactCredit.connect(issuer).createProgram(
        "Test Program",
        "Test Description",
        "Nepal",
        ethers.parseEther("30"),
        500
      );
      await impactCredit.connect(issuer).issueCredits(0, 100);
    });

    it("Should allow purchasing credits", async function () {
      const price = ethers.parseEther("30");
      await expect(
        impactCredit.connect(donor).purchaseCredit(0, { value: price })
      )
        .to.emit(impactCredit, "CreditPurchased")
        .withArgs(0, donor.address, price);

      const credit = await impactCredit.getCreditInfo(0);
      expect(credit.status).to.equal(1); // Purchased
      expect(credit.purchaser).to.equal(donor.address);
    });

    it("Should reject insufficient payment", async function () {
      await expect(
        impactCredit.connect(donor).purchaseCredit(0, { value: ethers.parseEther("20") })
      ).to.be.revertedWith("Insufficient payment");
    });
  });

  describe("Verification", function () {
    beforeEach(async function () {
      await impactCredit.connect(issuer).createProgram(
        "Test Program",
        "Test Description",
        "Nepal",
        ethers.parseEther("30"),
        500
      );
      await impactCredit.connect(issuer).issueCredits(0, 100);
      await impactCredit.connect(donor).purchaseCredit(0, { value: ethers.parseEther("30") });
    });

    it("Should verify outcome when threshold met", async function () {
      const attendanceHash = ethers.id("attendance-data");
      const parentHash = ethers.id("parent-confirmation");
      const auditHash = ethers.id("audit-report");

      await verificationOracle.connect(verifier).submitVerification(
        0,
        attendanceHash,
        parentHash,
        auditHash,
        90 // 90% attendance
      );

      const credit = await impactCredit.getCreditInfo(0);
      expect(credit.status).to.equal(2); // Verified
      expect(credit.verified).to.be.true;
    });

    it("Should mark as failed when threshold not met", async function () {
      const attendanceHash = ethers.id("attendance-data");
      const parentHash = ethers.id("parent-confirmation");
      const auditHash = ethers.id("audit-report");

      await verificationOracle.connect(verifier).submitVerification(
        0,
        attendanceHash,
        parentHash,
        auditHash,
        75 // 75% attendance (below 85% threshold)
      );

      const credit = await impactCredit.getCreditInfo(0);
      expect(credit.status).to.equal(3); // Failed
    });
  });
});
