'use client'

import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { useState, useEffect } from 'react'
import { useUserRole } from '../../../hooks/useUserRole'
import { UserRole, roleLabels, canManageRoles } from '../../../lib/roles'
import { Users, Shield, Plus, X, AlertCircle, CheckCircle } from 'lucide-react'
import { ConnectButton } from '@rainbow-me/rainbowkit'
import Link from 'next/link'
import { ImpactCreditUSDCABI } from '../../../lib/contracts'

const USER_ROLE_REGISTRY_ADDRESS = process.env.NEXT_PUBLIC_USER_ROLE_REGISTRY_ADDRESS
const IMPACT_CREDIT_ADDRESS = process.env.NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS

// Fail fast if addresses are not configured
if (typeof window !== 'undefined' && (!USER_ROLE_REGISTRY_ADDRESS || !IMPACT_CREDIT_ADDRESS)) {
  console.error('❌ Contract addresses not configured. Please set:')
  console.error('   NEXT_PUBLIC_USER_ROLE_REGISTRY_ADDRESS')
  console.error('   NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS')
  console.error('Run: npx hardhat run scripts/deploy-all.ts --network localhost')
}

// UserRoleRegistry ABI
const USER_ROLE_REGISTRY_ABI = [
  {
    inputs: [
      { internalType: 'address', name: 'user', type: 'address' },
      { internalType: 'uint8', name: 'role', type: 'uint8' },
    ],
    name: 'assignRole',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: 'user', type: 'address' }],
    name: 'revokeRole',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: '', type: 'address' }],
    name: 'userRoles',
    outputs: [{ internalType: 'uint8', name: '', type: 'uint8' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'owner',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const

export default function RoleManagementPage() {
  const { address, isConnected } = useAccount()
  const { role } = useUserRole()
  const [userAddress, setUserAddress] = useState('')
  const [selectedRole, setSelectedRole] = useState<UserRole>(UserRole.TEACHER)
  const [checkAddress, setCheckAddress] = useState('')
  const [checkedRole, setCheckedRole] = useState<UserRole | null>(null)
  const [programCreatorAddress, setProgramCreatorAddress] = useState('')
  const [isAuthorizing, setIsAuthorizing] = useState(false)

  // Check if user is the contract owner (fallback for admin wallet)
  const { data: owner } = useReadContract({
    address: USER_ROLE_REGISTRY_ADDRESS as `0x${string}`,
    abi: USER_ROLE_REGISTRY_ABI,
    functionName: 'owner',
    query: {
      enabled: isConnected && !!address && !!USER_ROLE_REGISTRY_ADDRESS,
    },
  })
  
  // Allow access if user has ADMIN role OR is the contract owner
  const hasAccess = canManageRoles(role) || (owner && address && owner.toLowerCase() === address.toLowerCase())

  const { writeContract, data: hash, isPending, error: writeError } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  })

  const { writeContract: writeProgramCreator, data: programCreatorHash, isPending: isPendingProgramCreator, error: programCreatorError } = useWriteContract()
  const { isLoading: isConfirmingProgramCreator, isSuccess: isSuccessProgramCreator } = useWaitForTransactionReceipt({
    hash: programCreatorHash,
  })

  // Check if address is authorized to create programs
  const { data: isAuthorizedCreator } = useReadContract({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'authorizedProgramCreators',
    args: programCreatorAddress ? [programCreatorAddress as `0x${string}`] : undefined,
    query: {
      enabled: !!programCreatorAddress && !!IMPACT_CREDIT_ADDRESS,
    },
  })

  const { data: userRole } = useReadContract({
    address: USER_ROLE_REGISTRY_ADDRESS as `0x${string}`,
    abi: USER_ROLE_REGISTRY_ABI,
    functionName: 'userRoles',
    args: checkAddress ? [checkAddress as `0x${string}`] : undefined,
    query: {
      enabled: !!checkAddress && !!USER_ROLE_REGISTRY_ADDRESS,
    },
  })

  useEffect(() => {
    if (userRole !== undefined && userRole !== null) {
      setCheckedRole(userRole as UserRole)
    }
  }, [userRole])

  const handleAssignRole = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!USER_ROLE_REGISTRY_ADDRESS || !userAddress) {
      alert('Please fill in all fields')
      return
    }

    writeContract({
      address: USER_ROLE_REGISTRY_ADDRESS as `0x${string}`,
      abi: USER_ROLE_REGISTRY_ABI,
      functionName: 'assignRole',
      args: [userAddress as `0x${string}`, selectedRole],
    })
  }

  const handleRevokeRole = async (addressToRevoke: string) => {
    if (!USER_ROLE_REGISTRY_ADDRESS) return

    writeContract({
      address: USER_ROLE_REGISTRY_ADDRESS as `0x${string}`,
      abi: USER_ROLE_REGISTRY_ABI,
      functionName: 'revokeRole',
      args: [addressToRevoke as `0x${string}`],
    })
  }

  const handleAuthorizeProgramCreator = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!IMPACT_CREDIT_ADDRESS || !programCreatorAddress) {
      alert('Please enter an address')
      return
    }

    writeProgramCreator({
      address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
      abi: ImpactCreditUSDCABI,
      functionName: 'setProgramCreator',
      args: [programCreatorAddress as `0x${string}`, true],
    })
  }

  if (!isConnected) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">Role Management</h1>
            <p className="text-gray-600 mb-6">Please connect your wallet to manage roles</p>
            <div className="flex flex-col items-center gap-4">
              <ConnectButton />
              <Link href="/" className="text-sm text-gray-500 hover:text-gray-700">
                ← Back to Homepage
              </Link>
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (!hasAccess) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-8">
            <div className="flex items-start gap-4 mb-6">
              <AlertCircle className="h-8 w-8 text-red-600 flex-shrink-0" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h1>
                <p className="text-gray-600 mb-4">Only Administrators or contract owners can manage user roles.</p>
                <p className="text-sm text-gray-500">Your current role: <strong>{roleLabels[role]}</strong></p>
                {owner && address && (
                  <p className="text-sm text-gray-500 mt-2">
                    Contract owner: <strong>{owner}</strong>
                    <br />
                    Your address: <strong>{address}</strong>
                    <br />
                    {owner.toLowerCase() === address.toLowerCase() ? (
                      <span className="text-green-600">✓ You are the contract owner</span>
                    ) : (
                      <span className="text-red-600">✗ You are not the contract owner</span>
                    )}
                  </p>
                )}
                <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-yellow-800 font-medium mb-2">💡 Need ADMIN role?</p>
                  <p className="text-xs text-yellow-700">
                    Run: <code className="bg-yellow-100 px-2 py-1 rounded">npx hardhat run scripts/assign-admin-role.ts --network localhost</code>
                  </p>
                </div>
              </div>
            </div>
            <Link href="/" className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
              Go to Homepage
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Role Management</h1>
            <p className="text-gray-600">Assign and manage user roles for the ImpactLayer platform</p>
          </div>
          <div className="flex items-center">
            <ConnectButton />
          </div>
        </div>

        {/* Assign Role */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center">
            <Plus className="h-5 w-5 mr-2" />
            Assign Role
          </h2>
          <form onSubmit={handleAssignRole} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                User Address *
              </label>
              <input
                type="text"
                required
                value={userAddress}
                onChange={(e) => setUserAddress(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="0x..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Role *
              </label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(parseInt(e.target.value) as UserRole)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value={UserRole.TEACHER}>Teacher</option>
                <option value={UserRole.PARENT}>Parent</option>
                <option value={UserRole.AUDITOR}>Auditor</option>
                <option value={UserRole.PROGRAM_MANAGER}>Program Manager</option>
                <option value={UserRole.ADMIN}>Admin</option>
              </select>
            </div>
            {writeError && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-800 text-sm">Error: {writeError.message}</p>
              </div>
            )}
            {isSuccess && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-green-800 text-sm font-semibold">Role assigned successfully!</p>
              </div>
            )}
            <button
              type="submit"
              disabled={isPending || isConfirming}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {isPending || isConfirming ? 'Assigning...' : 'Assign Role'}
            </button>
          </form>
        </div>

        {/* Check Role */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center">
            <Shield className="h-5 w-5 mr-2" />
            Check User Role
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                User Address
              </label>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={checkAddress}
                  onChange={(e) => setCheckAddress(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="0x..."
                />
              </div>
            </div>
            {checkedRole !== null && (
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600">Role:</p>
                <p className="text-lg font-semibold">{roleLabels[checkedRole]}</p>
              </div>
            )}
          </div>
        </div>

        {/* Authorize Program Creator */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center">
            <CheckCircle className="h-5 w-5 mr-2" />
            Authorize Program Creator
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            Program Managers need to be authorized to create programs. This is separate from role assignment.
          </p>
          <form onSubmit={handleAuthorizeProgramCreator} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Address *
              </label>
              <input
                type="text"
                required
                value={programCreatorAddress}
                onChange={(e) => setProgramCreatorAddress(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="0x..."
              />
            </div>
            {programCreatorAddress && isAuthorizedCreator !== undefined && (
              <div className={`p-4 rounded-lg ${isAuthorizedCreator ? 'bg-green-50 border border-green-200' : 'bg-gray-50 border border-gray-200'}`}>
                <p className={`text-sm font-semibold ${isAuthorizedCreator ? 'text-green-800' : 'text-gray-800'}`}>
                  {isAuthorizedCreator ? '✅ Authorized to create programs' : '❌ Not authorized'}
                </p>
              </div>
            )}
            {programCreatorError && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-800 text-sm">Error: {programCreatorError.message}</p>
              </div>
            )}
            {isSuccessProgramCreator && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-green-800 text-sm font-semibold">Program creator authorized successfully!</p>
              </div>
            )}
            <button
              type="submit"
              disabled={isPendingProgramCreator || isConfirmingProgramCreator}
              className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              {isPendingProgramCreator || isConfirmingProgramCreator ? 'Authorizing...' : 'Authorize Program Creator'}
            </button>
          </form>
        </div>

        {/* Role Descriptions */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Role Descriptions</h2>
          <div className="space-y-3">
            <div className="p-4 bg-blue-50 rounded-lg">
              <h3 className="font-semibold text-blue-900 mb-1">Teacher</h3>
              <p className="text-sm text-blue-800">Can record daily attendance for students</p>
            </div>
            <div className="p-4 bg-green-50 rounded-lg">
              <h3 className="font-semibold text-green-900 mb-1">Parent</h3>
              <p className="text-sm text-green-800">Can confirm attendance via SMS/mobile app</p>
            </div>
            <div className="p-4 bg-purple-50 rounded-lg">
              <h3 className="font-semibold text-purple-900 mb-1">Auditor</h3>
              <p className="text-sm text-purple-800">Can submit independent audit reports</p>
            </div>
            <div className="p-4 bg-indigo-50 rounded-lg">
              <h3 className="font-semibold text-indigo-900 mb-1">Program Manager</h3>
              <p className="text-sm text-indigo-800">Can create and manage programs</p>
            </div>
            <div className="p-4 bg-red-50 rounded-lg">
              <h3 className="font-semibold text-red-900 mb-1">Admin</h3>
              <p className="text-sm text-red-800">Full access including role management</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
