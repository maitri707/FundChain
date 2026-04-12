// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "./SchemeManager.sol";
import "./BeneficiaryRegistry.sol";
import "./MerchantRegistry.sol";

/**
 * @title Treasury
 * @notice Core contract — holds funds, enforces escrow, processes payments,
 *         manages multi-sig approvals, and handles fund reclamation
 */
contract Treasury is AccessControl, ReentrancyGuard, EIP712 {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant APPROVER_ROLE = keccak256("APPROVER_ROLE");

    enum Category {
        FOOD,
        HEALTHCARE,
        EDUCATION,
        HOUSING,
        AGRICULTURE,
        ENERGY,
        GENERAL
    }

    // Multi-sig approval
    struct PendingAllocation {
        uint256 schemeId;
        address[] beneficiaries;
        uint256 totalAmount;
        uint256 approvalsRequired;
        uint256 approvalCount;
        mapping(address => bool) hasApproved;
        bool executed;
        bool cancelled;
        uint256 createdAt;
    }

    // Transaction record
    struct Transaction {
        uint256 id;
        address from;
        address to;
        uint256 amount;
        Category category;
        uint256 schemeId;
        string txType; // "allocation", "payment", "claim", "reclaim"
        uint256 timestamp;
        string proofCID; // IPFS proof if applicable
    }

    SchemeManager public schemeManager;
    BeneficiaryRegistry public beneficiaryRegistry;
    MerchantRegistry public merchantRegistry;

    uint256 public totalDeposited;
    uint256 public totalAllocated;
    uint256 public totalSpent;
    uint256 public totalReclaimed;

    uint256 public pendingAllocationCount;
    mapping(uint256 => PendingAllocation) public pendingAllocations;

    uint256 public transactionCount;
    mapping(uint256 => Transaction) public transactions;

    // Multi-sig threshold (for large allocations)
    uint256 public multiSigThreshold; // amount above which multi-sig is required
    uint256 public requiredApprovals;

    // EIP-712 typed data for beneficiary payment authorizations
    bytes32 public constant PAYMENT_AUTHORIZATION_TYPEHASH = keccak256(
        "PaymentAuthorization(address beneficiary,address merchant,uint256 amount,uint256 allocationIndex,uint256 nonce,uint256 deadline)"
    );

    // Nonce per beneficiary to prevent signature replay
    mapping(address => uint256) public nonces;

    event FundsDeposited(address indexed depositor, uint256 amount);
    event FundsAllocated(
        uint256 indexed schemeId,
        address indexed beneficiary,
        uint256 amount,
        Category category
    );
    event PaymentProcessed(
        address indexed beneficiary,
        address indexed merchant,
        uint256 amount,
        Category category,
        uint256 schemeId
    );
    event MerchantPaid(address indexed merchant, uint256 amount);
    event FundsReclaimed(uint256 indexed schemeId, address indexed beneficiary, uint256 amount);
    event AllocationProposed(uint256 indexed proposalId, uint256 schemeId, uint256 totalAmount);
    event AllocationApproved(uint256 indexed proposalId, address indexed approver);
    event AllocationExecuted(uint256 indexed proposalId);

    constructor(
        address _schemeManager,
        address _beneficiaryRegistry,
        address _merchantRegistry
    ) EIP712("FundChain", "1") {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        _grantRole(APPROVER_ROLE, msg.sender);

        schemeManager = SchemeManager(_schemeManager);
        beneficiaryRegistry = BeneficiaryRegistry(_beneficiaryRegistry);
        merchantRegistry = MerchantRegistry(_merchantRegistry);

        multiSigThreshold = 1 ether;
        requiredApprovals = 2;
    }

    /**
     * @notice Deposit funds into the treasury
     */
    function depositFunds() external payable onlyRole(ADMIN_ROLE) {
        require(msg.value > 0, "Must deposit > 0");
        totalDeposited += msg.value;
        emit FundsDeposited(msg.sender, msg.value);
    }

    /**
     * @notice Allocate funds to a beneficiary for a scheme (direct if below threshold)
     */
    function allocateFunds(
        uint256 _schemeId,
        address _beneficiary
    ) external onlyRole(ADMIN_ROLE) nonReentrant {
        SchemeManager.Scheme memory scheme = schemeManager.getScheme(_schemeId);
        require(scheme.active, "Scheme inactive");
        require(block.timestamp < scheme.expiryTimestamp, "Scheme expired");
        require(
            schemeManager.isEnrolled(_schemeId, _beneficiary),
            "Beneficiary not enrolled"
        );

        uint256 amount = scheme.amountPerBeneficiary;
        require(
            scheme.allocatedAmount + amount <= scheme.totalBudget,
            "Exceeds scheme budget"
        );
        require(address(this).balance >= amount, "Insufficient treasury balance");

        // Check if multi-sig is needed
        if (amount >= multiSigThreshold) {
            revert("Amount exceeds threshold, use proposeAllocation");
        }

        _executeAllocation(_schemeId, _beneficiary, amount, scheme);
    }

    /**
     * @notice Batch allocate funds to multiple beneficiaries
     */
    function batchAllocate(
        uint256 _schemeId,
        address[] calldata _beneficiaries
    ) external onlyRole(ADMIN_ROLE) nonReentrant {
        SchemeManager.Scheme memory scheme = schemeManager.getScheme(_schemeId);
        require(scheme.active, "Scheme inactive");

        uint256 totalAmount = scheme.amountPerBeneficiary * _beneficiaries.length;

        // Check if multi-sig is needed
        if (totalAmount >= multiSigThreshold) {
            revert("Total exceeds threshold, use proposeAllocation");
        }

        require(address(this).balance >= totalAmount, "Insufficient treasury balance");

        for (uint256 i = 0; i < _beneficiaries.length; i++) {
            require(
                schemeManager.isEnrolled(_schemeId, _beneficiaries[i]),
                "Beneficiary not enrolled"
            );
            _executeAllocation(_schemeId, _beneficiaries[i], scheme.amountPerBeneficiary, scheme);
        }
    }

    /**
     * @notice Propose a large allocation (requires multi-sig approval)
     */
    function proposeAllocation(
        uint256 _schemeId,
        address[] calldata _beneficiaries
    ) external onlyRole(ADMIN_ROLE) returns (uint256) {
        SchemeManager.Scheme memory scheme = schemeManager.getScheme(_schemeId);
        uint256 totalAmount = scheme.amountPerBeneficiary * _beneficiaries.length;

        pendingAllocationCount++;
        PendingAllocation storage proposal = pendingAllocations[pendingAllocationCount];
        proposal.schemeId = _schemeId;
        proposal.beneficiaries = _beneficiaries;
        proposal.totalAmount = totalAmount;
        proposal.approvalsRequired = requiredApprovals;
        proposal.approvalCount = 0;
        proposal.executed = false;
        proposal.cancelled = false;
        proposal.createdAt = block.timestamp;

        emit AllocationProposed(pendingAllocationCount, _schemeId, totalAmount);
        return pendingAllocationCount;
    }

    /**
     * @notice Approve a pending allocation
     */
    function approveAllocation(uint256 _proposalId)
        external
        onlyRole(APPROVER_ROLE)
    {
        PendingAllocation storage proposal = pendingAllocations[_proposalId];
        require(!proposal.executed, "Already executed");
        require(!proposal.cancelled, "Cancelled");
        require(!proposal.hasApproved[msg.sender], "Already approved");

        proposal.hasApproved[msg.sender] = true;
        proposal.approvalCount++;

        emit AllocationApproved(_proposalId, msg.sender);

        // Auto-execute if enough approvals
        if (proposal.approvalCount >= proposal.approvalsRequired) {
            _executeProposal(_proposalId);
        }
    }

    /**
     * @notice Process a payment from beneficiary to merchant
     * @param _beneficiary Beneficiary address
     * @param _merchant Merchant address
     * @param _amount Payment amount
     * @param _allocationIndex Which allocation to spend from
     * @param _proofCID IPFS proof hash (optional)
     */
    function processPayment(
        address _beneficiary,
        address _merchant,
        uint256 _amount,
        uint256 _allocationIndex,
        string calldata _proofCID
    ) external nonReentrant {
        // Only beneficiary or admin can initiate payment
        require(
            msg.sender == _beneficiary || hasRole(ADMIN_ROLE, msg.sender),
            "Not authorized"
        );

        // Get allocation details to check category
        BeneficiaryRegistry.Allocation[] memory allocs = beneficiaryRegistry.getAllocations(_beneficiary);
        require(_allocationIndex < allocs.length, "Invalid allocation index");

        BeneficiaryRegistry.Allocation memory alloc = allocs[_allocationIndex];
        if (!alloc.active) {
            if (alloc.remaining == 0) revert("Allocation already exhausted");
            if (block.timestamp > alloc.expiryTimestamp) revert("Allocation expired");
            revert("Allocation deactivated");
        }
        require(alloc.remaining >= _amount, "Insufficient allocation");
        require(block.timestamp <= alloc.expiryTimestamp, "Allocation expired");

        // Convert category type for merchant check
        Category merchantCategory = Category(uint8(alloc.category));

        // Check merchant can accept this category
        require(
            merchantRegistry.canAcceptCategory(
                _merchant,
                MerchantRegistry.Category(uint8(merchantCategory))
            ),
            "Merchant cannot accept this category"
        );

        // Execute spending on beneficiary side
        beneficiaryRegistry.spendFunds(
            _beneficiary,
            _allocationIndex,
            _amount,
            BeneficiaryRegistry.Category(uint8(merchantCategory))
        );

        // Record payment on merchant side
        merchantRegistry.recordPayment(
            _merchant,
            _beneficiary,
            _amount,
            MerchantRegistry.Category(uint8(merchantCategory))
        );

        // Update scheme spending
        schemeManager.updateSpent(alloc.schemeId, _amount);

        totalSpent += _amount;

        // Record transaction
        _recordTransaction(
            _beneficiary,
            _merchant,
            _amount,
            merchantCategory,
            alloc.schemeId,
            "payment",
            _proofCID
        );

        emit PaymentProcessed(_beneficiary, _merchant, _amount, merchantCategory, alloc.schemeId);
    }

    /**
     * @notice Process a payment using an EIP-712 beneficiary signature as authorization.
     *         Anyone (merchant or admin) can call this once a valid signature + IPFS CID exist.
     * @param _beneficiary  Beneficiary who signed the authorization
     * @param _merchant     Approved merchant to receive funds
     * @param _amount       Amount to release (must be <= allocation remaining)
     * @param _allocationIndex  Index in beneficiary's full allocations array
     * @param _proofCID     IPFS CID of the uploaded bill — must be non-empty
     * @param _deadline     Unix timestamp after which signature is invalid
     * @param _signature    EIP-712 signature from beneficiary
     */
    function processPaymentWithSignature(
        address _beneficiary,
        address _merchant,
        uint256 _amount,
        uint256 _allocationIndex,
        string calldata _proofCID,
        uint256 _deadline,
        bytes calldata _signature
    ) external nonReentrant {
        // 1. Deadline check
        require(block.timestamp <= _deadline, "Authorization expired");

        // 2. CID must exist — proof of bill upload
        require(bytes(_proofCID).length > 0, "Proof CID required");

        // 3. Merchant must be whitelisted and active
        MerchantRegistry.Merchant memory merch = merchantRegistry.getMerchant(_merchant);
        require(merch.whitelisted && merch.active, "Merchant not whitelisted or inactive");

        // 4. Verify EIP-712 signature from beneficiary
        uint256 currentNonce = nonces[_beneficiary];
        bytes32 structHash = keccak256(abi.encode(
            PAYMENT_AUTHORIZATION_TYPEHASH,
            _beneficiary,
            _merchant,
            _amount,
            _allocationIndex,
            currentNonce,
            _deadline
        ));
        bytes32 digest = _hashTypedDataV4(structHash);
        address signer = ECDSA.recover(digest, _signature);
        require(signer == _beneficiary, "Invalid beneficiary signature");

        // 5. Consume nonce (prevents replay)
        nonces[_beneficiary] = currentNonce + 1;

        // 6. Validate allocation and process payment (same checks as processPayment)
        BeneficiaryRegistry.Allocation[] memory allocs = beneficiaryRegistry.getAllocations(_beneficiary);
        require(_allocationIndex < allocs.length, "Invalid allocation index");

        BeneficiaryRegistry.Allocation memory alloc = allocs[_allocationIndex];
        if (!alloc.active) {
            if (alloc.remaining == 0) revert("Allocation already exhausted");
            if (block.timestamp > alloc.expiryTimestamp) revert("Allocation expired");
            revert("Allocation deactivated");
        }
        require(alloc.remaining >= _amount, "Insufficient allocation");
        require(block.timestamp <= alloc.expiryTimestamp, "Allocation expired");

        Category merchantCategory = Category(uint8(alloc.category));

        require(
            merchantRegistry.canAcceptCategory(
                _merchant,
                MerchantRegistry.Category(uint8(merchantCategory))
            ),
            "Merchant cannot accept this category"
        );

        // 7. Execute
        beneficiaryRegistry.spendFunds(
            _beneficiary,
            _allocationIndex,
            _amount,
            BeneficiaryRegistry.Category(uint8(merchantCategory))
        );

        merchantRegistry.recordPayment(
            _merchant,
            _beneficiary,
            _amount,
            MerchantRegistry.Category(uint8(merchantCategory))
        );

        schemeManager.updateSpent(alloc.schemeId, _amount);
        totalSpent += _amount;

        _recordTransaction(
            _beneficiary,
            _merchant,
            _amount,
            merchantCategory,
            alloc.schemeId,
            "signed-payment",
            _proofCID
        );

        emit PaymentProcessed(_beneficiary, _merchant, _amount, merchantCategory, alloc.schemeId);
    }

    /**
     * @notice Merchant claims their pending funds
     */
    function claimMerchantFunds() external nonReentrant {
        uint256 pending = merchantRegistry.getPendingBalance(msg.sender);
        require(pending > 0, "No pending funds");
        require(address(this).balance >= pending, "Insufficient treasury balance");

        merchantRegistry.resetPendingBalance(msg.sender);

        (bool sent, ) = msg.sender.call{value: pending}("");
        require(sent, "Transfer failed");

        _recordTransaction(
            address(this),
            msg.sender,
            pending,
            Category.GENERAL,
            0,
            "claim",
            ""
        );

        emit MerchantPaid(msg.sender, pending);
    }

    /**
     * @notice Reclaim expired funds from a beneficiary back to treasury
     */
    function reclaimExpiredFunds(address _beneficiary)
        external
        onlyRole(ADMIN_ROLE)
        nonReentrant
    {
        uint256 reclaimable = beneficiaryRegistry.markExpiredAllocations(_beneficiary);

        if (reclaimable > 0) {
            totalReclaimed += reclaimable;
            totalAllocated -= reclaimable;

            _recordTransaction(
                _beneficiary,
                address(this),
                reclaimable,
                Category.GENERAL,
                0,
                "reclaim",
                ""
            );

            emit FundsReclaimed(0, _beneficiary, reclaimable);
        }
    }

    /**
     * @notice Update multi-sig settings
     */
    function updateMultiSigSettings(uint256 _threshold, uint256 _approvals)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        multiSigThreshold = _threshold;
        requiredApprovals = _approvals;
    }

    /**
     * @notice Get transaction details
     */
    function getTransaction(uint256 _id)
        external
        view
        returns (Transaction memory)
    {
        return transactions[_id];
    }

    /**
     * @notice Get treasury balance
     */
    function getBalance() external view returns (uint256) {
        return address(this).balance;
    }

    /**
     * @notice Get treasury stats
     */
    function getStats()
        external
        view
        returns (
            uint256 balance,
            uint256 deposited,
            uint256 allocated,
            uint256 spent,
            uint256 reclaimed,
            uint256 txCount
        )
    {
        return (
            address(this).balance,
            totalDeposited,
            totalAllocated,
            totalSpent,
            totalReclaimed,
            transactionCount
        );
    }

    // ==================== Internal Functions ====================

    function _executeAllocation(
        uint256 _schemeId,
        address _beneficiary,
        uint256 _amount,
        SchemeManager.Scheme memory _scheme
    ) internal {
        // Allocate in beneficiary registry
        beneficiaryRegistry.allocateFunds(
            _beneficiary,
            _schemeId,
            _amount,
            BeneficiaryRegistry.Category(uint8(_scheme.category)),
            _scheme.expiryTimestamp
        );

        // Update scheme stats
        schemeManager.updateAllocated(_schemeId, _amount);

        totalAllocated += _amount;

        // Record transaction
        _recordTransaction(
            address(this),
            _beneficiary,
            _amount,
            Category(uint8(_scheme.category)),
            _schemeId,
            "allocation",
            ""
        );

        emit FundsAllocated(
            _schemeId,
            _beneficiary,
            _amount,
            Category(uint8(_scheme.category))
        );
    }

    function _executeProposal(uint256 _proposalId) internal {
        PendingAllocation storage proposal = pendingAllocations[_proposalId];
        require(!proposal.executed, "Already executed");
        require(address(this).balance >= proposal.totalAmount, "Insufficient balance");

        SchemeManager.Scheme memory scheme = schemeManager.getScheme(proposal.schemeId);

        for (uint256 i = 0; i < proposal.beneficiaries.length; i++) {
            _executeAllocation(
                proposal.schemeId,
                proposal.beneficiaries[i],
                scheme.amountPerBeneficiary,
                scheme
            );
        }

        proposal.executed = true;
        emit AllocationExecuted(_proposalId);
    }

    function _recordTransaction(
        address _from,
        address _to,
        uint256 _amount,
        Category _category,
        uint256 _schemeId,
        string memory _txType,
        string memory _proofCID
    ) internal {
        transactionCount++;
        transactions[transactionCount] = Transaction({
            id: transactionCount,
            from: _from,
            to: _to,
            amount: _amount,
            category: _category,
            schemeId: _schemeId,
            txType: _txType,
            timestamp: block.timestamp,
            proofCID: _proofCID
        });
    }

    // Allow contract to receive ETH
    receive() external payable {
        totalDeposited += msg.value;
        emit FundsDeposited(msg.sender, msg.value);
    }
}
