'use client'

import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { useState, useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ImpactCreditUSDCABI } from '../../../lib/contracts'
import { Plus, MapPin, DollarSign, Users, CheckCircle, Clock, ExternalLink } from 'lucide-react'
import Link from 'next/link'
import NetworkChecker from '../../../components/NetworkChecker'
import { defineChain } from 'viem'

// Define localhost chain for public client
const localhost = defineChain({
  id: 31337,
  name: 'Hardhat Local',
  nativeCurrency: {
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['http://127.0.0.1:8545'],
    },
  },
})

const IMPACT_CREDIT_ADDRESS = process.env.NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS || ''
const USDC_DECIMALS = 6

export default function ManageProgramsPage() {
  const { address, isConnected } = useAccount()
  const queryClient = useQueryClient()
  const hasRefetchedRef = useRef(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [programs, setPrograms] = useState<any[]>([])
  const [isLoadingPrograms, setIsLoadingPrograms] = useState(false)
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    location: '',
    pricePerCredit: '',
    totalCredits: '',
    attendanceThreshold: '90', // Default 90% for Scenario 1
    semesterStartDate: '',
    semesterEndDate: '',
  })

  // Check if user is authorized to create programs
  const { data: isAuthorizedCreator } = useReadContract({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'authorizedProgramCreators',
    args: address ? [address] : undefined,
    query: {
      enabled: !!IMPACT_CREDIT_ADDRESS && isConnected && !!address,
    },
  })

  const { data: contractOwner } = useReadContract({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'owner',
    query: {
      enabled: !!IMPACT_CREDIT_ADDRESS && isConnected,
    },
  })

  const isAuthorized = isAuthorizedCreator || (contractOwner && address?.toLowerCase() === contractOwner.toLowerCase())

  // Scan for programs (since _programIdCounter is private, we scan until we hit an error)
  useEffect(() => {
    const fetchAllPrograms = async () => {
      if (!IMPACT_CREDIT_ADDRESS || !isConnected) {
        setPrograms([])
        setIsLoadingPrograms(false)
        return
      }

      setIsLoadingPrograms(true)
      try {
        const { createPublicClient, http } = await import('viem')
        
        const publicClient = createPublicClient({
          chain: localhost,
          transport: http('http://127.0.0.1:8545'),
        })

        console.log(`[ManagePrograms] Fetching program count...`)
        
        // First, get the total number of programs
        const programCount = await publicClient.readContract({
          address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
          abi: ImpactCreditUSDCABI,
          functionName: 'getProgramCount',
        })
        
        const count = Number(programCount)
        console.log(`[ManagePrograms] Found ${count} programs, fetching details...`)
        
        // Fetch all programs in parallel
        const programPromises = []
        for (let i = 0; i < count; i++) {
          programPromises.push(
            publicClient.readContract({
              address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
              abi: ImpactCreditUSDCABI,
              functionName: 'getProgram',
              args: [BigInt(i)],
            }).catch((err) => {
              console.warn(`[ManagePrograms] Error fetching program ${i}:`, err)
              return null
            })
          )
        }
        
        const programResults = await Promise.all(programPromises)
        
        // Filter valid programs
        const validPrograms = programResults.filter((p) => 
          p && p.name && p.name.length > 0 && p.active !== false
        )
        
        console.log(`[ManagePrograms] ✅ Found ${validPrograms.length} programs`)
        if (validPrograms.length > 0) {
          console.log('[ManagePrograms] Programs:', validPrograms.map((p: any) => ({ 
            id: p.id?.toString(), 
            name: p.name 
          })))
        }
        
        setPrograms(validPrograms)
        setIsLoadingPrograms(false)
      } catch (error) {
        console.error('[ManagePrograms] Error fetching programs:', error)
        setPrograms([])
        setIsLoadingPrograms(false)
      }
    }

    fetchAllPrograms()
  }, [IMPACT_CREDIT_ADDRESS, isConnected])

  const { writeContract, data: hash, isPending, error: writeError } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  })

  const handleCreateProgram = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!IMPACT_CREDIT_ADDRESS) {
      alert('Contract address not configured. Please check your environment variables.')
      console.error('IMPACT_CREDIT_ADDRESS is missing')
      return
    }

    if (!isConnected) {
      alert('Please connect your wallet first')
      return
    }

    if (!isAuthorized) {
      alert('You are not authorized to create programs. Only authorized program creators or contract owners can create programs.')
      console.error('User not authorized:', { address, isAuthorizedCreator, contractOwner })
      return
    }

    if (!formData.name || !formData.description || !formData.location || !formData.pricePerCredit || !formData.totalCredits) {
      alert('Please fill in all required fields')
      return
    }

    const priceInUSDC = parseFloat(formData.pricePerCredit) * (10 ** USDC_DECIMALS)
    
    if (isNaN(priceInUSDC) || priceInUSDC <= 0) {
      alert('Invalid price. Please enter a valid number.')
      return
    }

    if (parseInt(formData.totalCredits) <= 0) {
      alert('Total credits must be greater than 0')
      return
    }

    const threshold = parseInt(formData.attendanceThreshold) || 85
    if (threshold < 1 || threshold > 100) {
      alert('Attendance threshold must be between 1 and 100')
      return
    }

    // Convert dates to Unix timestamps (0 if not provided)
    const startDate = formData.semesterStartDate 
      ? Math.floor(new Date(formData.semesterStartDate).getTime() / 1000)
      : 0
    const endDate = formData.semesterEndDate
      ? Math.floor(new Date(formData.semesterEndDate).getTime() / 1000)
      : 0

    if (endDate > 0 && endDate <= startDate) {
      alert('Semester end date must be after start date')
      return
    }

    console.log('[CreateProgram] Submitting transaction:', {
      address: IMPACT_CREDIT_ADDRESS,
      name: formData.name,
      price: priceInUSDC,
      totalCredits: formData.totalCredits,
    })

    try {
      writeContract({
        address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
        abi: ImpactCreditUSDCABI,
        functionName: 'createProgram',
        args: [
          formData.name,
          formData.description,
          formData.location,
          BigInt(Math.floor(priceInUSDC)),
          BigInt(formData.totalCredits),
          BigInt(threshold),
          BigInt(startDate),
          BigInt(endDate),
        ],
      })
    } catch (error: any) {
      console.error('[CreateProgram] Error:', error)
      alert(`Failed to create program: ${error.message}`)
    }
  }

  useEffect(() => {
    if (isSuccess && hash && !hasRefetchedRef.current) {
      hasRefetchedRef.current = true
      console.log('[ManagePrograms] ✅ Transaction confirmed! Refetching programs...')
      
      setShowCreateModal(false)
      setFormData({
        name: '',
        description: '',
        location: '',
        pricePerCredit: '',
        totalCredits: '',
        attendanceThreshold: '90',
        semesterStartDate: '',
        semesterEndDate: '',
      })
      
      // Wait for transaction to be mined, then rescan programs
      const refetchPrograms = async () => {
        // Wait for block to be mined and state to update
        await new Promise(resolve => setTimeout(resolve, 2000))
        
        console.log('[ManagePrograms] Rescanning for programs after creation...')
        
        if (!IMPACT_CREDIT_ADDRESS || !isConnected) {
          hasRefetchedRef.current = false
          return
        }

        try {
          const { createPublicClient, http } = await import('viem')
          const publicClient = createPublicClient({
            chain: localhost,
            transport: http('http://127.0.0.1:8545'),
          })

          setIsLoadingPrograms(true)
          const foundPrograms: any[] = []
          
          // First get program count to avoid unnecessary scans
          const programCount = await publicClient.readContract({
            address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
            abi: ImpactCreditUSDCABI,
            functionName: 'getProgramCount',
          })
          
          const count = Number(programCount)
          
          // Fetch programs in parallel batches for better performance
          const BATCH_SIZE = 10
          const batches = Math.ceil(count / BATCH_SIZE)
          
          for (let batch = 0; batch < batches; batch++) {
            const batchStart = batch * BATCH_SIZE
            const batchEnd = Math.min(batchStart + BATCH_SIZE, count)
            
            const batchPromises = []
            for (let i = batchStart; i < batchEnd; i++) {
              batchPromises.push(
                publicClient.readContract({
                  address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
                  abi: ImpactCreditUSDCABI,
                  functionName: 'getProgram',
                  args: [BigInt(i)],
                }).then((program) => ({ programId: i, program }))
                  .catch(() => ({ programId: i, program: null }))
              )
            }
            
            const batchResults = await Promise.all(batchPromises)
            
            for (const { program } of batchResults) {
              if (program && program.name && program.name.length > 0) {
                foundPrograms.push(program)
              }
            }
          }
          
          const validPrograms = foundPrograms.filter((p) => p.active !== false)
          
          console.log(`[ManagePrograms] ✅ Rescanned and found ${validPrograms.length} programs`)
          if (validPrograms.length > 0) {
            console.log('[ManagePrograms] Programs:', validPrograms.map((p: any) => p.name))
          }
          
          setPrograms(validPrograms)
          setIsLoadingPrograms(false)
          hasRefetchedRef.current = false
        } catch (error: any) {
          console.error('[ManagePrograms] ❌ Error rescanning programs:', error.message)
          setIsLoadingPrograms(false)
          hasRefetchedRef.current = false
        }
      }
      
      refetchPrograms()
    }
  }, [isSuccess, hash, IMPACT_CREDIT_ADDRESS, isConnected])
  
  // Reset refetch flag when hash changes (new transaction)
  useEffect(() => {
    if (hash) {
      hasRefetchedRef.current = false
    }
  }, [hash])

  if (!isConnected) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">Manage Programs</h1>
            <p className="text-gray-600 mb-6">Please connect your wallet to manage programs</p>
            <Link
              href="/"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Go to Homepage
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <NetworkChecker />
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Manage Programs</h1>
            <p className="text-gray-600">Create and manage impact programs</p>
            {isConnected && !isAuthorized && (
              <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  ⚠️ You are not authorized to create programs. Only authorized program creators can create new programs.
                </p>
              </div>
            )}
          </div>
          {isAuthorized && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="h-5 w-5 mr-2" />
              Create Program
            </button>
          )}
        </div>

        {/* Programs List */}
        {isLoadingPrograms ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600">Loading programs...</p>
          </div>
        ) : programs.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600 mb-6">No programs created yet. Create your first program to get started.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {programs.map((program: any) => (
              <div key={program.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                <div className="p-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{program.name}</h3>
                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">{program.description}</p>
                  
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center text-sm text-gray-600">
                      <MapPin className="h-4 w-4 mr-2" />
                      {program.location}
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <DollarSign className="h-4 w-4 mr-2" />
                      {(Number(program.pricePerCredit) / (10 ** USDC_DECIMALS)).toFixed(2)} USDC per credit
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <Users className="h-4 w-4 mr-2" />
                      {program.creditsIssued.toString()} / {program.totalCredits.toString()} credits issued
                    </div>
                  </div>

                  <Link
                    href={`/programs/${program.id}`}
                    className="block w-full text-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Program Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b">
                <h2 className="text-2xl font-semibold">Create New Program</h2>
              </div>
              
              <form onSubmit={handleCreateProgram} className="p-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Program Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., Rural Education Continuity Program"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description *
                    </label>
                    <textarea
                      required
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="Describe the program and its impact goals..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Location *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., Nepal"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Price per Credit (USDC) *
                      </label>
                      <input
                        type="number"
                        required
                        step="0.01"
                        min="0"
                        value={formData.pricePerCredit}
                        onChange={(e) => setFormData({ ...formData, pricePerCredit: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="30.00"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Total Credits *
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={formData.totalCredits}
                        onChange={(e) => setFormData({ ...formData, totalCredits: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Attendance Threshold (%) *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      max="100"
                      value={formData.attendanceThreshold}
                      onChange={(e) => setFormData({ ...formData, attendanceThreshold: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="90"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Minimum attendance percentage required (e.g., 90 = 90% attendance required)
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Semester Start Date (Optional)
                      </label>
                      <input
                        type="date"
                        value={formData.semesterStartDate}
                        onChange={(e) => setFormData({ ...formData, semesterStartDate: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Semester End Date (Optional)
                      </label>
                      <input
                        type="date"
                        value={formData.semesterEndDate}
                        onChange={(e) => setFormData({ ...formData, semesterEndDate: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-gray-500">
                    Set semester dates to enable automatic end-of-term verification. Leave blank for manual verification.
                  </p>
                </div>

                {writeError && (
                  <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-red-800 font-medium mb-1">Transaction Failed</p>
                    <p className="text-red-700 text-sm">{writeError.message}</p>
                    <p className="text-red-600 text-xs mt-2">
                      Check browser console for more details. Make sure you're authorized to create programs.
                    </p>
                  </div>
                )}

                {isSuccess && (
                  <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-green-800 text-sm">Program created successfully!</p>
                  </div>
                )}

                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isPending || isConfirming}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isPending || isConfirming ? 'Creating...' : 'Create Program'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
