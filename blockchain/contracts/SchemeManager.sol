// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title SchemeManager
 * @notice Manages welfare schemes — creation, enrollment, and metadata
 * @dev Admin-only scheme creation with category-based restrictions
 */
contract SchemeManager is AccessControl, ReentrancyGuard {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");

    enum Category {
        FOOD,
        HEALTHCARE,
        EDUCATION,
        HOUSING,
        AGRICULTURE,
        ENERGY,
        GENERAL
    }

    struct Scheme {
        uint256 id;
        string name;
        string description;
        Category category;
        uint256 amountPerBeneficiary; // in wei
        uint256 totalBudget;
        uint256 allocatedAmount;
        uint256 spentAmount;
        uint256 expiryTimestamp;
        bool active;
        address creator;
        uint256 createdAt;
        uint256 beneficiaryCount;
    }

    uint256 public schemeCount;
    mapping(uint256 => Scheme) public schemes;
    mapping(uint256 => mapping(address => bool)) public schemeEnrollments;
    mapping(uint256 => address[]) public schemeBeneficiaries;

    event SchemeCreated(
        uint256 indexed schemeId,
        string name,
        Category category,
        uint256 amountPerBeneficiary,
        uint256 totalBudget,
        uint256 expiryTimestamp,
        address creator
    );

    event SchemeUpdated(uint256 indexed schemeId, bool active);
    event BeneficiaryEnrolled(uint256 indexed schemeId, address indexed beneficiary);
    event BeneficiaryRemoved(uint256 indexed schemeId, address indexed beneficiary);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
    }

    modifier schemeExists(uint256 _schemeId) {
        require(_schemeId > 0 && _schemeId <= schemeCount, "Scheme does not exist");
        _;
    }

    /**
     * @notice Create a new welfare scheme
     * @param _name Scheme name
     * @param _description Scheme description
     * @param _category Spending category restriction
     * @param _amountPerBeneficiary Amount each beneficiary receives (in wei)
     * @param _totalBudget Total budget for this scheme
     * @param _expiryTimestamp When funds expire and can be reclaimed
     */
    function createScheme(
        string calldata _name,
        string calldata _description,
        Category _category,
        uint256 _amountPerBeneficiary,
        uint256 _totalBudget,
        uint256 _expiryTimestamp
    ) external onlyRole(ADMIN_ROLE) returns (uint256) {
        require(bytes(_name).length > 0, "Name required");
        require(_amountPerBeneficiary > 0, "Amount must be > 0");
        require(_totalBudget >= _amountPerBeneficiary, "Budget too low");
        require(_expiryTimestamp > block.timestamp, "Expiry must be in future");

        schemeCount++;
        schemes[schemeCount] = Scheme({
            id: schemeCount,
            name: _name,
            description: _description,
            category: _category,
            amountPerBeneficiary: _amountPerBeneficiary,
            totalBudget: _totalBudget,
            allocatedAmount: 0,
            spentAmount: 0,
            expiryTimestamp: _expiryTimestamp,
            active: true,
            creator: msg.sender,
            createdAt: block.timestamp,
            beneficiaryCount: 0
        });

        emit SchemeCreated(
            schemeCount,
            _name,
            _category,
            _amountPerBeneficiary,
            _totalBudget,
            _expiryTimestamp,
            msg.sender
        );

        return schemeCount;
    }

    /**
     * @notice Toggle scheme active status
     */
    function setSchemeActive(uint256 _schemeId, bool _active)
        external
        onlyRole(ADMIN_ROLE)
        schemeExists(_schemeId)
    {
        schemes[_schemeId].active = _active;
        emit SchemeUpdated(_schemeId, _active);
    }

    /**
     * @notice Enroll a beneficiary in a scheme
     */
    function enrollBeneficiary(uint256 _schemeId, address _beneficiary)
        external
        onlyRole(ADMIN_ROLE)
        schemeExists(_schemeId)
    {
        require(schemes[_schemeId].active, "Scheme inactive");
        
        // If already enrolled, just return so we don't throw an RPC Error in the frontend allocation workflow
        if (schemeEnrollments[_schemeId][_beneficiary]) {
            return;
        }

        schemeEnrollments[_schemeId][_beneficiary] = true;
        schemeBeneficiaries[_schemeId].push(_beneficiary);
        schemes[_schemeId].beneficiaryCount++;

        emit BeneficiaryEnrolled(_schemeId, _beneficiary);
    }

    /**
     * @notice Remove beneficiary from scheme
     */
    function removeBeneficiary(uint256 _schemeId, address _beneficiary)
        external
        onlyRole(ADMIN_ROLE)
        schemeExists(_schemeId)
    {
        require(schemeEnrollments[_schemeId][_beneficiary], "Not enrolled");
        schemeEnrollments[_schemeId][_beneficiary] = false;
        schemes[_schemeId].beneficiaryCount--;
        emit BeneficiaryRemoved(_schemeId, _beneficiary);
    }

    /**
     * @notice Get scheme details
     */
    function getScheme(uint256 _schemeId)
        external
        view
        schemeExists(_schemeId)
        returns (Scheme memory)
    {
        return schemes[_schemeId];
    }

    /**
     * @notice Get all beneficiaries of a scheme
     */
    function getSchemeBeneficiaries(uint256 _schemeId)
        external
        view
        schemeExists(_schemeId)
        returns (address[] memory)
    {
        return schemeBeneficiaries[_schemeId];
    }

    /**
     * @notice Check if beneficiary is enrolled
     */
    function isEnrolled(uint256 _schemeId, address _beneficiary)
        external
        view
        returns (bool)
    {
        return schemeEnrollments[_schemeId][_beneficiary];
    }

    /**
     * @notice Update scheme allocated amount (called by Treasury)
     */
    function updateAllocated(uint256 _schemeId, uint256 _amount)
        external
        onlyRole(ADMIN_ROLE)
        schemeExists(_schemeId)
    {
        schemes[_schemeId].allocatedAmount += _amount;
    }

    /**
     * @notice Update scheme spent amount (called by Treasury)
     */
    function updateSpent(uint256 _schemeId, uint256 _amount)
        external
        onlyRole(ADMIN_ROLE)
        schemeExists(_schemeId)
    {
        schemes[_schemeId].spentAmount += _amount;
    }
}
