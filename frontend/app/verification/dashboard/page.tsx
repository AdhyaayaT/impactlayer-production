'use client'

import { useAccount, useReadContract, useReadContracts, useSignMessage } from 'wagmi'
import { useState, useEffect } from 'react'
import { ImpactCreditUSDCABI } from '../../../lib/contracts'
import { 
  CheckCircle, 
  Clock, 
  XCircle, 
  Users, 
  FileText, 
  Shield, 
  Database,
  TrendingUp,
  AlertCircle,
  ArrowRight
} from 'lucide-react'
import Link from 'next/link'

const IMPACT_CREDIT_ADDRESS = process.env.NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS || ''
const VERIFICATION_API_URL = process.env.NEXT_PUBLIC_VERIFICATION_API_URL || 'http://localhost:3001'
const USDC_DECIMALS = 6

enum CreditStatus {
  Issued = 0,
  Purchased = 1,
  Verified = 2,
  Failed = 3,
}

interface VerificationLayer {
  name: string
  icon: any
  color: string
  status: 'complete' | 'pending' | 'not_started'
  description: string
}

export default function VerificationDashboardPage() {
  const { address, isConnected } = useAccount()
  const { signMessageAsync } = useSignMessage()
  const [selectedTokenId, setSelectedTokenId] = useState<string>('')
  const [verificationData, setVerificationData] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle')
  const [transactionHash, setTransactionHash] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string>('')

  // Fetch credit info
  const { data: creditInfo, error: creditInfoError } = useReadContract({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'getCreditInfo',
    args: selectedTokenId ? [BigInt(selectedTokenId)] : undefined,
    query: {
      enabled: !!selectedTokenId && !!IMPACT_CREDIT_ADDRESS && isConnected,
    },
  })

  // Debug: log creditInfo errors
  useEffect(() => {
    if (creditInfoError) {
      console.error('[Dashboard] CreditInfo error:', creditInfoError)
    }
    if (selectedTokenId && !creditInfo && !isLoading && creditInfoError) {
      console.error('[Dashboard] Failed to fetch credit info for token', selectedTokenId, ':', creditInfoError.message)
    }
  }, [creditInfoError, selectedTokenId, creditInfo, isLoading])

  // Fetch verification status from oracle
  useEffect(() => {
    if (!selectedTokenId) {
      setVerificationData(null)
      return
    }

    const fetchVerification = async () => {
      setIsLoading(true)
      try {
        const response = await fetch(`${VERIFICATION_API_URL}/api/verify/${selectedTokenId}`)
        if (response.ok) {
          const data = await response.json()
          // Check if credit doesn't exist
          if (data.data?.error === 'Credit does not exist') {
            setVerificationData({ ...data, creditNotFound: true })
          } else {
            setVerificationData(data)
          }
        } else {
          setVerificationData(null)
        }
      } catch (error) {
        console.error('Error fetching verification:', error)
        setVerificationData(null)
      } finally {
        setIsLoading(false)
      }
    }

    fetchVerification()
    
    // Auto-refresh every 5 seconds if there's a pending transaction
    const interval = setInterval(() => {
      if (submitStatus === 'pending') {
        fetchVerification()
      }
    }, 5000)
    
    return () => clearInterval(interval)
  }, [selectedTokenId, submitStatus])

  const handleAggregateAndSubmit = async () => {
    if (!selectedTokenId) {
      setErrorMessage('Please enter a token ID first')
      setSubmitStatus('error')
      return
    }

    if (!isConnected || !address) {
      setErrorMessage('Please connect your wallet first')
      setSubmitStatus('error')
      return
    }

    setIsSubmitting(true)
    setSubmitStatus('pending')
    setErrorMessage('')
    setTransactionHash(null)

    try {
      // Create message to sign
      const message = `Submit oracle verification for token ${selectedTokenId}\n\nTimestamp: ${Date.now()}\nAddress: ${address}`
      
      // Sign the message
      let signature: string
      try {
        signature = await signMessageAsync({ message })
      } catch (signError: any) {
        if (signError.message?.includes('User rejected')) {
          setErrorMessage('Signature rejected. Please sign the message to submit verification.')
        } else {
          setErrorMessage(`Failed to sign message: ${signError.message}`)
        }
        setSubmitStatus('error')
        setIsSubmitting(false)
        return
      }

      // Send request with signature
      const response = await fetch(`${VERIFICATION_API_URL}/api/verify/aggregate-and-submit/${selectedTokenId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          signature,
          message,
          address,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to submit verification' }))
        throw new Error(errorData.error || errorData.details || 'Failed to submit verification')
      }

      const data = await response.json()
      setTransactionHash(data.transactionHash)
      setSubmitStatus('success')
      
      // Refresh verification data
      setTimeout(() => {
        const fetchVerification = async () => {
          try {
            const res = await fetch(`${VERIFICATION_API_URL}/api/verify/${selectedTokenId}`)
            if (res.ok) {
              const verData = await res.json()
              setVerificationData(verData)
            }
          } catch (err) {
            console.error('Error refreshing verification:', err)
          }
        }
        fetchVerification()
      }, 2000)
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to submit verification to blockchain')
      setSubmitStatus('error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const getVerificationLayers = (): VerificationLayer[] => {
    if (!creditInfo) return []

    // Check if credit actually exists (if verification data has error, credit doesn't exist)
    if (verificationData?.data?.error === 'Credit does not exist') {
      return []
    }

    const status = creditInfo.status as CreditStatus
    const isVerified = creditInfo.verified || status === CreditStatus.Verified
    const isPurchased = status === CreditStatus.Purchased || status === CreditStatus.Verified
    
    // Get verification status from API data
    const verStatus = verificationData?.data?.verificationStatus || {}
    const onChainVerified = verificationData?.data?.onChainVerification?.verified || false

    return [
      {
        name: 'School Attendance Records',
        icon: Users,
        color: 'blue',
        status: verStatus.attendanceRecorded ? 'complete' : (isPurchased ? 'pending' : 'not_started'),
        description: 'Teachers record daily attendance digitally',
      },
      {
        name: 'Parent Confirmation',
        icon: FileText,
        color: 'green',
        status: verStatus.parentConfirmed ? 'complete' : (isPurchased ? 'pending' : 'not_started'),
        description: 'Parents verify attendance via SMS or mobile app',
      },
      {
        name: 'Independent Audits',
        icon: Shield,
        color: 'purple',
        status: verStatus.auditSubmitted ? 'complete' : (isPurchased ? 'pending' : 'not_started'),
        description: 'Third-party partners perform random spot checks',
      },
      {
        name: 'Oracle Submission',
        icon: Database,
        color: 'indigo',
        status: onChainVerified ? 'complete' : (isPurchased ? 'pending' : 'not_started'),
        description: 'Verified data is hashed and submitted to blockchain',
      },
    ]
  }

  const layers = getVerificationLayers()
  const overallStatus = creditInfo?.verified 
    ? 'verified' 
    : creditInfo?.status === CreditStatus.Purchased 
    ? 'pending' 
    : creditInfo?.status === CreditStatus.Failed
    ? 'failed'
    : 'not_started'

  if (!isConnected) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">Verification Dashboard</h1>
            <p className="text-gray-600 mb-6">Please connect your wallet to view verification status</p>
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Verification Dashboard</h1>
          <p className="text-gray-600">View verification status across all layers for impact credits</p>
        </div>

        {/* Token ID Input */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Enter Credit Token ID
          </label>
          <div className="flex gap-3">
            <input
              type="number"
              value={selectedTokenId}
              onChange={(e) => setSelectedTokenId(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., 1"
            />
            <Link
              href="/verification"
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Check Status
            </Link>
          </div>
        </div>

        {selectedTokenId && creditInfo && !verificationData?.creditNotFound && verificationData?.data?.error !== 'Credit does not exist' && (
          <>
            {/* Credit Overview */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-2xl font-semibold text-gray-900">
                    Credit #{selectedTokenId}
                  </h2>
                  <p className="text-gray-600 mt-1">{creditInfo.programName}</p>
                  <p className="text-sm text-gray-500 mt-1">{creditInfo.location}</p>
                </div>
                <div className="text-right">
                  {overallStatus === 'verified' && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Verified
                    </span>
                  )}
                  {overallStatus === 'pending' && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                      <Clock className="h-4 w-4 mr-1" />
                      Pending Verification
                    </span>
                  )}
                  {overallStatus === 'failed' && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
                      <XCircle className="h-4 w-4 mr-1" />
                      Failed
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">Price</p>
                  <p className="text-xl font-bold">
                    {(Number(creditInfo.price) / (10 ** USDC_DECIMALS)).toFixed(2)} USDC
                  </p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">Status</p>
                  <p className="text-xl font-bold capitalize">
                    {CreditStatus[creditInfo.status] || 'Unknown'}
                  </p>
                </div>
                {verificationData && (
                  <>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-600">Attendance Rate</p>
                      <p className="text-xl font-bold">
                        {verificationData.data?.calculatedAttendanceRate 
                          ? `${verificationData.data.calculatedAttendanceRate.toFixed(1)}%`
                          : verificationData.data?.onChainVerification?.attendanceRate
                          ? `${(verificationData.data.onChainVerification.attendanceRate / 10).toFixed(1)}%`
                          : 'N/A'}
                      </p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-600">Threshold</p>
                      <p className="text-xl font-bold">85%</p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Verification Layers */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-6">
              <h3 className="text-xl font-semibold mb-6">Verification Layers</h3>
              
              <div className="space-y-4">
                {layers.map((layer, index) => {
                  const LayerIcon = layer.icon
                  const isLast = index === layers.length - 1
                  
                  return (
                    <div key={layer.name} className="relative">
                      <div className="flex items-start">
                        {/* Status Indicator */}
                        <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${
                          layer.status === 'complete' 
                            ? `bg-${layer.color}-100` 
                            : layer.status === 'pending'
                            ? 'bg-yellow-100'
                            : 'bg-gray-100'
                        }`}>
                          {layer.status === 'complete' ? (
                            <CheckCircle className={`h-6 w-6 text-${layer.color}-600`} />
                          ) : layer.status === 'pending' ? (
                            <Clock className="h-6 w-6 text-yellow-600" />
                          ) : (
                            <AlertCircle className="h-6 w-6 text-gray-400" />
                          )}
                        </div>

                        {/* Content */}
                        <div className="ml-4 flex-1">
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-semibold text-gray-900">{layer.name}</h4>
                              <p className="text-sm text-gray-600 mt-1">{layer.description}</p>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                              layer.status === 'complete'
                                ? 'bg-green-100 text-green-800'
                                : layer.status === 'pending'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}>
                              {layer.status === 'complete' ? 'Complete' : layer.status === 'pending' ? 'Pending' : 'Not Started'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Connector Line */}
                      {!isLast && (
                        <div className="absolute left-6 top-12 bottom-0 w-0.5 bg-gray-200" />
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Submit to Blockchain Button */}
              {(() => {
                const oracleLayer = layers.find(l => l.name === 'Oracle Submission');
                const verStatus = verificationData?.data?.verificationStatus || {};
                return oracleLayer?.status !== 'complete' && 
                       verStatus.attendanceRecorded && 
                       verStatus.parentConfirmed && 
                       verStatus.auditSubmitted;
              })() && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold text-indigo-900 mb-2">Ready to Submit to Blockchain</h4>
                        <p className="text-sm text-indigo-700 mb-4">
                          All verification layers are complete. Submit the aggregated verification data to the blockchain to finalize the verification process.
                        </p>
                        {submitStatus === 'error' && errorMessage && (
                          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded">
                            <p className="text-sm text-red-800">{errorMessage}</p>
                          </div>
                        )}
                        {submitStatus === 'success' && transactionHash && (
                          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded">
                            <p className="text-sm text-green-800 font-semibold mb-1">✅ Submitted successfully!</p>
                            <p className="text-xs text-green-700">Transaction: {transactionHash.slice(0, 10)}...{transactionHash.slice(-8)}</p>
                          </div>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={handleAggregateAndSubmit}
                      disabled={isSubmitting || submitStatus === 'pending' || submitStatus === 'success'}
                      className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {isSubmitting || submitStatus === 'pending' ? (
                        <>
                          <Clock className="h-4 w-4 animate-spin" />
                          Submitting to Blockchain...
                        </>
                      ) : submitStatus === 'success' ? (
                        <>
                          <CheckCircle className="h-4 w-4" />
                          Submitted to Blockchain
                        </>
                      ) : (
                        <>
                          <Database className="h-4 w-4" />
                          Submit to Blockchain
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Link
                href="/verification/attendance"
                className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900">Record Attendance</h3>
                    <p className="text-sm text-gray-600 mt-1">Submit daily records</p>
                  </div>
                  <ArrowRight className="h-5 w-5 text-gray-400" />
                </div>
              </Link>

              <Link
                href="/verification/parent-confirm"
                className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900">Parent Confirmation</h3>
                    <p className="text-sm text-gray-600 mt-1">Verify attendance</p>
                  </div>
                  <ArrowRight className="h-5 w-5 text-gray-400" />
                </div>
              </Link>

              <Link
                href="/verification/audit"
                className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900">Submit Audit</h3>
                    <p className="text-sm text-gray-600 mt-1">Third-party verification</p>
                  </div>
                  <ArrowRight className="h-5 w-5 text-gray-400" />
                </div>
              </Link>
            </div>
          </>
        )}

        {selectedTokenId && !creditInfo && !isLoading && (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Credit Not Found</h3>
            <p className="text-gray-600">The credit with token ID {selectedTokenId} does not exist.</p>
          </div>
        )}

        {selectedTokenId && (verificationData?.creditNotFound || verificationData?.data?.error === 'Credit does not exist') && (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Credit Not Found</h3>
            <p className="text-gray-600">The credit with token ID {selectedTokenId} does not exist.</p>
            <p className="text-sm text-gray-500 mt-2">Please check the token ID and try again.</p>
          </div>
        )}

      </div>
    </main>
  )
}
