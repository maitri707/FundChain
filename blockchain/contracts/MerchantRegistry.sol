// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title MerchantRegistry
 * @notice Manages merchant registration, whitelisting, category mapping, and reputation
 */
contract MerchantRegistry is AccessControl, ReentrancyGuard {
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

    struct Merchant {
        address wallet;
        string name;
        string businessType;
        string location;
        bool whitelisted;
        bool active;
        uint256 registeredAt;
        uint256 totalEarned;
        uint256 totalClaimed;
        uint256 pendingBalance;
        uint256 transactionCount;
        uint256 successfulTransactions;
        uint256 reputationScore; // 0-100
    }

    // Merchant address => Merchant data
    mapping(address => Merchant) public merchants;
    // Merchant address => allowed categories
    mapping(address => mapping(Category => bool)) public merchantCategories;
    // Merchant address => list of proof CIDs (IPFS)
    mapping(address => string[]) public merchantProofs;
    // All registered merchant addresses
    address[] public merchantList;

    uint256 public merchantCount;

    event MerchantRegistered(address indexed wallet, string name, string businessType);
    event MerchantWhitelisted(address indexed wallet);
    event MerchantDeactivated(address indexed wallet);
    event CategoryAssigned(address indexed wallet, Category category);
    event PaymentReceived(address indexed merchant, address indexed beneficiary, uint256 amount, Category category);
    event FundsClaimed(address indexed merchant, uint256 amount);
    event ProofSubmitted(address indexed merchant, string proofCID);
    event ReputationUpdated(address indexed merchant, uint256 newScore);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
    }

    modifier onlyRegistered(address _merchant) {
        require(merchants[_merchant].wallet != address(0), "Merchant not registered");
        _;
    }

    modifier onlyWhitelisted(address _merchant) {
        require(merchants[_merchant].whitelisted, "Merchant not whitelisted");
        require(merchants[_merchant].active, "Merchant not active");
        _;
    }

    /**
     * @notice Register a new merchant
     */
    function registerMerchant(
        address _wallet,
        string calldata _name,
        string calldata _businessType,
        string calldata _location
    ) external onlyRole(ADMIN_ROLE) {
        require(_wallet != address(0), "Invalid address");
        require(merchants[_wallet].wallet == address(0), "Already registered");

        merchants[_wallet] = Merchant({
            wallet: _wallet,
            name: _name,
            businessType: _businessType,
            location: _location,
            whitelisted: false,
            active: true,
            registeredAt: block.timestamp,
            totalEarned: 0,
            totalClaimed: 0,
            pendingBalance: 0,
            transactionCount: 0,
            successfulTransactions: 0,
            reputationScore: 50 // start at neutral
        });

        merchantList.push(_wallet);
        merchantCount++;

        emit MerchantRegistered(_wallet, _name, _businessType);
    }

    /**
     * @notice Whitelist a merchant to accept welfare payments
     */
    function whitelistMerchant(address _wallet)
        external
        onlyRole(ADMIN_ROLE)
        onlyRegistered(_wallet)
    {
        merchants[_wallet].whitelisted = true;
        // Default to GENERAL so newly whitelisted merchants can accept payments immediately.
        merchantCategories[_wallet][Category.GENERAL] = true;
        emit MerchantWhitelisted(_wallet);
    }

    /**
     * @notice Deactivate a merchant
     */
    function deactivateMerchant(address _wallet)
        external
        onlyRole(ADMIN_ROLE)
        onlyRegistered(_wallet)
    {
        merchants[_wallet].active = false;
        emit MerchantDeactivated(_wallet);
    }

    /**
     * @notice Assign allowed categories to a merchant
     */
    function setMerchantCategory(address _wallet, Category _category, bool _allowed)
        external
        onlyRole(ADMIN_ROLE)
        onlyRegistered(_wallet)
    {
        merchantCategories[_wallet][_category] = _allowed;
        if (_allowed) {
            emit CategoryAssigned(_wallet, _category);
        }
    }

    /**
     * @notice Check if merchant can accept payment for a category
     */
    function canAcceptCategory(address _merchant, Category _category)
        external
        view
        returns (bool)
    {
        return merchants[_merchant].whitelisted &&
               merchants[_merchant].active &&
               (merchantCategories[_merchant][_category] || merchantCategories[_merchant][Category.GENERAL]);
    }

    /**
     * @notice Record a payment to a merchant (called by Treasury)
     */
    function recordPayment(
        address _merchant,
        address _beneficiary,
        uint256 _amount,
        Category _category
    ) external onlyRole(TREASURY_ROLE) onlyWhitelisted(_merchant) {
        require(
            merchantCategories[_merchant][_category] || merchantCategories[_merchant][Category.GENERAL],
            "Category not allowed"
        );

        merchants[_merchant].totalEarned += _amount;
        merchants[_merchant].pendingBalance += _amount;
        merchants[_merchant].transactionCount++;
        merchants[_merchant].successfulTransactions++;

        // Update reputation (simple algorithm)
        _updateReputation(_merchant);

        emit PaymentReceived(_merchant, _beneficiary, _amount, _category);
    }

    /**
     * @notice Merchant claims their pending balance
     */
    function claimFunds() external onlyWhitelisted(msg.sender) nonReentrant {
        uint256 amount = merchants[msg.sender].pendingBalance;
        require(amount > 0, "No funds to claim");

        merchants[msg.sender].pendingBalance = 0;
        merchants[msg.sender].totalClaimed += amount;

        // The actual ETH transfer happens in Treasury
        emit FundsClaimed(msg.sender, amount);
    }

    /**
     * @notice Submit proof of service (IPFS CID)
     */
    function submitProof(string calldata _proofCID)
        external
        onlyWhitelisted(msg.sender)
    {
        require(bytes(_proofCID).length > 0, "Empty proof");
        merchantProofs[msg.sender].push(_proofCID);
        emit ProofSubmitted(msg.sender, _proofCID);
    }

    /**
     * @notice Get merchant info
     */
    function getMerchant(address _wallet)
        external
        view
        returns (Merchant memory)
    {
        return merchants[_wallet];
    }

    /**
     * @notice Get all merchant addresses
     */
    function getAllMerchants() external view returns (address[] memory) {
        return merchantList;
    }

    /**
     * @notice Get merchant proofs
     */
    function getMerchantProofs(address _wallet)
        external
        view
        returns (string[] memory)
    {
        return merchantProofs[_wallet];
    }

    /**
     * @notice Get pending claimable amount for a merchant
     */
    function getPendingBalance(address _merchant) external view returns (uint256) {
        return merchants[_merchant].pendingBalance;
    }

    /**
     * @notice Reset pending balance after Treasury pays out
     */
    function resetPendingBalance(address _merchant)
        external
        onlyRole(TREASURY_ROLE)
    {
        merchants[_merchant].pendingBalance = 0;
    }

    /**
     * @dev Update merchant reputation based on transaction success rate
     */
    function _updateReputation(address _merchant) internal {
        Merchant storage m = merchants[_merchant];
        if (m.transactionCount > 0) {
            m.reputationScore = (m.successfulTransactions * 100) / m.transactionCount;
        }
        emit ReputationUpdated(_merchant, m.reputationScore);
    }
}
