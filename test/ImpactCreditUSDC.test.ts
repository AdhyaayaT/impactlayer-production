import { expect } from "chai";
import { ethers } from "hardhat";
import { ImpactCreditUSDC, VerificationOracle, MockUSDC } from "../typechain-types";

describe("ImpactCreditUSDC", function () {
  let impactCredit: ImpactCreditUSDC;
  let verificationOracle: VerificationOracle;
  let mockUSDC: MockUSDC;
  let owner: any, issuer: any, donor: any, verifier: any;

  const PRICE = ethers.parseUnits("30", 6); // 30 USDC

  beforeEach(async function () {
    [owner, issuer, donor, verifier] = await ethers.getSigners();

    const MockUSDCFactory = await ethers.getContractFactory("MockUSDC");
    mockUSDC = await MockUSDCFactory.deploy();
    await mockUSDC.waitForDeployment();

    const ImpactCreditFactory = await ethers.getContractFactory("ImpactCreditUSDC");
    impactCredit = await ImpactCreditFactory.deploy(
      await mockUSDC.getAddress(),
      owner.address
    );
    await impactCredit.waitForDeployment();

    const OracleFactory = await ethers.getContractFactory("VerificationOracle");
    verificationOracle = await OracleFactory.deploy(
      await impactCredit.getAddress(),
      owner.address
    );
    await verificationOracle.waitForDeployment();

    // Authorize oracle as verifier on ImpactCreditUSDC
    await impactCredit.setVerifier(await verificationOracle.getAddress(), true);
    // Authorize verifier wallet as data provider on oracle
    await verificationOracle.setDataProvider(verifier.address, true);
    // Authorize issuer to create programs
    await impactCredit.setProgramCreator(issuer.address, true);

    // Fund donor with USDC
    await mockUSDC.mint(donor.address, ethers.parseUnits("10000", 6));
  });

  // ─────────────── Program creation ───────────────

  describe("Program Creation", function () {
    it("creates a program and emits event", async function () {
      const tx = await impactCredit.connect(issuer).createProgram(
        "Rural Education Continuity Program",
        "Supporting school attendance in rural Nepal",
        "Nepal",
        PRICE,
        500,
        90,
        0,
        0
      );
      await expect(tx)
        .to.emit(impactCredit, "ProgramCreated")
        .withArgs(0, "Rural Education Continuity Program", issuer.address);

      const program = await impactCredit.getProgram(0);
      expect(program.name).to.equal("Rural Education Continuity Program");
      expect(program.issuer).to.equal(issuer.address);
      expect(program.pricePerCredit).to.equal(PRICE);
      expect(program.attendanceThreshold).to.equal(90);
    });

    it("rejects zero price", async function () {
      await expect(
        impactCredit.connect(issuer).createProgram("X", "Y", "Z", 0, 100, 85, 0, 0)
      ).to.be.revertedWith("Price must be > 0");
    });

    it("rejects zero total credits", async function () {
      await expect(
        impactCredit.connect(issuer).createProgram("X", "Y", "Z", PRICE, 0, 85, 0, 0)
      ).to.be.revertedWith("Must have at least 1 credit");
    });

    it("rejects invalid threshold", async function () {
      await expect(
        impactCredit.connect(issuer).createProgram("X", "Y", "Z", PRICE, 100, 0, 0, 0)
      ).to.be.revertedWith("Invalid threshold");
      await expect(
        impactCredit.connect(issuer).createProgram("X", "Y", "Z", PRICE, 100, 101, 0, 0)
      ).to.be.revertedWith("Invalid threshold");
    });

    it("rejects unauthorized program creators", async function () {
      await expect(
        impactCredit.connect(donor).createProgram("X", "Y", "Z", PRICE, 100, 85, 0, 0)
      ).to.be.revertedWith("Not authorized to create programs");
    });
  });

  // ─────────────── Credit issuance ───────────────

  describe("Credit Issuance", function () {
    beforeEach(async function () {
      await impactCredit.connect(issuer).createProgram(
        "Test Program", "Desc", "Nepal", PRICE, 500, 85, 0, 0
      );
    });

    it("issues credits and tracks enrollment", async function () {
      await impactCredit.connect(issuer).issueCredits(0, ["PROG-0-STU-001", "PROG-0-STU-002"]);
      const program = await impactCredit.getProgram(0);
      expect(program.creditsIssued).to.equal(2);
      const credit = await impactCredit.getCreditInfo(0);
      expect(credit.studentId).to.equal("PROG-0-STU-001");
      expect(credit.status).to.equal(0); // Issued
    });

    it("prevents duplicate student credits (boolean sentinel fix)", async function () {
      // Token 0 is the first token — the old mapping sentinel was 0, causing false negative
      await impactCredit.connect(issuer).issueCredits(0, ["PROG-0-STU-001"]);
      await expect(
        impactCredit.connect(issuer).issueCredits(0, ["PROG-0-STU-001"])
      ).to.be.revertedWith("Student already has a credit");
    });

    it("rejects empty student IDs", async function () {
      await expect(
        impactCredit.connect(issuer).issueCredits(0, [""])
      ).to.be.revertedWith("Student ID cannot be empty");
    });
  });

  // ─────────────── Credit purchase ───────────────

  describe("Credit Purchase", function () {
    beforeEach(async function () {
      await impactCredit.connect(issuer).createProgram(
        "Test Program", "Desc", "Nepal", PRICE, 500, 85, 0, 0
      );
      await impactCredit.connect(issuer).issueCredits(0, ["PROG-0-STU-001"]);
      // Approve contract to spend donor's USDC
      await mockUSDC.connect(donor).approve(await impactCredit.getAddress(), PRICE);
    });

    it("purchases a credit and moves USDC to escrow", async function () {
      const contractBefore = await mockUSDC.balanceOf(await impactCredit.getAddress());
      await expect(impactCredit.connect(donor).purchaseCredit(0))
        .to.emit(impactCredit, "CreditPurchased")
        .withArgs(0, donor.address, PRICE);

      const credit = await impactCredit.getCreditInfo(0);
      expect(credit.status).to.equal(1); // Purchased
      expect(credit.purchaser).to.equal(donor.address);
      expect(await mockUSDC.balanceOf(await impactCredit.getAddress())).to.equal(
        contractBefore + PRICE
      );
    });

    it("rejects purchase without USDC approval", async function () {
      const [, , , , other] = await ethers.getSigners();
      await expect(
        impactCredit.connect(other).purchaseCredit(0)
      ).to.be.reverted;
    });

    it("rejects purchase of already-purchased credit", async function () {
      await impactCredit.connect(donor).purchaseCredit(0);
      const [, , , , other] = await ethers.getSigners();
      await mockUSDC.mint(other.address, PRICE);
      await mockUSDC.connect(other).approve(await impactCredit.getAddress(), PRICE);
      await expect(
        impactCredit.connect(other).purchaseCredit(0)
      ).to.be.revertedWith("Credit not available");
    });

    it("rejects purchases when paused", async function () {
      await impactCredit.connect(owner).pause();
      await expect(
        impactCredit.connect(donor).purchaseCredit(0)
      ).to.be.revertedWith("Pausable: paused");
    });
  });

  // ─────────────── Batch purchase ───────────────

  describe("Batch Purchase", function () {
    beforeEach(async function () {
      await impactCredit.connect(issuer).createProgram(
        "Test Program", "Desc", "Nepal", PRICE, 500, 85, 0, 0
      );
      await impactCredit.connect(issuer).issueCredits(0, [
        "PROG-0-STU-001", "PROG-0-STU-002", "PROG-0-STU-003"
      ]);
      const total = PRICE * 3n;
      await mockUSDC.connect(donor).approve(await impactCredit.getAddress(), total);
    });

    it("batch purchases multiple credits in one tx", async function () {
      await impactCredit.connect(donor).batchPurchaseCredits([0, 1, 2]);
      for (let i = 0; i < 3; i++) {
        const credit = await impactCredit.getCreditInfo(i);
        expect(credit.status).to.equal(1);
        expect(credit.purchaser).to.equal(donor.address);
      }
    });
  });

  // ─────────────── Verification & payment release ───────────────

  describe("Verification", function () {
    beforeEach(async function () {
      await impactCredit.connect(issuer).createProgram(
        "Test Program", "Desc", "Nepal", PRICE, 500, 85, 0, 0
      );
      await impactCredit.connect(issuer).issueCredits(0, ["PROG-0-STU-001"]);
      await mockUSDC.connect(donor).approve(await impactCredit.getAddress(), PRICE);
      await impactCredit.connect(donor).purchaseCredit(0);
    });

    it("verifies outcome and releases payment when threshold met (attendanceRate in tenths)", async function () {
      const issuerBefore = await mockUSDC.balanceOf(issuer.address);
      // 92.9% attendance → 929 tenths; threshold 85 → 850 tenths comparison → 929 >= 850 ✓
      await verificationOracle.connect(verifier).submitVerification(
        0,
        ethers.id("attendance"),
        ethers.id("parent"),
        ethers.id("audit"),
        929 // 92.9% in tenths
      );

      const credit = await impactCredit.getCreditInfo(0);
      expect(credit.status).to.equal(2); // Verified
      expect(credit.verified).to.be.true;
      expect(await mockUSDC.balanceOf(issuer.address)).to.equal(issuerBefore + PRICE);
    });

    it("marks failed and refunds donor when threshold not met", async function () {
      const donorBefore = await mockUSDC.balanceOf(donor.address);
      // 74.9% → 749 tenths; 749 < 850 (85% × 10) → fails
      await verificationOracle.connect(verifier).submitVerification(
        0,
        ethers.id("attendance"),
        ethers.id("parent"),
        ethers.id("audit"),
        749 // 74.9%
      );

      const credit = await impactCredit.getCreditInfo(0);
      expect(credit.status).to.equal(3); // Failed
      expect(await mockUSDC.balanceOf(donor.address)).to.equal(donorBefore + PRICE);
    });

    it("rejects verification from unauthorized provider", async function () {
      await expect(
        verificationOracle.connect(donor).submitVerification(
          0, ethers.id("a"), ethers.id("b"), ethers.id("c"), 900
        )
      ).to.be.revertedWith("Not authorized data provider");
    });

    it("rejects double verification", async function () {
      await verificationOracle.connect(verifier).submitVerification(
        0, ethers.id("a"), ethers.id("b"), ethers.id("c"), 900
      );
      await expect(
        verificationOracle.connect(verifier).submitVerification(
          0, ethers.id("a"), ethers.id("b"), ethers.id("c"), 900
        )
      ).to.be.revertedWith("Already verified");
    });
  });

  // ─────────────── Access control ───────────────

  describe("Access Control", function () {
    it("owner can pause and unpause", async function () {
      await impactCredit.connect(owner).pause();
      expect(await impactCredit.paused()).to.be.true;
      await impactCredit.connect(owner).unpause();
      expect(await impactCredit.paused()).to.be.false;
    });

    it("non-owner cannot pause", async function () {
      await expect(impactCredit.connect(donor).pause()).to.be.revertedWith("Ownable: caller is not the owner");
    });

    it("oracle owner cannot bypass data provider check", async function () {
      // The oracle owner is `owner` — but owner is NOT in authorizedDataProviders
      await expect(
        verificationOracle.connect(owner).submitVerification(
          0, ethers.id("a"), ethers.id("b"), ethers.id("c"), 900
        )
      ).to.be.revertedWith("Not authorized data provider");
    });
  });
});
