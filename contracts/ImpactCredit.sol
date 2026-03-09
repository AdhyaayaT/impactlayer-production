// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title ImpactCredit
 * @dev ERC721 token representing School Attendance Impact Credits (SAIC)
 * Each token represents 1 child maintaining ≥85% verified school attendance for one academic term
 */
contract ImpactCredit is ERC721, Ownable, ReentrancyGuard {
    enum CreditStatus {
        Issued,      // Credit issued but not yet purchased
        Purchased,   // Credit purchased, funds in escrow
        Verified,    // Outcome verified, payment released
        Failed       // Outcome not achieved, refund initiated
    }

    struct CreditInfo {
        uint256 programId;
        string programName;
        string location;
        uint256 price;          // Price in wei (or smallest unit of stablecoin)
        CreditStatus status;
        uint256 purchaseTime;
        address purchaser;
        bool verified;
        uint256 verificationTime;
    }

    struct Program {
        uint256 id;
        string name;
        string description;
        string location;
        address issuer;         // NGO or program operator address
        uint256 pricePerCredit;
        uint256 totalCredits;
        uint256 creditsIssued;
        uint256 creditsPurchased;
        uint256 creditsVerified;
        bool active;
    }

    uint256 private _tokenIdCounter;
    uint256 private _programIdCounter;

    mapping(uint256 => CreditInfo) public credits;
    mapping(uint256 => Program) public programs;
    mapping(address => bool) public authorizedVerifiers;
    mapping(uint256 => uint256[]) public programCredits; // programId => tokenIds

    event CreditIssued(uint256 indexed tokenId, uint256 indexed programId, address indexed issuer);
    event CreditPurchased(uint256 indexed tokenId, address indexed purchaser, uint256 price);
    event CreditVerified(uint256 indexed tokenId, address indexed verifier);
    event CreditFailed(uint256 indexed tokenId);
    event ProgramCreated(uint256 indexed programId, string name, address indexed issuer);
    event VerifierAuthorized(address indexed verifier, bool authorized);
    event PaymentReleased(uint256 indexed tokenId, address indexed recipient, uint256 amount);

    modifier onlyAuthorizedVerifier() {
        require(authorizedVerifiers[msg.sender], "Not authorized verifier");
        _;
    }

    modifier onlyProgramIssuer(uint256 programId) {
        require(programs[programId].issuer == msg.sender, "Not program issuer");
        _;
    }

    constructor(address initialOwner) ERC721("School Attendance Impact Credit", "SAIC") Ownable() {
        // Transfer ownership to initialOwner
        _transferOwnership(initialOwner);
        // Owner can authorize verifiers
    }

    /**
     * @dev Create a new impact program
     */
    function createProgram(
        string memory name,
        string memory description,
        string memory location,
        uint256 pricePerCredit,
        uint256 totalCredits
    ) external returns (uint256) {
        uint256 programId = _programIdCounter++;
        
        programs[programId] = Program({
            id: programId,
            name: name,
            description: description,
            location: location,
            issuer: msg.sender,
            pricePerCredit: pricePerCredit,
            totalCredits: totalCredits,
            creditsIssued: 0,
            creditsPurchased: 0,
            creditsVerified: 0,
            active: true
        });

        emit ProgramCreated(programId, name, msg.sender);
        return programId;
    }

    /**
     * @dev Issue impact credits for a program
     */
    function issueCredits(uint256 programId, uint256 count) 
        external 
        onlyProgramIssuer(programId) 
    {
        Program storage program = programs[programId];
        require(program.active, "Program not active");
        require(
            program.creditsIssued + count <= program.totalCredits,
            "Exceeds total credits"
        );

        for (uint256 i = 0; i < count; i++) {
            uint256 tokenId = _tokenIdCounter++;
            
            credits[tokenId] = CreditInfo({
                programId: programId,
                programName: program.name,
                location: program.location,
                price: program.pricePerCredit,
                status: CreditStatus.Issued,
                purchaseTime: 0,
                purchaser: address(0),
                verified: false,
                verificationTime: 0
            });

            programCredits[programId].push(tokenId);
            program.creditsIssued++;
            
            _safeMint(msg.sender, tokenId);
            emit CreditIssued(tokenId, programId, msg.sender);
        }
    }

    /**
     * @dev Purchase an impact credit
     */
    function purchaseCredit(uint256 tokenId) external payable nonReentrant {
        CreditInfo storage credit = credits[tokenId];
        require(credit.status == CreditStatus.Issued, "Credit not available");
        require(msg.value >= credit.price, "Insufficient payment");

        Program storage program = programs[credit.programId];
        require(program.active, "Program not active");

        address creditOwner = ownerOf(tokenId);
        
        credit.status = CreditStatus.Purchased;
        credit.purchaseTime = block.timestamp;
        credit.purchaser = msg.sender;
        
        program.creditsPurchased++;

        // Transfer NFT to purchaser
        _transfer(creditOwner, msg.sender, tokenId);

        // Refund excess payment
        if (msg.value > credit.price) {
            payable(msg.sender).transfer(msg.value - credit.price);
        }

        emit CreditPurchased(tokenId, msg.sender, credit.price);
    }

    /**
     * @dev Verify that the outcome has been achieved
     * Can only be called by authorized verifiers (oracle service)
     */
    function verifyOutcome(uint256 tokenId) external onlyAuthorizedVerifier {
        CreditInfo storage credit = credits[tokenId];
        require(credit.status == CreditStatus.Purchased, "Credit not purchased");
        require(!credit.verified, "Already verified");

        credit.status = CreditStatus.Verified;
        credit.verified = true;
        credit.verificationTime = block.timestamp;

        Program storage program = programs[credit.programId];
        program.creditsVerified++;

        // Release payment to program issuer
        address issuer = program.issuer;
        uint256 amount = credit.price;
        
        (bool success, ) = payable(issuer).call{value: amount}("");
        require(success, "Payment release failed");

        emit CreditVerified(tokenId, msg.sender);
        emit PaymentReleased(tokenId, issuer, amount);
    }

    /**
     * @dev Mark outcome as failed (attendance threshold not met)
     */
    function markFailed(uint256 tokenId) external onlyAuthorizedVerifier {
        CreditInfo storage credit = credits[tokenId];
        require(credit.status == CreditStatus.Purchased, "Credit not purchased");
        require(!credit.verified, "Already verified");

        credit.status = CreditStatus.Failed;

        // Refund purchaser
        if (credit.purchaser != address(0)) {
            (bool success, ) = payable(credit.purchaser).call{value: credit.price}("");
            require(success, "Refund failed");
        }

        emit CreditFailed(tokenId);
    }

    /**
     * @dev Authorize or revoke verifier addresses
     */
    function setVerifier(address verifier, bool authorized) external onlyOwner {
        authorizedVerifiers[verifier] = authorized;
        emit VerifierAuthorized(verifier, authorized);
    }

    /**
     * @dev Get credit information
     */
    function getCreditInfo(uint256 tokenId) external view returns (CreditInfo memory) {
        return credits[tokenId];
    }

    /**
     * @dev Get program information
     */
    function getProgram(uint256 programId) external view returns (Program memory) {
        return programs[programId];
    }

    /**
     * @dev Get all credits for a program
     */
    function getProgramCredits(uint256 programId) external view returns (uint256[] memory) {
        return programCredits[programId];
    }

    /**
     * @dev Get contract balance (escrowed funds)
     */
    function getEscrowBalance() external view returns (uint256) {
        return address(this).balance;
    }
}
