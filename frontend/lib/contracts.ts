// Contract ABIs - Updated for USDC version
export const ImpactCreditUSDCABI = [
  {
    inputs: [
      { internalType: 'address', name: '_usdcToken', type: 'address' },
      { internalType: 'address', name: 'initialOwner', type: 'address' },
    ],
    stateMutability: 'nonpayable',
    type: 'constructor',
  },
  {
    inputs: [],
    name: 'getProgramCount',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'string', name: 'name', type: 'string' },
      { internalType: 'string', name: 'description', type: 'string' },
      { internalType: 'string', name: 'location', type: 'string' },
      { internalType: 'uint256', name: 'pricePerCredit', type: 'uint256' },
      { internalType: 'uint256', name: 'totalCredits', type: 'uint256' },
      { internalType: 'uint256', name: 'attendanceThreshold', type: 'uint256' },
      { internalType: 'uint256', name: 'semesterStartDate', type: 'uint256' },
      { internalType: 'uint256', name: 'semesterEndDate', type: 'uint256' },
    ],
    name: 'createProgram',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'uint256', name: 'programId', type: 'uint256' },
      { internalType: 'string[]', name: 'studentIds', type: 'string[]' },
    ],
    name: 'issueCredits',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'uint256', name: 'programId', type: 'uint256' },
      { internalType: 'string', name: 'studentId', type: 'string' },
    ],
    name: 'getCreditForStudent',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'uint256', name: 'programId', type: 'uint256' },
    ],
    name: 'getEnrolledStudents',
    outputs: [{ internalType: 'string[]', name: '', type: 'string[]' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'uint256', name: 'tokenId', type: 'uint256' },
    ],
    name: 'purchaseCredit',
    outputs: [],
    stateMutability: 'nonpayable', // Changed from payable - uses USDC transfer
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'uint256[]', name: 'tokenIds', type: 'uint256[]' },
    ],
    name: 'batchPurchaseCredits',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [],
    name: 'getEscrowBalance',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: '', type: 'address' }],
    name: 'authorizedProgramCreators',
    outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'creator', type: 'address' },
      { internalType: 'bool', name: 'authorized', type: 'bool' },
    ],
    name: 'setProgramCreator',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [],
    name: 'owner',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'usdcToken',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'uint256', name: 'programId', type: 'uint256' },
    ],
    name: 'getProgram',
    outputs: [
      {
        components: [
          { internalType: 'uint256', name: 'id', type: 'uint256' },
          { internalType: 'string', name: 'name', type: 'string' },
          { internalType: 'string', name: 'description', type: 'string' },
          { internalType: 'string', name: 'location', type: 'string' },
          { internalType: 'address', name: 'issuer', type: 'address' },
          { internalType: 'uint256', name: 'pricePerCredit', type: 'uint256' },
          { internalType: 'uint256', name: 'totalCredits', type: 'uint256' },
          { internalType: 'uint256', name: 'creditsIssued', type: 'uint256' },
          { internalType: 'uint256', name: 'creditsPurchased', type: 'uint256' },
          { internalType: 'uint256', name: 'creditsVerified', type: 'uint256' },
          { internalType: 'uint256', name: 'attendanceThreshold', type: 'uint256' },
          { internalType: 'uint256', name: 'semesterStartDate', type: 'uint256' },
          { internalType: 'uint256', name: 'semesterEndDate', type: 'uint256' },
          { internalType: 'bool', name: 'active', type: 'bool' },
        ],
        internalType: 'struct ImpactCreditUSDC.Program',
        name: '',
        type: 'tuple',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'uint256', name: 'programId', type: 'uint256' },
    ],
    name: 'getProgramCredits',
    outputs: [
      { internalType: 'uint256[]', name: '', type: 'uint256[]' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'uint256', name: 'tokenId', type: 'uint256' },
    ],
    name: 'getCreditInfo',
    outputs: [
      {
        components: [
          { internalType: 'uint256', name: 'programId', type: 'uint256' },
          { internalType: 'string', name: 'programName', type: 'string' },
          { internalType: 'string', name: 'location', type: 'string' },
          { internalType: 'uint256', name: 'price', type: 'uint256' },
          { internalType: 'string', name: 'studentId', type: 'string' },
          { internalType: 'uint8', name: 'status', type: 'uint8' },
          { internalType: 'uint256', name: 'purchaseTime', type: 'uint256' },
          { internalType: 'address', name: 'purchaser', type: 'address' },
          { internalType: 'bool', name: 'verified', type: 'bool' },
          { internalType: 'uint256', name: 'verificationTime', type: 'uint256' },
        ],
        internalType: 'struct ImpactCreditUSDC.CreditInfo',
        name: '',
        type: 'tuple',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  // ERC721 ownerOf function
  {
    inputs: [
      { internalType: 'uint256', name: 'tokenId', type: 'uint256' },
    ],
    name: 'ownerOf',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const

// ERC20 USDC ABI for approvals
export const ERC20ABI = [
  {
    inputs: [
      { internalType: 'address', name: 'spender', type: 'address' },
      { internalType: 'uint256', name: 'amount', type: 'uint256' },
    ],
    name: 'approve',
    outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'owner', type: 'address' },
      { internalType: 'address', name: 'spender', type: 'address' },
    ],
    name: 'allowance',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: 'account', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'decimals',
    outputs: [{ internalType: 'uint8', name: '', type: 'uint8' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'symbol',
    outputs: [{ internalType: 'string', name: '', type: 'string' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const

// Keep old ABI for backward compatibility
export const ImpactCreditABI = ImpactCreditUSDCABI
