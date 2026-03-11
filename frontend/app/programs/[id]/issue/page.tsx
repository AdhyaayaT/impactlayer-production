'use client'

import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { useParams, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { ImpactCreditUSDCABI } from '../../../../lib/contracts'
import { ArrowLeft, Plus, Users, CheckCircle } from 'lucide-react'
import Link from 'next/link'

const IMPACT_CREDIT_ADDRESS = process.env.NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS || ''
const USDC_DECIMALS = 6

export default function IssueCreditsPage() {
  const params = useParams()
  const router = useRouter()
  const programId = params?.id ? Number(params.id) : null
  const { address, isConnected } = useAccount()
  const [creditCount, setCreditCount] = useState('1')
  const [isIssuer, setIsIssuer] = useState(false)
  const [studentIds, setStudentIds] = useState<string[]>([])
  const [isGeneratingIds, setIsGeneratingIds] = useState(false)
  const [enrolledStudents, setEnrolledStudents] = useState<string[]>([])
  const VERIFICATION_API_URL = process.env.NEXT_PUBLIC_VERIFICATION_API_URL || 'http://localhost:3001'

  // Fetch program details
  const { data: program, isLoading: isLoadingProgram, error: programError } = useReadContract({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'getProgram',
    args: programId !== null ? [BigInt(programId)] : undefined,
    query: {
      enabled: programId !== null && !!IMPACT_CREDIT_ADDRESS,
      staleTime: 30000, // Cache for 30 seconds
      retry: 2,
      retryDelay: 1000,
    },
  })

  // Check if connected address is the program issuer
  useEffect(() => {
    if (program && address) {
      setIsIssuer(program.issuer.toLowerCase() === address.toLowerCase())
    }
  }, [program, address])

  // Fetch enrolled students from blockchain (lazy load - only when needed)
  const { data: enrolledStudentsData, isLoading: isLoadingEnrolledStudents } = useReadContract({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'getEnrolledStudents',
    args: programId !== null ? [BigInt(programId)] : undefined,
    query: {
      enabled: programId !== null && !!IMPACT_CREDIT_ADDRESS && !!program, // Only fetch after program loads
      staleTime: 60000, // Cache for 60 seconds (enrolled students don't change often)
      refetchOnMount: false,
      retry: 1, // Only retry once for enrolled students
      retryDelay: 2000,
    },
  })

  useEffect(() => {
    if (enrolledStudentsData && Array.isArray(enrolledStudentsData)) {
      setEnrolledStudents(enrolledStudentsData as string[])
    }
  }, [enrolledStudentsData])

  // Generate student IDs
  const handleGenerateStudentIds = async () => {
    if (programId === null || programId === undefined) return

    setIsGeneratingIds(true)
    try {
      const response = await fetch(`${VERIFICATION_API_URL}/api/students/generate-ids`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          programId,
          count: parseInt(creditCount) || 1,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `HTTP ${response.status}: Failed to generate student IDs`)
      }

      const data = await response.json()
      if (!data.success) {
        throw new Error(data.error || 'Failed to generate student IDs')
      }

      const { studentIds } = data
      setStudentIds(studentIds)
      console.log('Generated student IDs:', studentIds)
    } catch (error: any) {
      console.error('Error generating student IDs:', error)
      alert(`Failed to generate student IDs: ${error.message}`)
    } finally {
      setIsGeneratingIds(false)
    }
  }

  const { writeContract, data: hash, isPending, error: writeError } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  })

  const handleIssueCredits = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!IMPACT_CREDIT_ADDRESS || programId === null) {
      alert('Contract address or program ID not configured')
      return
    }

    const count = parseInt(creditCount)
    if (count <= 0) {
      alert('Credit count must be greater than 0')
      return
    }

    if (program && Number(program.creditsIssued) + count > Number(program.totalCredits)) {
      alert(`Cannot issue ${count} credits. Only ${Number(program.totalCredits) - Number(program.creditsIssued)} credits remaining.`)
      return
    }

    // Check if student IDs are generated
    if (studentIds.length === 0) {
      alert('Please generate student IDs first')
      return
    }

    if (studentIds.length !== count) {
      alert(`Number of student IDs (${studentIds.length}) must match credit count (${count})`)
      return
    }

    writeContract({
      address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
      abi: ImpactCreditUSDCABI,
      functionName: 'issueCredits',
      args: [BigInt(programId), studentIds],
    })
  }

  useEffect(() => {
    if (isSuccess) {
      router.push(`/programs/${programId}`)
    }
  }, [isSuccess, router, programId])

  if (!isConnected) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Issue Credits</h1>
            <p className="text-gray-600 mb-6">Please connect your wallet to issue credits</p>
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

  if (isLoadingProgram) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Loading Program...</h1>
            <p className="text-gray-600">Fetching program details</p>
          </div>
        </div>
      </main>
    )
  }

  if (programError || !program) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Program Not Found</h1>
            <p className="text-red-600 mb-4">
              {programError ? 'Failed to load program. Please check your connection.' : 'Program does not exist.'}
            </p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Retry
              </button>
              <Link
                href="/programs/manage"
                className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                Back to Programs
              </Link>
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (!isIssuer) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Unauthorized</h1>
            <p className="text-gray-600 mb-6">
              Only the program issuer ({program.issuer}) can issue credits for this program.
            </p>
            <Link
              href={`/programs/${programId}`}
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Back to Program
            </Link>
          </div>
        </div>
      </main>
    )
  }

  const remainingCredits = Number(program.totalCredits) - Number(program.creditsIssued)
  const pricePerCredit = Number(program.pricePerCredit) / (10 ** USDC_DECIMALS)

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          href={`/programs/${programId}`}
          className="inline-flex items-center text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Program
        </Link>

        <div className="bg-white rounded-lg shadow-md p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Issue Credits</h1>
          <p className="text-gray-600 mb-6">Issue new impact credits for: <strong>{program.name}</strong></p>

          {/* Program Stats */}
          <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="text-sm text-gray-600">Total Credits</p>
              <p className="text-2xl font-bold">{program.totalCredits.toString()}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Credits Issued</p>
              <p className="text-2xl font-bold">{program.creditsIssued.toString()}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Remaining</p>
              <p className="text-2xl font-bold text-blue-600">{remainingCredits}</p>
            </div>
          </div>

          <form onSubmit={handleIssueCredits} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Number of Credits to Issue *
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  required
                  min="1"
                  max={remainingCredits}
                  value={creditCount}
                  onChange={(e) => {
                    setCreditCount(e.target.value)
                    setStudentIds([]) // Reset student IDs when count changes
                  }}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter number of credits"
                />
                <button
                  type="button"
                  onClick={handleGenerateStudentIds}
                  disabled={isGeneratingIds || !creditCount || parseInt(creditCount) <= 0}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isGeneratingIds ? 'Generating...' : 'Generate IDs'}
                </button>
              </div>
              <p className="mt-2 text-sm text-gray-600">
                Maximum: {remainingCredits} credits remaining
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Each credit will be assigned to an anonymous student identifier (e.g., PROG-0-STU-001)
              </p>
            </div>

            {studentIds.length > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h3 className="font-semibold text-green-900 mb-2">
                  ✓ Generated {studentIds.length} Student IDs:
                </h3>
                <div className="max-h-40 overflow-y-auto">
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    {studentIds.map((id, idx) => (
                      <div key={idx} className="bg-white px-2 py-1 rounded text-gray-700 font-mono text-xs">
                        {id}
                      </div>
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-xs text-green-700">
                  These anonymous IDs will be linked to credits. Teachers will use these IDs to record attendance.
                </p>
              </div>
            )}

            {isLoadingEnrolledStudents ? (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-semibold text-blue-900 mb-2">Loading Enrolled Students...</h3>
                <div className="text-sm text-blue-700">Fetching student list...</div>
              </div>
            ) : enrolledStudents.length > 0 ? (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-semibold text-blue-900 mb-2">
                  Already Enrolled Students ({enrolledStudents.length}):
                </h3>
                <div className="max-h-32 overflow-y-auto">
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    {enrolledStudents.slice(0, 30).map((id, idx) => (
                      <div key={idx} className="bg-white px-2 py-1 rounded text-gray-700 font-mono text-xs">
                        {id}
                      </div>
                    ))}
                    {enrolledStudents.length > 30 && (
                      <div className="col-span-3 text-xs text-blue-600 text-center py-2">
                        ... and {enrolledStudents.length - 30} more
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : null}

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-semibold text-blue-900 mb-2">Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-blue-700">Credits to Issue:</span>
                  <span className="font-semibold">{creditCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-700">Price per Credit:</span>
                  <span className="font-semibold">{pricePerCredit.toFixed(2)} USDC</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-blue-200">
                  <span className="text-blue-900 font-semibold">Total Value:</span>
                  <span className="font-bold text-lg">
                    {(parseFloat(creditCount || '0') * pricePerCredit).toFixed(2)} USDC
                  </span>
                </div>
              </div>
            </div>

            {writeError && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-800 text-sm">Error: {writeError.message}</p>
              </div>
            )}

            {isSuccess && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-green-800 text-sm font-semibold">
                  ✓ Credits issued successfully! Redirecting...
                </p>
              </div>
            )}

            <div className="flex gap-3">
              <Link
                href={`/programs/${programId}`}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-center"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isPending || isConfirming || parseInt(creditCount) > remainingCredits}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPending || isConfirming ? 'Issuing...' : 'Issue Credits'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  )
}
