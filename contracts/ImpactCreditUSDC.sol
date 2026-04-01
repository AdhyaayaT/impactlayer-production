// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title ImpactCreditUSDC
 * @dev ERC721 token representing School Attendance Impact Credits (SAIC)
 * Uses USDC (ERC20) for payments instead of native ETH
 * Each token represents 1 child maintaining ≥85% verified school attendance for one academic term
 */
contract ImpactCreditUSDC is ERC721, Ownable, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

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
        uint256 price;          // Price in USDC (6 decimals for USDC)
        string studentId;       // Anonymous student identifier (e.g., "PROG-0-STU-001")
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
        uint256 pricePerCredit; // Price in USDC (6 decimals)
        uint256 totalCredits;
        uint256 creditsIssued;
        uint256 creditsPurchased;
        uint256 creditsVerified;
        uint256 attendanceThreshold; // Attendance percentage required (e.g., 90 = 90%)
        uint256 semesterStartDate;   // Unix timestamp for semester start
        uint256 semesterEndDate;     // Unix timestamp for semester end
        bool active;
    }

    IERC20 public usdcToken; // USDC token address
    uint256 private _tokenIdCounter;
    uint256 private _programIdCounter;

    mapping(uint256 => CreditInfo) public credits;
    mapping(uint256 => Program) public programs;
    mapping(address => bool) public authorizedVerifiers;
    mapping(address => bool) public authorizedProgramCreators; // Who can create programs
    mapping(uint256 => uint256[]) public programCredits; // programId => tokenIds
    mapping(uint256 => mapping(string => uint256)) public programStudentToCredit; // programId => studentId => tokenId (NOTE: 0 is ambiguous for the first token; use programStudentHasCredit for existence checks)
    mapping(uint256 => mapping(string => bool)) public programStudentHasCredit; // programId => studentId => has credit
    mapping(uint256 => string[]) public programEnrolledStudents; // programId => studentIds[]

    event CreditIssued(uint256 indexed tokenId, uint256 indexed programId, address indexed issuer);
    event CreditPurchased(uint256 indexed tokenId, address indexed purchaser, uint256 price);
    event CreditVerified(uint256 indexed tokenId, address indexed verifier);
    event CreditFailed(uint256 indexed tokenId);
    event ProgramCreated(uint256 indexed programId, string name, address indexed issuer);
    event VerifierAuthorized(address indexed verifier, bool authorized);
    event ProgramCreatorAuthorized(address indexed creator, bool authorized);
    event PaymentReleased(uint256 indexed tokenId, address indexed recipient, uint256 amount);

    modifier onlyAuthorizedVerifier() {
        require(authorizedVerifiers[msg.sender], "Not authorized verifier");
        _;
    }

    modifier onlyProgramIssuer(uint256 programId) {
        require(programs[programId].issuer == msg.sender, "Not program issuer");
        _;
    }

    modifier onlyAuthorizedCreator() {
        require(
            authorizedProgramCreators[msg.sender] || owner() == msg.sender,
            "Not authorized to create programs"
        );
        _;
    }

    constructor(address _usdcToken, address initialOwner) 
        ERC721("School Attendance Impact Credit", "SAIC") 
        Ownable() 
    {
        usdcToken = IERC20(_usdcToken);
        // Transfer ownership to initialOwner
        _transferOwnership(initialOwner);
        // Owner is automatically authorized to create programs
        authorizedProgramCreators[initialOwner] = true;
    }

    /**
     * @dev Create a new impact program
     * @param pricePerCredit Price in USDC (with 6 decimals, e.g., 30 USDC = 30000000)
     * @param attendanceThreshold Attendance percentage required (e.g., 90 = 90%, default 85)
     * @param semesterStartDate Unix timestamp for semester start (0 = not set)
     * @param semesterEndDate Unix timestamp for semester end (0 = not set)
     * Only authorized program creators or contract owner can create programs
     */
    function createProgram(
        string memory name,
        string memory description,
        string memory location,
        uint256 pricePerCredit, // USDC amount with 6 decimals
        uint256 totalCredits,
        uint256 attendanceThreshold, // Attendance percentage (e.g., 90 = 90%)
        uint256 semesterStartDate,   // Unix timestamp (0 = not set)
        uint256 semesterEndDate      // Unix timestamp (0 = not set)
    ) external onlyAuthorizedCreator returns (uint256) {
        require(bytes(name).length > 0, "Name cannot be empty");
        require(pricePerCredit > 0, "Price must be > 0");
        require(totalCredits > 0, "Must have at least 1 credit");
        require(attendanceThreshold > 0 && attendanceThreshold <= 100, "Invalid threshold");
        if (semesterEndDate > 0) {
            require(semesterEndDate > semesterStartDate, "Invalid dates");
        }
        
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
            attendanceThreshold: attendanceThreshold > 0 ? attendanceThreshold : 85, // Default 85%
            semesterStartDate: semesterStartDate,
            semesterEndDate: semesterEndDate,
            active: true
        });

        emit ProgramCreated(programId, name, msg.sender);
        return programId;
    }

    /**
     * @dev Issue impact credits for a program with student assignment
     * @param programId The program ID
     * @param studentIds Array of anonymous student identifiers (must match count)
     * Each credit will be assigned to a specific student
     */
    function issueCredits(uint256 programId, string[] memory studentIds) 
        external 
        onlyProgramIssuer(programId) 
    {
        Program storage program = programs[programId];
        require(program.active, "Program not active");
        require(
            program.creditsIssued + studentIds.length <= program.totalCredits,
            "Exceeds total credits"
        );
        require(studentIds.length > 0, "Must provide at least one student ID");

        for (uint256 i = 0; i < studentIds.length; i++) {
            string memory studentId = studentIds[i];
            require(bytes(studentId).length > 0, "Student ID cannot be empty");
            
            // Use boolean mapping to avoid sentinel-zero ambiguity (tokenId 0 is valid)
            require(
                !programStudentHasCredit[programId][studentId],
                "Student already has a credit"
            );

            uint256 tokenId = _tokenIdCounter++;
            
            credits[tokenId] = CreditInfo({
                programId: programId,
                programName: program.name,
                location: program.location,
                price: program.pricePerCredit,
                studentId: studentId,
                status: CreditStatus.Issued,
                purchaseTime: 0,
                purchaser: address(0),
                verified: false,
                verificationTime: 0
            });

            // Store mappings (O(1) — no inner loop)
            programCredits[programId].push(tokenId);
            programStudentToCredit[programId][studentId] = tokenId;
            programStudentHasCredit[programId][studentId] = true;
            programEnrolledStudents[programId].push(studentId);

            program.creditsIssued++;
            
            _safeMint(msg.sender, tokenId);
            emit CreditIssued(tokenId, programId, msg.sender);
        }
    }

    /**
     * @dev Get credit ID for a student in a program
     */
    function getCreditForStudent(uint256 programId, string memory studentId) 
        external 
        view 
        returns (uint256) 
    {
        return programStudentToCredit[programId][studentId];
    }

    /**
     * @dev Get all enrolled students for a program
     */
    function getEnrolledStudents(uint256 programId) 
        external 
        view 
        returns (string[] memory) 
    {
        return programEnrolledStudents[programId];
    }

    /**
     * @dev Purchase an impact credit using USDC
     * Requires approval of USDC tokens first
     */
    function purchaseCredit(uint256 tokenId) external nonReentrant whenNotPaused {
        CreditInfo storage credit = credits[tokenId];
        require(credit.status == CreditStatus.Issued, "Credit not available");

        Program storage program = programs[credit.programId];
        require(program.active, "Program not active");

        address creditOwner = ownerOf(tokenId);
        
        // Transfer USDC from purchaser to contract (escrow)
        usdcToken.safeTransferFrom(msg.sender, address(this), credit.price);
        
        credit.status = CreditStatus.Purchased;
        credit.purchaseTime = block.timestamp;
        credit.purchaser = msg.sender;
        
        program.creditsPurchased++;

        // Transfer NFT to purchaser
        _transfer(creditOwner, msg.sender, tokenId);

        emit CreditPurchased(tokenId, msg.sender, credit.price);
    }

    /**
     * @dev Purchase multiple impact credits in a single transaction
     * Requires approval of USDC tokens for the total amount first
     * @param tokenIds Array of token IDs to purchase
     */
    function batchPurchaseCredits(uint256[] calldata tokenIds) external nonReentrant whenNotPaused {
        require(tokenIds.length > 0, "Must purchase at least one credit");
        require(tokenIds.length <= 100, "Cannot purchase more than 100 credits at once");

        uint256 totalCost = 0;
        uint256 firstProgramId = credits[tokenIds[0]].programId;
        
        // Validate all credits and calculate total cost
        for (uint256 i = 0; i < tokenIds.length; i++) {
            uint256 tokenId = tokenIds[i];
            CreditInfo storage credit = credits[tokenId];
            
            require(credit.status == CreditStatus.Issued, "Credit not available");
            require(credit.programId == firstProgramId, "All credits must be from same program");
            
            totalCost += credit.price;
        }

        Program storage program = programs[firstProgramId];
        require(program.active, "Program not active");

        // Transfer total USDC amount from purchaser to contract (escrow)
        usdcToken.safeTransferFrom(msg.sender, address(this), totalCost);

        // Process each credit purchase
        for (uint256 i = 0; i < tokenIds.length; i++) {
            uint256 tokenId = tokenIds[i];
            CreditInfo storage credit = credits[tokenId];
            address creditOwner = ownerOf(tokenId);
            
            credit.status = CreditStatus.Purchased;
            credit.purchaseTime = block.timestamp;
            credit.purchaser = msg.sender;
            
            program.creditsPurchased++;

            // Transfer NFT to purchaser
            _transfer(creditOwner, msg.sender, tokenId);

            emit CreditPurchased(tokenId, msg.sender, credit.price);
        }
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

        // Release USDC payment to program issuer
        address issuer = program.issuer;
        uint256 amount = credit.price;
        
        usdcToken.safeTransfer(issuer, amount);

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

        // Refund USDC to purchaser
        if (credit.purchaser != address(0)) {
            usdcToken.safeTransfer(credit.purchaser, credit.price);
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
     * @dev Authorize or revoke program creator addresses
     * Contract owner is always authorized
     */
    function setProgramCreator(address creator, bool authorized) external onlyOwner {
        authorizedProgramCreators[creator] = authorized;
        emit ProgramCreatorAuthorized(creator, authorized);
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
     * @dev Get the total number of programs created
     * @return The current program counter value
     */
    function getProgramCount() external view returns (uint256) {
        return _programIdCounter;
    }

    /**
     * @dev Get all credits for a program
     */
    function getProgramCredits(uint256 programId) external view returns (uint256[] memory) {
        return programCredits[programId];
    }

    /**
     * @dev Get contract USDC balance (escrowed funds)
     */
    function getEscrowBalance() external view returns (uint256) {
        return usdcToken.balanceOf(address(this));
    }

    /**
     * @dev Get total number of credits ever issued (next tokenId to be minted)
     */
    function getTokenCount() external view returns (uint256) {
        return _tokenIdCounter;
    }

    /**
     * @dev Pause all purchases (emergency stop). Only owner.
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @dev Resume purchases after a pause. Only owner.
     */
    function unpause() external onlyOwner {
        _unpause();
    }
}
