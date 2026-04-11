const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("FundChain", function () {
  let schemeManager, beneficiaryRegistry, merchantRegistry, treasury;
  let admin, approver2, beneficiary1, beneficiary2, merchant1;

  const ADMIN_ROLE = ethers.keccak256(ethers.toUtf8Bytes("ADMIN_ROLE"));
  const TREASURY_ROLE = ethers.keccak256(ethers.toUtf8Bytes("TREASURY_ROLE"));
  const APPROVER_ROLE = ethers.keccak256(ethers.toUtf8Bytes("APPROVER_ROLE"));

  // Categories
  const FOOD = 0;
  const HEALTHCARE = 1;
  const EDUCATION = 2;
  const GENERAL = 6;

  beforeEach(async function () {
    [admin, approver2, beneficiary1, beneficiary2, merchant1] = await ethers.getSigners();

    const SchemeManager = await ethers.getContractFactory("SchemeManager");
    schemeManager = await SchemeManager.deploy();
    await schemeManager.waitForDeployment();

    const BeneficiaryRegistry = await ethers.getContractFactory("BeneficiaryRegistry");
    beneficiaryRegistry = await BeneficiaryRegistry.deploy();
    await beneficiaryRegistry.waitForDeployment();

    const MerchantRegistry = await ethers.getContractFactory("MerchantRegistry");
    merchantRegistry = await MerchantRegistry.deploy();
    await merchantRegistry.waitForDeployment();

    const Treasury = await ethers.getContractFactory("Treasury");
    treasury = await Treasury.deploy(
      await schemeManager.getAddress(),
      await beneficiaryRegistry.getAddress(),
      await merchantRegistry.getAddress()
    );
    await treasury.waitForDeployment();

    // Setup roles
    const treasuryAddr = await treasury.getAddress();
    await beneficiaryRegistry.grantRole(TREASURY_ROLE, treasuryAddr);
    await merchantRegistry.grantRole(TREASURY_ROLE, treasuryAddr);
    await schemeManager.grantRole(ADMIN_ROLE, treasuryAddr);
    await treasury.grantRole(APPROVER_ROLE, approver2.address);
  });

  describe("SchemeManager", function () {
    it("should create a scheme", async function () {
      const expiry = Math.floor(Date.now() / 1000) + 86400 * 30;
      await schemeManager.createScheme(
        "Food Subsidy",
        "Monthly food subsidy for BPL families",
        FOOD,
        ethers.parseEther("0.1"),
        ethers.parseEther("10"),
        expiry
      );

      const scheme = await schemeManager.getScheme(1);
      expect(scheme.name).to.equal("Food Subsidy");
      expect(scheme.category).to.equal(FOOD);
      expect(scheme.active).to.equal(true);
    });

    it("should enroll beneficiary in scheme", async function () {
      const expiry = Math.floor(Date.now() / 1000) + 86400 * 30;
      await schemeManager.createScheme("Test", "Test", FOOD, ethers.parseEther("0.1"), ethers.parseEther("10"), expiry);
      await schemeManager.enrollBeneficiary(1, beneficiary1.address);
      expect(await schemeManager.isEnrolled(1, beneficiary1.address)).to.be.true;
    });

    it("should reject duplicate enrollment", async function () {
      const expiry = Math.floor(Date.now() / 1000) + 86400 * 30;
      await schemeManager.createScheme("Test", "Test", FOOD, ethers.parseEther("0.1"), ethers.parseEther("10"), expiry);
      await schemeManager.enrollBeneficiary(1, beneficiary1.address);
      await expect(
        schemeManager.enrollBeneficiary(1, beneficiary1.address)
      ).to.be.revertedWith("Already enrolled");
    });
  });

  describe("BeneficiaryRegistry", function () {
    it("should register and verify a beneficiary", async function () {
      await beneficiaryRegistry.registerBeneficiary(
        beneficiary1.address,
        "John Doe",
        "ID_HASH_123"
      );

      let info = await beneficiaryRegistry.getBeneficiary(beneficiary1.address);
      expect(info.name).to.equal("John Doe");
      expect(info.verified).to.equal(false);

      await beneficiaryRegistry.verifyBeneficiary(beneficiary1.address);
      info = await beneficiaryRegistry.getBeneficiary(beneficiary1.address);
      expect(info.verified).to.equal(true);
    });

    it("should reject duplicate registration", async function () {
      await beneficiaryRegistry.registerBeneficiary(beneficiary1.address, "John", "HASH");
      await expect(
        beneficiaryRegistry.registerBeneficiary(beneficiary1.address, "John", "HASH")
      ).to.be.revertedWith("Already registered");
    });
  });

  describe("MerchantRegistry", function () {
    it("should register, whitelist, and set categories", async function () {
      await merchantRegistry.registerMerchant(
        merchant1.address,
        "Fresh Mart",
        "Grocery Store",
        "Mumbai"
      );

      let info = await merchantRegistry.getMerchant(merchant1.address);
      expect(info.name).to.equal("Fresh Mart");
      expect(info.whitelisted).to.equal(false);

      await merchantRegistry.whitelistMerchant(merchant1.address);
      await merchantRegistry.setMerchantCategory(merchant1.address, FOOD, true);

      info = await merchantRegistry.getMerchant(merchant1.address);
      expect(info.whitelisted).to.equal(true);
      expect(await merchantRegistry.canAcceptCategory(merchant1.address, FOOD)).to.be.true;
      expect(await merchantRegistry.canAcceptCategory(merchant1.address, HEALTHCARE)).to.be.true;
    });
  });

  describe("Treasury", function () {
    let schemeId;

    beforeEach(async function () {
      const expiry = Math.floor(Date.now() / 1000) + 86400 * 30;

      await schemeManager.createScheme(
        "Food Subsidy",
        "Monthly food subsidy",
        FOOD,
        ethers.parseEther("0.1"),
        ethers.parseEther("10"),
        expiry
      );
      schemeId = 1;

      await schemeManager.enrollBeneficiary(schemeId, beneficiary1.address);

      await beneficiaryRegistry.registerBeneficiary(beneficiary1.address, "John Doe", "HASH");
      await beneficiaryRegistry.verifyBeneficiary(beneficiary1.address);

      await merchantRegistry.registerMerchant(merchant1.address, "Fresh Mart", "Grocery", "Mumbai");
      await merchantRegistry.whitelistMerchant(merchant1.address);
      await merchantRegistry.setMerchantCategory(merchant1.address, FOOD, true);

      await treasury.depositFunds({ value: ethers.parseEther("5") });
    });

    it("should have correct treasury balance", async function () {
      expect(await treasury.getBalance()).to.equal(ethers.parseEther("5"));
    });

    it("should allocate funds to beneficiary", async function () {
      await treasury.allocateFunds(schemeId, beneficiary1.address);

      const balance = await beneficiaryRegistry.getAvailableBalance(beneficiary1.address);
      expect(balance).to.equal(ethers.parseEther("0.1"));

      const stats = await treasury.getStats();
      expect(stats.allocated).to.equal(ethers.parseEther("0.1"));
    });

    it("should process payment from beneficiary to merchant", async function () {
      await treasury.allocateFunds(schemeId, beneficiary1.address);

      const paymentAmount = ethers.parseEther("0.05");
      await treasury.processPayment(
        beneficiary1.address,
        merchant1.address,
        paymentAmount,
        0,
        ""
      );

      const balance = await beneficiaryRegistry.getAvailableBalance(beneficiary1.address);
      expect(balance).to.equal(ethers.parseEther("0.05"));

      const pending = await merchantRegistry.getPendingBalance(merchant1.address);
      expect(pending).to.equal(paymentAmount);
    });

    it("should allow merchant to claim funds", async function () {
      await treasury.allocateFunds(schemeId, beneficiary1.address);
      await treasury.processPayment(
        beneficiary1.address,
        merchant1.address,
        ethers.parseEther("0.05"),
        0,
        ""
      );

      const merchantBalanceBefore = await ethers.provider.getBalance(merchant1.address);
      await treasury.connect(merchant1).claimMerchantFunds();
      const merchantBalanceAfter = await ethers.provider.getBalance(merchant1.address);

      expect(merchantBalanceAfter).to.be.greaterThan(merchantBalanceBefore);
    });

    it("should reject payment with wrong category", async function () {
      await treasury.allocateFunds(schemeId, beneficiary1.address);

      const [, , , , , healthcareMerch] = await ethers.getSigners();
      await merchantRegistry.registerMerchant(healthcareMerch.address, "HealthCo", "Hospital", "Delhi");
      await merchantRegistry.whitelistMerchant(healthcareMerch.address);
      await merchantRegistry.setMerchantCategory(healthcareMerch.address, GENERAL, false);
      await merchantRegistry.setMerchantCategory(healthcareMerch.address, HEALTHCARE, true);

      await expect(
        treasury.processPayment(
          beneficiary1.address,
          healthcareMerch.address,
          ethers.parseEther("0.05"),
          0,
          ""
        )
      ).to.be.revertedWith("Merchant cannot accept this category");
    });

    it("should track transaction history", async function () {
      await treasury.allocateFunds(schemeId, beneficiary1.address);

      const txCount = await treasury.transactionCount();
      expect(txCount).to.equal(1);

      const tx = await treasury.getTransaction(1);
      expect(tx.to).to.equal(beneficiary1.address);
      expect(tx.txType).to.equal("allocation");
    });

    it("should handle multi-sig for large allocations", async function () {
      await treasury.updateMultiSigSettings(ethers.parseEther("0.01"), 2);

      await treasury.proposeAllocation(schemeId, [beneficiary1.address]);

      await treasury.approveAllocation(1);

      const proposal = await treasury.pendingAllocations(1);
      expect(proposal.executed).to.be.false;

      await treasury.connect(approver2).approveAllocation(1);

      const balance = await beneficiaryRegistry.getAvailableBalance(beneficiary1.address);
      expect(balance).to.equal(ethers.parseEther("0.1"));
    });
  });

  describe("End-to-End Flow", function () {
    it("should complete full welfare distribution cycle", async function () {
      const expiry = Math.floor(Date.now() / 1000) + 86400 * 30;

      // 1. Admin creates scheme
      await schemeManager.createScheme(
        "Education Grant",
        "School supplies fund",
        EDUCATION,
        ethers.parseEther("0.2"),
        ethers.parseEther("20"),
        expiry
      );

      // 2. Register beneficiary
      await beneficiaryRegistry.registerBeneficiary(beneficiary1.address, "Alice", "ALICE_ID");
      await beneficiaryRegistry.verifyBeneficiary(beneficiary1.address);
      await schemeManager.enrollBeneficiary(1, beneficiary1.address);

      // 3. Register merchant
      await merchantRegistry.registerMerchant(merchant1.address, "BookStore", "Books", "Delhi");
      await merchantRegistry.whitelistMerchant(merchant1.address);
      await merchantRegistry.setMerchantCategory(merchant1.address, EDUCATION, true);

      // 4. Deposit funds
      await treasury.depositFunds({ value: ethers.parseEther("10") });

      // 5. Allocate
      await treasury.allocateFunds(1, beneficiary1.address);
      let balance = await beneficiaryRegistry.getAvailableBalance(beneficiary1.address);
      expect(balance).to.equal(ethers.parseEther("0.2"));

      // 6. Spend
      await treasury.processPayment(
        beneficiary1.address,
        merchant1.address,
        ethers.parseEther("0.15"),
        0,
        "QmTestProofCID123"
      );

      // 7. Verify
      balance = await beneficiaryRegistry.getAvailableBalance(beneficiary1.address);
      expect(balance).to.equal(ethers.parseEther("0.05"));

      const merchantInfo = await merchantRegistry.getMerchant(merchant1.address);
      expect(merchantInfo.totalEarned).to.equal(ethers.parseEther("0.15"));
      expect(merchantInfo.transactionCount).to.equal(1);
      expect(merchantInfo.reputationScore).to.equal(100);

      // 8. Merchant claims
      const balBefore = await ethers.provider.getBalance(merchant1.address);
      await treasury.connect(merchant1).claimMerchantFunds();
      const balAfter = await ethers.provider.getBalance(merchant1.address);
      expect(balAfter).to.be.greaterThan(balBefore);

      // 9. Transaction history
      const txCount = await treasury.transactionCount();
      expect(txCount).to.equal(3);

      console.log("✅ Full cycle completed successfully!");
    });
  });
});
