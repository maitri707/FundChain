// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title BeneficiaryRegistry
 * @notice Manages beneficiary registration, identity verification, and fund balances
 */
contract BeneficiaryRegistry is AccessControl, ReentrancyGuard {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant TREASURY_ROLE = keccak256("TREASURY_ROLE");

    enum Category {
        FOOD,
        HEALTHCARE,
        EDUCATION,
        HOUSING,
        AGRICULTURE,
        ENERGY,
        GENERAL
    }

    struct Beneficiary {
        address wallet;
        string name;
        string idHash; // hash of govt ID for privacy
        bool verified;
        bool active;
        uint256 registeredAt;
        uint256 totalReceived;
        uint256 totalSpent;
    }

    struct Allocation {
        uint256 schemeId;
        uint256 amount;
        uint256 remaining;
        Category category;
        uint256 expiryTimestamp;
        bool active;
        uint256 allocatedAt;
    }

    // Beneficiary address => Beneficiary data
    mapping(address => Beneficiary) public beneficiaries;
    // Beneficiary address => list of allocations
    mapping(address => Allocation[]) public allocations;
    // Track all registered beneficiary addresses
    address[] public beneficiaryList;
    // Spending tracking: beneficiary => category => total spent
    mapping(address => mapping(Category => uint256)) public categorySpending;

    uint256 public beneficiaryCount;

    event BeneficiaryRegistered(address indexed wallet, string name, string idHash);
    event BeneficiaryVerified(address indexed wallet);
    event BeneficiaryDeactivated(address indexed wallet);
    event FundsAllocated(
        address indexed beneficiary,
        uint256 schemeId,
        uint256 amount,
        Category category,
        uint256 expiryTimestamp
    );
    event FundsSpent(
        address indexed beneficiary,
        uint256 allocationIndex,
        uint256 amount,
        Category category
    );

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
    }

    modifier onlyRegistered(address _beneficiary) {
        require(beneficiaries[_beneficiary].wallet != address(0), "Not registered");
        _;
    }

    /**
     * @notice Register a new beneficiary
     * @param _wallet Beneficiary wallet address
     * @param _name Beneficiary name
     * @param _idHash Hash of government ID
     */
    function registerBeneficiary(
        address _wallet,
        string calldata _name,
        string calldata _idHash
    ) external onlyRole(ADMIN_ROLE) {
        require(_wallet != address(0), "Invalid address");
        require(bytes(_name).length > 0, "Name required");
        
        // If already registered, return silently to prevent RPC gas errors on duplicate clicks
        if (beneficiaries[_wallet].wallet != address(0)) {
            return;
        }

        beneficiaries[_wallet] = Beneficiary({
            wallet: _wallet,
            name: _name,
            idHash: _idHash,
            verified: false,
            active: true,
            registeredAt: block.timestamp,
            totalReceived: 0,
            totalSpent: 0
        });

        beneficiaryList.push(_wallet);
        beneficiaryCount++;

        emit BeneficiaryRegistered(_wallet, _name, _idHash);
    }

    /**
     * @notice Verify a beneficiary's identity
     */
    function verifyBeneficiary(address _wallet)
        external
        onlyRole(ADMIN_ROLE)
        onlyRegistered(_wallet)
    {
        beneficiaries[_wallet].verified = true;
        emit BeneficiaryVerified(_wallet);
    }

    /**
     * @notice Deactivate a beneficiary
     */
    function deactivateBeneficiary(address _wallet)
        external
        onlyRole(ADMIN_ROLE)
        onlyRegistered(_wallet)
    {
        beneficiaries[_wallet].active = false;
        emit BeneficiaryDeactivated(_wallet);
    }

    /**
     * @notice Allocate funds to a beneficiary (called by Treasury)
     */
    function allocateFunds(
        address _beneficiary,
        uint256 _schemeId,
        uint256 _amount,
        Category _category,
        uint256 _expiryTimestamp
    ) external onlyRole(TREASURY_ROLE) onlyRegistered(_beneficiary) {
        require(beneficiaries[_beneficiary].active, "Beneficiary inactive");
        require(beneficiaries[_beneficiary].verified, "Beneficiary not verified");

        allocations[_beneficiary].push(Allocation({
            schemeId: _schemeId,
            amount: _amount,
            remaining: _amount,
            category: _category,
            expiryTimestamp: _expiryTimestamp,
            active: true,
            allocatedAt: block.timestamp
        }));

        beneficiaries[_beneficiary].totalReceived += _amount;

        emit FundsAllocated(_beneficiary, _schemeId, _amount, _category, _expiryTimestamp);
    }

    /**
     * @notice Spend funds from an allocation (called by Treasury during payment)
     * @return remaining amount in the allocation after spending
     */
    function spendFunds(
        address _beneficiary,
        uint256 _allocationIndex,
        uint256 _amount,
        Category _category
    ) external onlyRole(TREASURY_ROLE) returns (uint256) {
        require(_allocationIndex < allocations[_beneficiary].length, "Invalid allocation");

        Allocation storage alloc = allocations[_beneficiary][_allocationIndex];
        require(alloc.active, "Allocation inactive");
        require(alloc.remaining >= _amount, "Insufficient allocation");
        require(alloc.category == _category || alloc.category == Category.GENERAL, "Category mismatch");
        require(block.timestamp <= alloc.expiryTimestamp, "Allocation expired");

        alloc.remaining -= _amount;
        beneficiaries[_beneficiary].totalSpent += _amount;
        categorySpending[_beneficiary][_category] += _amount;

        if (alloc.remaining == 0) {
            alloc.active = false;
        }

        emit FundsSpent(_beneficiary, _allocationIndex, _amount, _category);
        return alloc.remaining;
    }

    /**
     * @notice Get all allocations for a beneficiary
     */
    function getAllocations(address _beneficiary)
        external
        view
        returns (Allocation[] memory)
    {
        return allocations[_beneficiary];
    }

    /**
     * @notice Get active (non-expired, with remaining balance) allocations
     */
    function getActiveAllocations(address _beneficiary)
        external
        view
        returns (Allocation[] memory)
    {
        Allocation[] memory allAllocs = allocations[_beneficiary];
        uint256 activeCount = 0;

        // Count active allocations
        for (uint256 i = 0; i < allAllocs.length; i++) {
            if (allAllocs[i].active && allAllocs[i].remaining > 0 && block.timestamp <= allAllocs[i].expiryTimestamp) {
                activeCount++;
            }
        }

        // Build result array
        Allocation[] memory result = new Allocation[](activeCount);
        uint256 j = 0;
        for (uint256 i = 0; i < allAllocs.length; i++) {
            if (allAllocs[i].active && allAllocs[i].remaining > 0 && block.timestamp <= allAllocs[i].expiryTimestamp) {
                result[j] = allAllocs[i];
                j++;
            }
        }

        return result;
    }

    /**
     * @notice Get beneficiary info
     */
    function getBeneficiary(address _wallet)
        external
        view
        returns (Beneficiary memory)
    {
        return beneficiaries[_wallet];
    }

    /**
     * @notice Get total available balance for a beneficiary
     */
    function getAvailableBalance(address _beneficiary)
        external
        view
        returns (uint256)
    {
        uint256 total = 0;
        Allocation[] memory allocs = allocations[_beneficiary];
        for (uint256 i = 0; i < allocs.length; i++) {
            if (allocs[i].active && allocs[i].remaining > 0 && block.timestamp <= allocs[i].expiryTimestamp) {
                total += allocs[i].remaining;
            }
        }
        return total;
    }

    /**
     * @notice Get all beneficiary addresses
     */
    function getAllBeneficiaries() external view returns (address[] memory) {
        return beneficiaryList;
    }

    /**
     * @notice Mark expired allocations and return reclaimable amount
     */
    function markExpiredAllocations(address _beneficiary)
        external
        onlyRole(TREASURY_ROLE)
        returns (uint256 reclaimable)
    {
        Allocation[] storage allocs = allocations[_beneficiary];
        for (uint256 i = 0; i < allocs.length; i++) {
            if (allocs[i].active && block.timestamp > allocs[i].expiryTimestamp && allocs[i].remaining > 0) {
                reclaimable += allocs[i].remaining;
                allocs[i].remaining = 0;
                allocs[i].active = false;
            }
        }
        return reclaimable;
    }
}
