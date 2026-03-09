'use client'

import { useAccount, useReadContract } from 'wagmi'
import { useState, useEffect } from 'react'
import { ImpactCreditUSDCABI } from '../../../../lib/contracts'
import { TrendingUp, Users, CheckCircle, Clock, AlertCircle, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { createPublicClient, http, defineChain } from 'viem'

const IMPACT_CREDIT_ADDRESS = process.env.NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS || ''
const VERIFICATION_API_URL = process.env.NEXT_PUBLIC_VERIFICATION_API_URL || 'http://localhost:3001'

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

interface StudentProgress {
  studentId: string
  totalDays: number
  presentDays: number
  attendancePercent: number
  status: 'on-track' | 'at-risk' | 'below-threshold'
  lastUpdated: string
}

export default function ProgramProgressPage({ params }: { params: { id: string } }) {
  const { address, isConnected } = useAccount()
  const [program, setProgram] = useState<any>(null)
  const [studentProgress, setStudentProgress] = useState<StudentProgress[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState({
    totalStudents: 0,
    onTrack: 0,
    atRisk: 0,
    belowThreshold: 0,
    averageAttendance: 0,
  })

  const programId = parseInt(params.id)

  // Fetch program details
  const { data: programData } = useReadContract({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'getProgram',
    args: [BigInt(programId)],
    query: {
      enabled: !!IMPACT_CREDIT_ADDRESS && isConnected && !isNaN(programId),
    },
  })

  useEffect(() => {
    if (programData) {
      setProgram(programData)
    }
  }, [programData])

  // Fetch attendance data and calculate progress
  useEffect(() => {
    const fetchProgress = async () => {
      if (!programId || isNaN(programId)) {
        setIsLoading(false)
        return
      }

      setIsLoading(true)
      try {
        // Fetch attendance records from verification service
        const response = await fetch(`${VERIFICATION_API_URL}/api/attendance/program/${programId}`)
        if (!response.ok) {
          throw new Error('Failed to fetch attendance data')
        }

        const { data: attendanceData } = await response.json()

        // Calculate progress per student
        const studentMap = new Map<string, { total: number; present: number; lastDate: string }>()

        attendanceData.forEach((submission: any) => {
          const { studentId, records } = submission

          if (!studentMap.has(studentId)) {
            studentMap.set(studentId, { total: 0, present: 0, lastDate: '' })
          }

          const student = studentMap.get(studentId)!
          records.forEach((record: any) => {
            student.total++
            if (record.present) {
              student.present++
            }
            if (record.date > student.lastDate) {
              student.lastDate = record.date
            }
          })
        })

        // Convert to progress array
        const threshold = program?.attendanceThreshold ? Number(program.attendanceThreshold) : 85
        const progress: StudentProgress[] = Array.from(studentMap.entries()).map(([studentId, data]) => {
          const attendancePercent = data.total > 0 ? (data.present / data.total) * 100 : 0
          let status: 'on-track' | 'at-risk' | 'below-threshold'
          
          if (attendancePercent >= threshold) {
            status = 'on-track'
          } else if (attendancePercent >= threshold - 5) {
            status = 'at-risk'
          } else {
            status = 'below-threshold'
          }

          return {
            studentId,
            totalDays: data.total,
            presentDays: data.present,
            attendancePercent: Math.round(attendancePercent * 100) / 100,
            status,
            lastUpdated: data.lastDate,
          }
        })

        // Sort by attendance percentage (highest first)
        progress.sort((a, b) => b.attendancePercent - a.attendancePercent)

        setStudentProgress(progress)

        // Calculate statistics
        const totalStudents = progress.length
        const onTrack = progress.filter(p => p.status === 'on-track').length
        const atRisk = progress.filter(p => p.status === 'at-risk').length
        const belowThreshold = progress.filter(p => p.status === 'below-threshold').length
        const averageAttendance = totalStudents > 0
          ? progress.reduce((sum, p) => sum + p.attendancePercent, 0) / totalStudents
          : 0

        setStats({
          totalStudents,
          onTrack,
          atRisk,
          belowThreshold,
          averageAttendance: Math.round(averageAttendance * 100) / 100,
        })
      } catch (error) {
        console.error('[Progress] Error fetching progress:', error)
      } finally {
        setIsLoading(false)
      }
    }

    if (program) {
      fetchProgress()
      // Refresh every 30 seconds
      const interval = setInterval(fetchProgress, 30000)
      return () => clearInterval(interval)
    }
  }, [programId, program])

  if (!isConnected) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">Program Progress</h1>
            <p className="text-gray-600 mb-6">Please connect your wallet to view progress</p>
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

  if (isLoading || !program) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4 animate-spin" />
            <p className="text-gray-600">Loading program progress...</p>
          </div>
        </div>
      </main>
    )
  }

  const threshold = program.attendanceThreshold ? Number(program.attendanceThreshold) : 85

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6">
          <Link
            href={`/programs/${programId}`}
            className="inline-flex items-center text-blue-600 hover:text-blue-700 mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Program
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{program.name} - Progress Dashboard</h1>
          <p className="text-gray-600">
            Real-time attendance tracking and progress monitoring
          </p>
          <div className="mt-2 text-sm text-gray-500">
            Threshold: <strong>{threshold}%</strong> attendance required
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-blue-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Total Students</p>
                <p className="text-2xl font-bold">{stats.totalStudents}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <CheckCircle className="h-8 w-8 text-green-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">On Track (≥{threshold}%)</p>
                <p className="text-2xl font-bold text-green-600">{stats.onTrack}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {stats.totalStudents > 0 ? Math.round((stats.onTrack / stats.totalStudents) * 100) : 0}% of total
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <AlertCircle className="h-8 w-8 text-yellow-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">At Risk ({threshold - 5}-{threshold - 1}%)</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.atRisk}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <TrendingUp className="h-8 w-8 text-blue-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Average Attendance</p>
                <p className="text-2xl font-bold">{stats.averageAttendance.toFixed(1)}%</p>
              </div>
            </div>
          </div>
        </div>

        {/* Progress Visualization */}
        {stats.totalStudents > 0 && (
          <div className="bg-white rounded-lg shadow p-6 mb-8">
            <h2 className="text-xl font-semibold mb-4">Overall Progress</h2>
            <div className="space-y-2">
              <div className="flex justify-between text-sm mb-1">
                <span>Students meeting threshold ({threshold}%+)</span>
                <span className="font-semibold">
                  {stats.onTrack} / {stats.totalStudents} ({Math.round((stats.onTrack / stats.totalStudents) * 100)}%)
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-4">
                <div
                  className="bg-green-600 h-4 rounded-full transition-all duration-300"
                  style={{ width: `${(stats.onTrack / stats.totalStudents) * 100}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Student Progress Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold">Student Progress</h2>
            <p className="text-sm text-gray-600 mt-1">
              Individual attendance tracking (updates every 30 seconds)
            </p>
          </div>

          {studentProgress.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p>No attendance records found yet.</p>
              <p className="text-sm mt-2">Teachers can start recording attendance to see progress here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Student ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Attendance
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Days Recorded
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Last Updated
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {studentProgress.map((student) => (
                    <tr key={student.studentId}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {student.studentId}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-24 bg-gray-200 rounded-full h-2 mr-3">
                            <div
                              className={`h-2 rounded-full ${
                                student.attendancePercent >= threshold
                                  ? 'bg-green-600'
                                  : student.attendancePercent >= threshold - 5
                                  ? 'bg-yellow-500'
                                  : 'bg-red-500'
                              }`}
                              style={{ width: `${Math.min(student.attendancePercent, 100)}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium">
                            {student.attendancePercent.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {student.presentDays} / {student.totalDays} days
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            student.status === 'on-track'
                              ? 'bg-green-100 text-green-800'
                              : student.status === 'at-risk'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {student.status === 'on-track'
                            ? 'On Track'
                            : student.status === 'at-risk'
                            ? 'At Risk'
                            : 'Below Threshold'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {student.lastUpdated
                          ? new Date(student.lastUpdated).toLocaleDateString()
                          : 'Never'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
