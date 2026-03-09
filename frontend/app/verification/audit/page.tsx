'use client'

import { useAccount, useReadContract } from 'wagmi'
import { useState } from 'react'
import { ImpactCreditUSDCABI } from '../../../lib/contracts'
import { Shield, FileText, CheckCircle, Clock, Upload, AlertTriangle, AlertCircle } from 'lucide-react'
import Link from 'next/link'
import { useUserRole } from '../../../hooks/useUserRole'
import { canSubmitAudit, roleLabels } from '../../../lib/roles'

const IMPACT_CREDIT_ADDRESS = process.env.NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS || ''
const VERIFICATION_API_URL = process.env.NEXT_PUBLIC_VERIFICATION_API_URL || 'http://localhost:3001'

export default function AuditManagementPage() {
  const { isConnected } = useAccount()
  const { role } = useUserRole()
  const [selectedProgramId, setSelectedProgramId] = useState<string>('')
  const [attendanceRate, setAttendanceRate] = useState('')
  const [spotChecks, setSpotChecks] = useState('')
  const [verifiedAttendances, setVerifiedAttendances] = useState('')
  const [auditReport, setAuditReport] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  const canAccess = canSubmitAudit(role)

  // Fetch programs
  const { data: programCount } = useReadContract({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'getProgramCount',
    query: {
      enabled: !!IMPACT_CREDIT_ADDRESS && isConnected,
    },
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedProgramId || !attendanceRate || !spotChecks || !verifiedAttendances || !auditReport) {
      setErrorMessage('Please fill in all required fields')
      setSubmitStatus('error')
      return
    }

    const spotChecksNum = parseInt(spotChecks)
    const verifiedNum = parseInt(verifiedAttendances)
    const attendanceRateNum = parseFloat(attendanceRate)

    if (spotChecksNum <= 0 || verifiedNum < 0 || verifiedNum > spotChecksNum) {
      setErrorMessage('Invalid spot check data. Verified attendances cannot exceed spot checks.')
      setSubmitStatus('error')
      return
    }

    if (attendanceRateNum < 0 || attendanceRateNum > 100) {
      setErrorMessage('Attendance rate must be between 0 and 100')
      setSubmitStatus('error')
      return
    }

    setIsSubmitting(true)
    setSubmitStatus('idle')
    setErrorMessage('')

    try {
      const response = await fetch(`${VERIFICATION_API_URL}/api/attendance/audit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          programId: parseInt(selectedProgramId),
          auditReport,
          attendanceRate: attendanceRateNum,
          spotChecks: spotChecksNum,
          verifiedAttendances: verifiedNum,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to submit audit report' }))
        const errorMsg = errorData.error || errorData.details || 'Failed to submit audit report'
        // Provide helpful context
        if (errorMsg.includes('Missing required')) {
          throw new Error(`Please fill in all required fields: ${errorMsg}`)
        } else if (errorMsg.includes('Invalid')) {
          throw new Error(`Invalid data: ${errorMsg}`)
        } else {
          throw new Error(errorMsg)
        }
      }

      const data = await response.json()
      setSubmitStatus('success')
      
      // Reset form after successful submission
      setTimeout(() => {
        setSelectedProgramId('')
        setAttendanceRate('')
        setSpotChecks('')
        setVerifiedAttendances('')
        setAuditReport('')
        setSubmitStatus('idle')
      }, 3000)
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to submit audit report')
      setSubmitStatus('error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const calculatedRate = spotChecks && verifiedAttendances 
    ? ((parseInt(verifiedAttendances) / parseInt(spotChecks)) * 100).toFixed(1)
    : '0'

  if (!isConnected) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">Audit Management</h1>
            <p className="text-gray-600 mb-6">Please connect your wallet to submit audit reports</p>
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

  if (!canAccess) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-8">
            <div className="flex items-start gap-4 mb-6">
              <AlertCircle className="h-8 w-8 text-yellow-600 flex-shrink-0" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">Access Restricted</h1>
                <p className="text-gray-600 mb-4">
                  This page is restricted to Auditors and Administrators only.
                </p>
                <p className="text-sm text-gray-500 mb-4">
                  Your current role: <strong>{roleLabels[role]}</strong>
                </p>
                <p className="text-sm text-gray-600">
                  Please contact an administrator to assign you the Auditor role if you need access to submit audit reports.
                </p>
              </div>
            </div>
            <Link
              href="/verification"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Back to Verification Hub
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Submit Audit Report</h1>
          <p className="text-gray-600">Third-party auditors submit independent verification reports</p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="h-5 w-5 text-purple-600" />
            <h2 className="text-xl font-semibold">Layer 3: Independent Audits</h2>
          </div>
          <p className="text-sm text-gray-600 mb-6">
            Third-party partners perform random spot checks to verify attendance records. This provides an unbiased verification layer.
          </p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Program *
              </label>
              <select
                required
                value={selectedProgramId}
                onChange={(e) => setSelectedProgramId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select a program</option>
                {programCount && Array.from({ length: Number(programCount) }, (_, i) => (
                  <option key={i} value={i.toString()}>Program #{i}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Spot Checks Conducted *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={spotChecks}
                  onChange={(e) => setSpotChecks(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., 50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Verified Attendances *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  value={verifiedAttendances}
                  onChange={(e) => setVerifiedAttendances(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., 45"
                />
                {spotChecks && verifiedAttendances && (
                  <p className="mt-1 text-xs text-gray-500">
                    Verification Rate: {calculatedRate}%
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Overall Attendance Rate (%) *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  max="100"
                  step="0.1"
                  value={attendanceRate}
                  onChange={(e) => setAttendanceRate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., 85.5"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Audit Report *
              </label>
              <textarea
                required
                rows={6}
                value={auditReport}
                onChange={(e) => setAuditReport(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Provide detailed audit findings, methodology, and conclusions..."
              />
              <p className="mt-1 text-xs text-gray-500">
                Include methodology, findings, and any discrepancies noted
              </p>
            </div>

            {spotChecks && verifiedAttendances && parseInt(verifiedAttendances) > parseInt(spotChecks) && (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start">
                  <AlertTriangle className="h-5 w-5 text-yellow-600 mr-2 flex-shrink-0" />
                  <p className="text-yellow-800 text-sm">
                    Warning: Verified attendances cannot exceed spot checks conducted.
                  </p>
                </div>
              </div>
            )}

            {submitStatus === 'error' && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-800 text-sm">{errorMessage}</p>
              </div>
            )}

            {submitStatus === 'success' && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                  <p className="text-green-800 text-sm font-semibold">
                    Audit report submitted successfully!
                  </p>
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <Link
                href="/verification"
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-center"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isSubmitting ? (
                  <>
                    <Clock className="h-4 w-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Submit Audit Report
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <h3 className="font-semibold text-purple-900 mb-2">About Independent Audits</h3>
          <ul className="text-sm text-purple-800 space-y-1">
            <li>• Random spot checks verify attendance records</li>
            <li>• Provides unbiased third-party verification</li>
            <li>• Helps identify discrepancies or fraud</li>
            <li>• Critical for maintaining trust and transparency</li>
          </ul>
        </div>
      </div>
    </main>
  )
}
