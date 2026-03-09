'use client'

import { useAccount, useReadContract } from 'wagmi'
import { UserRole } from '../lib/roles'

const USER_ROLE_REGISTRY_ADDRESS = process.env.NEXT_PUBLIC_USER_ROLE_REGISTRY_ADDRESS

// Fail fast if address is not configured
if (typeof window !== 'undefined' && !USER_ROLE_REGISTRY_ADDRESS) {
  console.error('❌ NEXT_PUBLIC_USER_ROLE_REGISTRY_ADDRESS not configured')
  console.error('Run: npx hardhat run scripts/deploy-all.ts --network localhost')
}

// UserRoleRegistry ABI - simplified version
const USER_ROLE_REGISTRY_ABI = [
  {
    inputs: [{ internalType: 'address', name: '', type: 'address' }],
    name: 'userRoles',
    outputs: [{ internalType: 'uint8', name: '', type: 'uint8' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const

export function useUserRole() {
  const { address, isConnected } = useAccount()

  const { data: role } = useReadContract({
    address: USER_ROLE_REGISTRY_ADDRESS as `0x${string}`,
    abi: USER_ROLE_REGISTRY_ABI,
    functionName: 'userRoles',
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address && !!USER_ROLE_REGISTRY_ADDRESS,
    },
  })

  // If no role registry or not connected, return NONE
  const userRole = (role !== undefined && role !== null) 
    ? (role as UserRole)
    : UserRole.NONE

  return {
    role: userRole,
    isConnected,
    address,
  }
}
