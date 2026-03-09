'use client'

import { useAccount, useReadContract } from 'wagmi'
import { useState, useEffect } from 'react'
import { ImpactCreditUSDCABI } from '../../../lib/contracts'
import { Calendar, Users, CheckCircle, Clock, Save, Plus, X, AlertCircle } from 'lucide-react'
import Link from 'next/link'
import { useUserRole } from '../../../hooks/useUserRole'
import { canRecordAttendance, roleLabels } from '../../../lib/roles'

const IMPACT_CREDIT_ADDRESS = process.env.NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS || ''
const VERIFICATION_API_URL = process.env.NEXT_PUBLIC_VERIFICATION_API_URL || 'http://localhost:3001'

interface AttendanceRecord {
  date: string
  present: boolean
  notes?: string
}

export default function AttendanceRecordingPage() {
  const { address, isConnected } = useAccount()
  const { role } = useUserRole()
  const [selectedProgramId, setSelectedProgramId] = useState<string>('')
  const [studentId, setStudentId] = useState('')
  const [enrolledStudents, setEnrolledStudents] = useState<string[]>([])
  const [isLoadingStudents, setIsLoadingStudents] = useState(false)
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  const canAccess = canRecordAttendance(role)

  // Fetch programs (simplified - would need to fetch from contract)
  const { data: programCount } = useReadContract({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'getProgramCount',
    query: {
      enabled: !!IMPACT_CREDIT_ADDRESS && isConnected,
    },
  })

  // Fetch enrolled students when program is selected
  useEffect(() => {
    const fetchEnrolledStudents = async () => {
      if (!selectedProgramId || !IMPACT_CREDIT_ADDRESS) {
        setEnrolledStudents([])
        return
      }

      setIsLoadingStudents(true)
      try {
        // Try to fetch from blockchain first
        const { createPublicClient, http, defineChain } = await import('viem')
        const localhost = defineChain({
          id: 31337,
          name: 'Hardhat Local',
          nativeCurrency: { decimals: 18, name: 'Ether', symbol: 'ETH' },
          rpcUrls: { default: { http: ['http://127.0.0.1:8545'] } },
        })

        const publicClient = createPublicClient({
          chain: localhost,
          transport: http('http://127.0.0.1:8545'),
        })

        const students = await publicClient.readContract({
          address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
          abi: ImpactCreditUSDCABI,
          functionName: 'getEnrolledStudents',
          args: [BigInt(selectedProgramId)],
        })

        if (students && Array.isArray(students)) {
          setEnrolledStudents(students as string[])
        }
      } catch (error) {
        console.error('[Attendance] Error fetching enrolled students:', error)
        // Fallback to verification service
        try {
          const response = await fetch(`${VERIFICATION_API_URL}/api/students/program/${selectedProgramId}`)
          if (response.ok) {
            const { data } = await response.json()
            setEnrolledStudents(data.map((s: any) => s.studentId))
          }
        } catch (err) {
          console.error('[Attendance] Error fetching from service:', err)
        }
      } finally {
        setIsLoadingStudents(false)
      }
    }

    fetchEnrolledStudents()
  }, [selectedProgramId, IMPACT_CREDIT_ADDRESS])

  const addAttendanceRecord = () => {
    const today = new Date().toISOString().split('T')[0]
    setAttendanceRecords([
      ...attendanceRecords,
      { date: today, present: true, notes: '' }
    ])
  }

  const removeAttendanceRecord = (index: number) => {
    setAttendanceRecords(attendanceRecords.filter((_, i) => i !== index))
  }

  const updateAttendanceRecord = (index: number, field: keyof AttendanceRecord, value: any) => {
    const updated = [...attendanceRecords]
    updated[index] = { ...updated[index], [field]: value }
    setAttendanceRecords(updated)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedProgramId || !studentId || attendanceRecords.length === 0) {
      setErrorMessage('Please fill in all required fields and add at least one attendance record')
      setSubmitStatus('error')
      return
    }

    setIsSubmitting(true)
    setSubmitStatus('idle')
    setErrorMessage('')

    try {
      const response = await fetch(`${VERIFICATION_API_URL}/api/attendance/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentId,
          programId: parseInt(selectedProgramId),
          attendanceRecords,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to submit attendance records' }))
        const errorMsg = errorData.error || errorData.details || 'Failed to submit attendance records'
        throw new Error(errorMsg)
      }

      const data = await response.json()
      setSubmitStatus('success')
      // Reset form after successful submission
      setTimeout(() => {
        setAttendanceRecords([])
        setStudentId('')
        setSelectedProgramId('')
        setSubmitStatus('idle')
      }, 3000)
    } catch (error: any) {
      setErrorMessage(error.message || 'Failed to submit attendance records')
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
            <h1 className="text-3xl font-bold text-gray-900 mb-4">Attendance Recording</h1>
            <p className="text-gray-600 mb-6">Please connect your wallet to record attendance</p>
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
                  This page is restricted to Teachers and Administrators only.
                </p>
                <p className="text-sm text-gray-500 mb-4">
                  Your current role: <strong>{roleLabels[role]}</strong>
                </p>
                <p className="text-sm text-gray-600">
                  Please contact an administrator to assign you the Teacher role if you need access to record attendance.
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Record Attendance</h1>
          <p className="text-gray-600">Submit daily attendance records for students</p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Users className="h-5 w-5 text-blue-600" />
            <h2 className="text-xl font-semibold">Layer 1: School Attendance Records</h2>
          </div>
          <p className="text-sm text-gray-600 mb-6">
            Teachers record daily attendance digitally. This data forms the foundation of the verification process.
          </p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Student ID (Anonymous Identifier) *
                </label>
                {isLoadingStudents ? (
                  <div className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500">
                    Loading enrolled students...
                  </div>
                ) : enrolledStudents.length > 0 ? (
                  <select
                    required
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select a student</option>
                    {enrolledStudents.map((id) => (
                      <option key={id} value={id}>
                        {id}
                      </option>
                    ))}
                  </select>
                ) : (
                  <>
                    <input
                      type="text"
                      required
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      className="w-full px-3 py-2 border border-yellow-300 rounded-lg focus:ring-2 focus:ring-yellow-500"
                      placeholder="e.g., PROG-0-STU-001"
                    />
                    <p className="mt-1 text-xs text-yellow-700">
                      ⚠️ No enrolled students found. Enter student ID manually or ensure credits are issued with student IDs first.
                    </p>
                  </>
                )}
                {enrolledStudents.length > 0 && (
                  <p className="mt-1 text-xs text-gray-500">
                    {enrolledStudents.length} enrolled student(s) found. Select from the list above.
                  </p>
                )}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-4">
                <label className="block text-sm font-medium text-gray-700">
                  Attendance Records *
                </label>
                <button
                  type="button"
                  onClick={addAttendanceRecord}
                  className="flex items-center px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Record
                </button>
              </div>

              {attendanceRecords.length === 0 ? (
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                  <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No attendance records added yet</p>
                  <p className="text-sm text-gray-500 mt-2">Click "Add Record" to start</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {attendanceRecords.map((record, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              Date *
                            </label>
                            <input
                              type="date"
                              required
                              value={record.date}
                              onChange={(e) => updateAttendanceRecord(index, 'date', e.target.value)}
                              className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              Status *
                            </label>
                            <select
                              required
                              value={record.present ? 'present' : 'absent'}
                              onChange={(e) => updateAttendanceRecord(index, 'present', e.target.value === 'present')}
                              className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                            >
                              <option value="present">Present</option>
                              <option value="absent">Absent</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              Notes (optional)
                            </label>
                            <input
                              type="text"
                              value={record.notes || ''}
                              onChange={(e) => updateAttendanceRecord(index, 'notes', e.target.value)}
                              className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                              placeholder="Additional notes"
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeAttendanceRecord(index)}
                          className="ml-4 p-1 text-red-600 hover:bg-red-50 rounded"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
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
                    Attendance records submitted successfully!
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
                disabled={isSubmitting || attendanceRecords.length === 0}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isSubmitting ? (
                  <>
                    <Clock className="h-4 w-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Submit Attendance
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-semibold text-blue-900 mb-2">About Attendance Recording</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Record daily attendance for each student</li>
            <li>• Mark students as Present or Absent</li>
            <li>• Add optional notes for context</li>
            <li>• Data is stored securely and used for verification</li>
          </ul>
        </div>
      </div>
    </main>
  )
}
