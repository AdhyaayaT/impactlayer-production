export const VerificationOracleABI = [
  {
    inputs: [
      { internalType: 'address', name: '_impactCredit', type: 'address' },
      { internalType: 'address', name: 'initialOwner', type: 'address' },
    ],
    stateMutability: 'nonpayable',
    type: 'constructor',
  },
  {
    inputs: [
      { internalType: 'uint256', name: 'tokenId', type: 'uint256' },
      { internalType: 'bytes32', name: 'attendanceHash', type: 'bytes32' },
      { internalType: 'bytes32', name: 'parentConfirmationHash', type: 'bytes32' },
      { internalType: 'bytes32', name: 'auditHash', type: 'bytes32' },
      { internalType: 'uint256', name: 'attendanceRate', type: 'uint256' },
    ],
    name: 'submitVerification',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'uint256', name: 'tokenId', type: 'uint256' },
    ],
    name: 'getVerification',
    outputs: [
      {
        components: [
          { internalType: 'uint256', name: 'tokenId', type: 'uint256' },
          { internalType: 'bytes32', name: 'attendanceHash', type: 'bytes32' },
          { internalType: 'bytes32', name: 'parentConfirmationHash', type: 'bytes32' },
          { internalType: 'bytes32', name: 'auditHash', type: 'bytes32' },
          { internalType: 'uint256', name: 'attendanceRate', type: 'uint256' },
          { internalType: 'uint256', name: 'timestamp', type: 'uint256' },
          { internalType: 'bool', name: 'verified', type: 'bool' },
        ],
        internalType: 'struct VerificationOracle.VerificationData',
        name: '',
        type: 'tuple',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
] as const;
