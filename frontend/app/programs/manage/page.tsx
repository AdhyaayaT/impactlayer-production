'use client'

import { useAccount, useReadContract, useReadContracts, useWriteContract, useWaitForTransactionReceipt, usePublicClient } from 'wagmi'
import { useState, useEffect, useRef, useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ImpactCreditUSDCABI } from '../../../lib/contracts'
import { Plus, MapPin, DollarSign, Users, CheckCircle, Clock, ExternalLink } from 'lucide-react'
import Link from 'next/link'
import NetworkChecker from '../../../components/NetworkChecker'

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
  const [uploadedImages, setUploadedImages] = useState<string[]>([]) // Array of base64 image URLs
  const [thumbnailIndex, setThumbnailIndex] = useState<number | null>(null)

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

  // Fetch program count using Wagmi hook (cached)
  const { data: programCount, isLoading: isLoadingCount } = useReadContract({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'getProgramCount',
    query: {
      enabled: !!IMPACT_CREDIT_ADDRESS && isConnected,
      staleTime: 30000, // Cache for 30 seconds
      refetchOnMount: false, // Don't refetch on mount if cached
    },
  })

  const count = programCount ? Number(programCount) : 0

  // Create contracts array for batch reading
  const programContracts = useMemo(() => {
    if (!IMPACT_CREDIT_ADDRESS || count === 0) return []
    
    return Array.from({ length: count }, (_, i) => ({
      address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
      abi: ImpactCreditUSDCABI,
      functionName: 'getProgram' as const,
      args: [BigInt(i)] as const,
    }))
  }, [IMPACT_CREDIT_ADDRESS, count])

  // Fetch all programs in parallel using useReadContracts (batch read - much faster)
  const { data: programResults, isLoading: isLoadingProgramsData, error: programsError } = useReadContracts({
    contracts: programContracts,
    query: {
      enabled: !!IMPACT_CREDIT_ADDRESS && isConnected && count > 0,
      staleTime: 30000,
      refetchOnMount: false,
      retry: 2, // Retry failed requests
      retryDelay: 1000, // Wait 1 second between retries
    },
  })

  // Process program results
  useEffect(() => {
    if (!isConnected || !IMPACT_CREDIT_ADDRESS) {
      setPrograms([])
      setIsLoadingPrograms(false)
      return
    }

    setIsLoadingPrograms(isLoadingCount || isLoadingProgramsData)

    // Handle errors
    if (programsError) {
      console.error('[ManagePrograms] Error fetching programs:', programsError)
      setIsLoadingPrograms(false)
      // Don't clear programs on error, keep existing data
      return
    }

    if (!isLoadingCount && !isLoadingProgramsData && programResults) {
      const validPrograms = programResults
        .map((result, i) => {
          if (result.status === 'success' && result.result) {
            return { programId: i, ...result.result }
          }
          // Log errors for debugging but don't fail completely
          if (result.status === 'error') {
            console.warn(`[ManagePrograms] Error fetching program ${i}:`, result.error)
          }
          return null
        })
        .filter((p) => p && p.name && p.name.length > 0 && p.active !== false)
        .map((p) => p!)

      setPrograms(validPrograms)
      setIsLoadingPrograms(false)
    }
  }, [isConnected, IMPACT_CREDIT_ADDRESS, isLoadingCount, isLoadingProgramsData, programResults, programsError])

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

  // Handle image upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    files.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        alert(`${file.name} is not an image file`)
        return
      }

      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        alert(`${file.name} is too large. Maximum size is 5MB.`)
        return
      }

      const reader = new FileReader()
      reader.onloadend = () => {
        const base64String = reader.result as string
        setUploadedImages((prev) => [...prev, base64String])
      }
      reader.readAsDataURL(file)
    })
  }

  // Remove image
  const handleRemoveImage = (index: number) => {
    setUploadedImages((prev) => prev.filter((_, i) => i !== index))
    if (thumbnailIndex === index) {
      setThumbnailIndex(null)
    } else if (thumbnailIndex !== null && thumbnailIndex > index) {
      setThumbnailIndex(thumbnailIndex - 1)
    }
  }

  // Upload images to backend after program creation
  const uploadProgramImages = async (programId: number) => {
    const VERIFICATION_SERVICE_URL = process.env.NEXT_PUBLIC_VERIFICATION_SERVICE_URL || 'http://localhost:3001'
    
    console.log(`[Image Upload] Starting upload for program ${programId}, ${uploadedImages.length} images`)
    
    if (uploadedImages.length === 0) {
      console.log('[Image Upload] No images to upload')
      return
    }
    
    for (let i = 0; i < uploadedImages.length; i++) {
      try {
        console.log(`[Image Upload] Uploading image ${i + 1}/${uploadedImages.length} for program ${programId}`)
        
        const response = await fetch(`${VERIFICATION_SERVICE_URL}/api/programs/${programId}/images`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            imageUrl: uploadedImages[i],
            thumbnailUrl: uploadedImages[i], // Use same image for thumbnail
            isThumbnail: i === thumbnailIndex,
          }),
        })

        if (!response.ok) {
          const errorText = await response.text()
          console.error(`[Image Upload] HTTP error ${response.status} for image ${i + 1}:`, errorText)
          continue
        }

        const data = await response.json()
        if (!data.success) {
          console.error(`[Image Upload] Failed to upload image ${i + 1}:`, data.error)
        } else {
          console.log(`[Image Upload] ✅ Successfully uploaded image ${i + 1}:`, data.data.id)
        }
      } catch (error: any) {
        console.error(`[Image Upload] Error uploading image ${i + 1}:`, error.message || error)
      }
    }
    
    console.log(`[Image Upload] Finished uploading images for program ${programId}`)
  }

  useEffect(() => {
    if (isSuccess && hash && !hasRefetchedRef.current) {
      hasRefetchedRef.current = true
      console.log('[ManagePrograms] ✅ Transaction confirmed! Invalidating cache...')
      
      // Get the newly created program ID (it's the last program)
      const fetchNewProgramId = async (imagesToUpload: string[] = [], thumbnailIdx: number | null = null) => {
        try {
          console.log('[CreateProgram] Fetching new program ID after creation...')
          const { createPublicClient, http } = await import('viem')
          const publicClient = createPublicClient({
            chain: { id: 31337, name: 'Hardhat Local' },
            transport: http('http://127.0.0.1:8545'),
          })

          const programCount = await publicClient.readContract({
            address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
            abi: ImpactCreditUSDCABI,
            functionName: 'getProgramCount',
          })

          const newProgramId = Number(programCount) - 1
          console.log(`[CreateProgram] New program ID: ${newProgramId} (total programs: ${programCount})`)

          // Upload images if any (using passed parameters, not state)
          if (imagesToUpload.length > 0) {
            console.log(`[CreateProgram] Uploading ${imagesToUpload.length} images for program ${newProgramId}`)
            // Upload images directly using the passed array
            const VERIFICATION_SERVICE_URL = process.env.NEXT_PUBLIC_VERIFICATION_SERVICE_URL || 'http://localhost:3001'
            
            for (let i = 0; i < imagesToUpload.length; i++) {
              try {
                console.log(`[Image Upload] Uploading image ${i + 1}/${imagesToUpload.length} for program ${newProgramId}`)
                
                const response = await fetch(`${VERIFICATION_SERVICE_URL}/api/programs/${newProgramId}/images`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({
                    imageUrl: imagesToUpload[i],
                    thumbnailUrl: imagesToUpload[i],
                    isThumbnail: i === thumbnailIdx,
                  }),
                })

                if (!response.ok) {
                  const errorText = await response.text()
                  console.error(`[Image Upload] HTTP error ${response.status} for image ${i + 1}:`, errorText)
                  continue
                }

                const data = await response.json()
                if (!data.success) {
                  console.error(`[Image Upload] Failed to upload image ${i + 1}:`, data.error)
                } else {
                  console.log(`[Image Upload] ✅ Successfully uploaded image ${i + 1}:`, data.data.id)
                }
              } catch (error: any) {
                console.error(`[Image Upload] Error uploading image ${i + 1}:`, error.message || error)
              }
            }
            
            console.log(`[Image Upload] Finished uploading images for program ${newProgramId}`)
          } else {
            console.log('[CreateProgram] No images to upload')
          }
        } catch (error: any) {
          console.error('[CreateProgram] Error fetching new program ID:', error.message || error)
        }
      }

      // Store images in a local variable before clearing state
      const imagesToUpload = [...uploadedImages]
      const thumbnailIdx = thumbnailIndex
      
      // Clear form and modal first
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
      setUploadedImages([])
      setThumbnailIndex(null)
      
      // Upload images after clearing state (using stored values)
      fetchNewProgramId(imagesToUpload, thumbnailIdx)
      
      // Invalidate React Query cache to trigger automatic refetch (much faster than manual fetch)
      setTimeout(() => {
        queryClient.invalidateQueries({ 
          queryKey: ['readContract', IMPACT_CREDIT_ADDRESS, 'getProgramCount'] 
        })
        queryClient.invalidateQueries({ 
          queryKey: ['readContracts', IMPACT_CREDIT_ADDRESS] 
        })
        hasRefetchedRef.current = false
      }, 2000) // Wait for block to be mined
    }
  }, [isSuccess, hash, IMPACT_CREDIT_ADDRESS, isConnected, queryClient])
  
  // Reset refetch flag when hash changes (new transaction)
  useEffect(() => {
    if (hash) {
      hasRefetchedRef.current = false
    }
  }, [hash])

  // Show error state if programs failed to load
  if (programsError && programs.length === 0 && !isLoadingPrograms) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <NetworkChecker />
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Manage Programs</h1>
            <p className="text-red-600 mb-4">Failed to load programs. Please check your connection and try again.</p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Retry
            </button>
          </div>
        </div>
      </main>
    )
  }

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
                      Description * (Markdown supported)
                    </label>
                    <textarea
                      required
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={6}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                      placeholder="Describe the program and its impact goals...&#10;&#10;You can use Markdown:&#10;* **Bold text**&#10;* *Italic text*&#10;* ## Headings&#10;* - Bullet points"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Supports Markdown formatting: **bold**, *italic*, headings, lists, etc.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Program Images (Optional)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageUpload}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Upload multiple images. Select one as thumbnail by clicking the star icon.
                    </p>

                    {uploadedImages.length > 0 && (
                      <div className="mt-4 grid grid-cols-3 gap-4">
                        {uploadedImages.map((image, index) => (
                          <div key={index} className="relative group">
                            <img
                              src={image}
                              alt={`Upload ${index + 1}`}
                              className="w-full h-32 object-cover rounded-lg border-2 border-gray-200"
                            />
                            <div className="absolute top-2 right-2 flex gap-1">
                              <button
                                type="button"
                                onClick={() => setThumbnailIndex(index)}
                                className={`p-1 rounded-full ${
                                  thumbnailIndex === index
                                    ? 'bg-yellow-400 text-yellow-900'
                                    : 'bg-white bg-opacity-80 text-gray-600 hover:bg-opacity-100'
                                }`}
                                title="Set as thumbnail"
                              >
                                ⭐
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveImage(index)}
                                className="p-1 rounded-full bg-red-500 text-white hover:bg-red-600"
                                title="Remove image"
                              >
                                ✕
                              </button>
                            </div>
                            {thumbnailIndex === index && (
                              <div className="absolute bottom-2 left-2 bg-yellow-400 text-yellow-900 text-xs px-2 py-1 rounded">
                                Thumbnail
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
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
