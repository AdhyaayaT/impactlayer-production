'use client'

import { useState } from 'react'
import { useAccount } from 'wagmi'
import { CheckCircle, XCircle, Clock, Users, MessageSquare, Shield, Database, ArrowRight } from 'lucide-react'
import Link from 'next/link'

const VERIFICATION_API_URL = process.env.NEXT_PUBLIC_VERIFICATION_API_URL || 'http://localhost:3001'

export default function VerificationPage() {
  const { address, isConnected } = useAccount()
  const [tokenId, setTokenId] = useState('')
  const [verificationStatus, setVerificationStatus] = useState<any>(null)

  const checkVerification = async () => {
    if (!tokenId) return
    
    try {
      const response = await fetch(`${VERIFICATION_API_URL}/api/verify/${tokenId}`)
      const result = await response.json()
      
      if (result.success && result.data) {
        // Transform the API response to match the expected format
        const data = result.data
        const onChainVerification = data.onChainVerification || {}
        const verificationStatus = data.verificationStatus || {}
        
        setVerificationStatus({
          tokenId: data.tokenId,
          verified: onChainVerification.verified || false,
          attendanceRate: onChainVerification.attendanceRate 
            ? (onChainVerification.attendanceRate / 10).toFixed(1) // Convert from integer (890 = 89.0%)
            : '0',
          attendanceRecorded: verificationStatus.attendanceRecorded || false,
          parentConfirmed: verificationStatus.parentConfirmed || false,
          auditSubmitted: verificationStatus.auditSubmitted || false,
          onChainVerified: verificationStatus.onChainVerified || false,
          attendance: data.attendance || [],
          parentConfirmation: data.parentConfirmation || null,
          audits: data.audits || [],
        })
      } else {
        setVerificationStatus({
          error: result.error || 'Failed to fetch verification status'
        })
      }
    } catch (error: any) {
      console.error('Error checking verification:', error)
      setVerificationStatus({
        error: error.message || 'Failed to check verification status'
      })
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Verification Hub</h1>
        <p className="text-gray-600 mb-8">Access all verification modules and check credit status</p>

        {/* Verification Modules Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Link
            href="/verification/attendance"
            className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
              <ArrowRight className="h-5 w-5 text-gray-400" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Record Attendance</h3>
            <p className="text-sm text-gray-600">Layer 1: Submit daily attendance records</p>
          </Link>

          <Link
            href="/verification/parent-confirm"
            className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <MessageSquare className="h-6 w-6 text-green-600" />
              </div>
              <ArrowRight className="h-5 w-5 text-gray-400" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Parent Confirmation</h3>
            <p className="text-sm text-gray-600">Layer 2: Verify attendance via SMS</p>
          </Link>

          <Link
            href="/verification/audit"
            className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <Shield className="h-6 w-6 text-purple-600" />
              </div>
              <ArrowRight className="h-5 w-5 text-gray-400" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Submit Audit</h3>
            <p className="text-sm text-gray-600">Layer 3: Third-party verification</p>
          </Link>

          <Link
            href="/verification/dashboard"
            className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center">
                <Database className="h-6 w-6 text-indigo-600" />
              </div>
              <ArrowRight className="h-5 w-5 text-gray-400" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Verification Dashboard</h3>
            <p className="text-sm text-gray-600">View all verification layers and status</p>
          </Link>
        </div>

        {/* Quick Status Check */}
        {isConnected && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Quick Status Check</h2>
            <div className="flex gap-4">
              <input
                type="number"
                placeholder="Enter Token ID"
                value={tokenId}
                onChange={(e) => setTokenId(e.target.value)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={checkVerification}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Check Status
              </button>
            </div>

            {verificationStatus && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                {verificationStatus.error ? (
                  <div className="text-red-600">
                    <p className="font-semibold">Error:</p>
                    <p>{verificationStatus.error}</p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-4 mb-4">
                      {verificationStatus.verified ? (
                        <CheckCircle className="h-8 w-8 text-green-600" />
                      ) : (
                        <Clock className="h-8 w-8 text-yellow-600" />
                      )}
                      <div>
                        <h3 className="text-lg font-semibold">
                          Token #{verificationStatus.tokenId}
                        </h3>
                        <p className="text-sm text-gray-600">
                          Status: {verificationStatus.verified ? 'Verified' : 'Pending'}
                        </p>
                      </div>
                    </div>
                    
                    {/* Verification Layers Status */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                      <div className="bg-white p-3 rounded">
                        <p className="text-xs text-gray-600 mb-1">Attendance</p>
                        {verificationStatus.attendanceRecorded ? (
                          <CheckCircle className="h-5 w-5 text-green-600" />
                        ) : (
                          <Clock className="h-5 w-5 text-gray-400" />
                        )}
                      </div>
                      <div className="bg-white p-3 rounded">
                        <p className="text-xs text-gray-600 mb-1">Parent Confirm</p>
                        {verificationStatus.parentConfirmed ? (
                          <CheckCircle className="h-5 w-5 text-green-600" />
                        ) : (
                          <Clock className="h-5 w-5 text-gray-400" />
                        )}
                      </div>
                      <div className="bg-white p-3 rounded">
                        <p className="text-xs text-gray-600 mb-1">Audit</p>
                        {verificationStatus.auditSubmitted ? (
                          <CheckCircle className="h-5 w-5 text-green-600" />
                        ) : (
                          <Clock className="h-5 w-5 text-gray-400" />
                        )}
                      </div>
                      <div className="bg-white p-3 rounded">
                        <p className="text-xs text-gray-600 mb-1">On-Chain</p>
                        {verificationStatus.onChainVerified ? (
                          <CheckCircle className="h-5 w-5 text-green-600" />
                        ) : (
                          <Clock className="h-5 w-5 text-gray-400" />
                        )}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-600">Attendance Rate</p>
                        <p className="text-2xl font-bold">{verificationStatus.attendanceRate}%</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Threshold</p>
                        <p className="text-2xl font-bold">85%</p>
                      </div>
                    </div>
                    <Link
                      href={`/verification/dashboard?tokenId=${tokenId}`}
                      className="mt-4 inline-block text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      View Full Dashboard →
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Verification Layers Info */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Multi-Layer Verification System</h2>
          <p className="text-gray-600 mb-6">
            ImpactLayer uses a four-layer verification system to ensure accuracy and transparency:
          </p>
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-blue-600 font-semibold">1</span>
              </div>
              <div>
                <h3 className="font-semibold">School Attendance Records</h3>
                <p className="text-sm text-gray-600">Teachers record daily attendance digitally</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                <span className="text-green-600 font-semibold">2</span>
              </div>
              <div>
                <h3 className="font-semibold">Parent Confirmation</h3>
                <p className="text-sm text-gray-600">Parents verify attendance via SMS or mobile app</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                <span className="text-purple-600 font-semibold">3</span>
              </div>
              <div>
                <h3 className="font-semibold">Independent Audits</h3>
                <p className="text-sm text-gray-600">Third-party partners perform random spot checks</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
                <span className="text-indigo-600 font-semibold">4</span>
              </div>
              <div>
                <h3 className="font-semibold">Oracle Submission</h3>
                <p className="text-sm text-gray-600">Verified data is hashed and submitted to blockchain</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
