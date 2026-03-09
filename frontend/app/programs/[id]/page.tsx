'use client'

import { useAccount, useReadContract, useReadContracts } from 'wagmi'
import { useParams } from 'next/navigation'
import { useState, useEffect } from 'react'
import { ImpactCreditUSDCABI } from '../../../lib/contracts'
import { MapPin, DollarSign, Users, CheckCircle, Clock, TrendingUp, ArrowLeft, Plus } from 'lucide-react'
import Link from 'next/link'

const IMPACT_CREDIT_ADDRESS = process.env.NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS || ''
const USDC_DECIMALS = 6

export default function ProgramDetailsPage() {
  const params = useParams()
  const programId = params?.id ? Number(params.id) : null
  const { address, isConnected } = useAccount()
  const [programCredits, setProgramCredits] = useState<number[]>([])
  const [isIssuer, setIsIssuer] = useState(false)

  // Fetch program details
  const { data: program, isLoading: isLoadingProgram } = useReadContract({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'getProgram',
    args: programId !== null ? [BigInt(programId)] : undefined,
    query: {
      enabled: programId !== null && !!IMPACT_CREDIT_ADDRESS,
    },
  })

  // Fetch program credits
  const { data: credits } = useReadContract({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'getProgramCredits',
    args: programId !== null ? [BigInt(programId)] : undefined,
    query: {
      enabled: programId !== null && !!IMPACT_CREDIT_ADDRESS,
    },
  })

  useEffect(() => {
    if (credits && Array.isArray(credits)) {
      setProgramCredits(credits.map((id: bigint) => Number(id)))
    }
  }, [credits])

  useEffect(() => {
    if (program && address) {
      setIsIssuer(program.issuer.toLowerCase() === address.toLowerCase())
    }
  }, [program, address])

  // Fetch credit info for all credits in the program
  const creditContracts = programCredits.slice(0, 50).map((tokenId) => ({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'getCreditInfo' as const,
    args: [BigInt(tokenId)],
  }))

  const { data: creditsInfo } = useReadContracts({
    contracts: creditContracts,
    query: {
      enabled: programCredits.length > 0 && !!IMPACT_CREDIT_ADDRESS,
    },
  })

  if (isLoadingProgram) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600">Loading program details...</p>
          </div>
        </div>
      </main>
    )
  }

  if (!program) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Program Not Found</h1>
            <p className="text-gray-600 mb-6">The program you're looking for doesn't exist.</p>
            <Link
              href="/"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Back to Homepage
            </Link>
          </div>
        </div>
      </main>
    )
  }

  const pricePerCredit = Number(program.pricePerCredit) / (10 ** USDC_DECIMALS)
  const purchaseProgress = program.totalCredits > 0 
    ? (Number(program.creditsPurchased) / Number(program.totalCredits)) * 100 
    : 0
  const verificationRate = program.creditsPurchased > 0
    ? (Number(program.creditsVerified) / Number(program.creditsPurchased)) * 100
    : 0

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          href="/"
          className="inline-flex items-center text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Programs
        </Link>

        {/* Program Header */}
        <div className="bg-white rounded-lg shadow-md p-8 mb-6">
          <div className="flex justify-between items-start mb-4">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 mb-4">{program.name}</h1>
              <p className="text-gray-600 text-lg mb-6">{program.description}</p>
            </div>
            <div className="flex gap-3">
              <Link
                href={`/programs/${programId}/progress`}
                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                <TrendingUp className="h-5 w-5 mr-2" />
                View Progress
              </Link>
              {isIssuer && (
                <Link
                  href={`/programs/${programId}/issue`}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Issue Credits
                </Link>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            <div className="flex items-center">
              <MapPin className="h-5 w-5 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Location</p>
                <p className="font-semibold">{program.location}</p>
              </div>
            </div>
            <div className="flex items-center">
              <DollarSign className="h-5 w-5 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Price per Credit</p>
                <p className="font-semibold">{pricePerCredit.toFixed(2)} USDC</p>
              </div>
            </div>
            <div className="flex items-center">
              <Users className="h-5 w-5 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Total Credits</p>
                <p className="font-semibold">{program.totalCredits.toString()}</p>
              </div>
            </div>
            <div className="flex items-center">
              <CheckCircle className="h-5 w-5 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Verified</p>
                <p className="font-semibold">{program.creditsVerified.toString()}</p>
              </div>
            </div>
          </div>

          {/* Progress Bars */}
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>Purchase Progress</span>
                <span>{program.creditsPurchased.toString()} / {program.totalCredits.toString()}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-blue-600 h-3 rounded-full transition-all"
                  style={{ width: `${purchaseProgress}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>Verification Rate</span>
                <span>{verificationRate.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-green-600 h-3 rounded-full transition-all"
                  style={{ width: `${verificationRate}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-600">Credits Issued</p>
                <p className="text-2xl font-bold">{program.creditsIssued.toString()}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <DollarSign className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-600">Credits Purchased</p>
                <p className="text-2xl font-bold">{program.creditsPurchased.toString()}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <CheckCircle className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-600">Credits Verified</p>
                <p className="text-2xl font-bold">{program.creditsVerified.toString()}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <TrendingUp className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm text-gray-600">Status</p>
                <p className="text-lg font-semibold">
                  {program.active ? 'Active' : 'Inactive'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Credits List */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Available Credits</h2>
          {programCredits.length === 0 ? (
            <p className="text-gray-600">No credits issued yet for this program.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {programCredits.slice(0, 12).map((tokenId) => {
                const creditInfo = creditsInfo?.find((result, index) => 
                  result.status === 'success' && programCredits[index] === tokenId
                )
                const credit = creditInfo?.status === 'success' ? creditInfo.result : null
                const status = credit ? (credit as any).status : 0
                const isAvailable = status === 0 // Issued status

                return (
                  <div
                    key={tokenId}
                    className={`border rounded-lg p-4 ${
                      isAvailable ? 'border-blue-200 bg-blue-50' : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold">Credit #{tokenId}</span>
                      {isAvailable ? (
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          Available
                        </span>
                      ) : (
                        <span className="text-xs bg-gray-100 text-gray-800 px-2 py-1 rounded">
                          {status === 1 ? 'Purchased' : status === 2 ? 'Verified' : 'Failed'}
                        </span>
                      )}
                    </div>
                    {credit && (
                      <div className="text-xs text-gray-600">
                        Price: {pricePerCredit.toFixed(2)} USDC
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
