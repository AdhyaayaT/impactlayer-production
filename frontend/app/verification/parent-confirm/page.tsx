'use client'

import { useAccount } from 'wagmi'
import { useState } from 'react'
import { MessageSquare, Phone, CheckCircle, Clock, Send, AlertCircle } from 'lucide-react'
import Link from 'next/link'
import { useUserRole } from '../../../hooks/useUserRole'
import { canConfirmAttendance, roleLabels } from '../../../lib/roles'

const VERIFICATION_API_URL = process.env.NEXT_PUBLIC_VERIFICATION_API_URL || 'http://localhost:3001'

export default function ParentConfirmationPage() {
  const { isConnected } = useAccount()
  const { role } = useUserRole()
  const [studentId, setStudentId] = useState('')
  const [parentPhone, setParentPhone] = useState('')
  const [confirmed, setConfirmed] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  const canAccess = canConfirmAttendance(role)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!studentId || !parentPhone) {
      setErrorMessage('Please fill in all required fields')
      setSubmitStatus('error')
      return
    }

    // Validate phone number format (basic)
    const phoneRegex = /^\+?[1-9]\d{1,14}$/
    if (!phoneRegex.test(parentPhone.replace(/[\s-()]/g, ''))) {
      setErrorMessage('Please enter a valid phone number')
      setSubmitStatus('error')
      return
    }

    setIsSubmitting(true)
    setSubmitStatus('idle')
    setErrorMessage('')

    try {
      const response = await fetch(`${VERIFICATION_API_URL}/api/attendance/parent-confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentId,
          parentPhone: parentPhone.replace(/[\s-()]/g, ''), // Clean phone number
          confirmed,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to submit parent confirmation' }))
        const errorMsg = errorData.error || errorData.details || 'Failed to submit parent confirmation'
        throw new Error(errorMsg)
      }

      const data = await response.json()
      setSubmitStatus('success')
      
      // Reset form after successful submission
      setTimeout(() => {
        setStudentId('')
        setParentPhone('')
        setConfirmed(true)
        setSubmitStatus('idle')
      }, 3000)
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to submit parent confirmation')
      setSubmitStatus('error')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isConnected) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">Parent Confirmation</h1>
            <p className="text-gray-600 mb-6">Please connect your wallet to confirm attendance</p>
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
                  This page is restricted to Parents and Administrators only.
                </p>
                <p className="text-sm text-gray-500 mb-4">
                  Your current role: <strong>{roleLabels[role]}</strong>
                </p>
                <p className="text-sm text-gray-600">
                  Please contact an administrator to assign you the Parent role if you need access to confirm attendance.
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Parent Confirmation</h1>
          <p className="text-gray-600">Verify student attendance via SMS or mobile app</p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <MessageSquare className="h-5 w-5 text-green-600" />
            <h2 className="text-xl font-semibold">Layer 2: Parent Confirmation</h2>
          </div>
          <p className="text-sm text-gray-600 mb-6">
            Parents verify attendance records through SMS or mobile app. This adds a second layer of verification to ensure accuracy.
          </p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Student ID *
                </label>
                <input
                  type="text"
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., STU-001"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Parent Phone Number *
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="tel"
                    required
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="+1234567890"
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Include country code (e.g., +1 for US)
                </p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Confirmation Status *
              </label>
              <div className="space-y-2">
                <label className="flex items-center p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="confirmed"
                    checked={confirmed === true}
                    onChange={() => setConfirmed(true)}
                    className="mr-3"
                  />
                  <div>
                    <div className="font-medium text-green-700">✓ Confirm Attendance</div>
                    <div className="text-sm text-gray-600">I confirm my child attended school as recorded</div>
                  </div>
                </label>
                <label className="flex items-center p-4 border-2 border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                  <input
                    type="radio"
                    name="confirmed"
                    checked={confirmed === false}
                    onChange={() => setConfirmed(false)}
                    className="mr-3"
                  />
                  <div>
                    <div className="font-medium text-red-700">✗ Dispute Attendance</div>
                    <div className="text-sm text-gray-600">I dispute the attendance records</div>
                  </div>
                </label>
              </div>
            </div>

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
                    Parent confirmation submitted successfully! An SMS confirmation will be sent.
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
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isSubmitting ? (
                  <>
                    <Clock className="h-4 w-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Submit Confirmation
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <h3 className="font-semibold text-green-900 mb-2">About Parent Confirmation</h3>
          <ul className="text-sm text-green-800 space-y-1">
            <li>• Parents receive SMS notifications for attendance verification</li>
            <li>• Can confirm or dispute attendance records</li>
            <li>• Adds transparency and accountability to the process</li>
            <li>• Disputes trigger additional review processes</li>
          </ul>
        </div>
      </div>
    </main>
  )
}
