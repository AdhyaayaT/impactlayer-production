import { ethers } from 'ethers';

interface AttendanceRecord {
  date: string;
  present: boolean;
}

interface VerificationInput {
  tokenId: number;
  attendanceData: AttendanceRecord[];
  parentConfirmations?: { [key: string]: boolean };
  auditData?: {
    spotChecks: number;
    verifiedAttendances: number;
  };
}

interface VerificationResult {
  attendanceRate: number;
  verified: boolean;
  hash: string;
}

/**
 * Calculate attendance rate from records
 * Assumes 4-month academic term (~80 school days)
 */
export async function verifyAttendance(
  input: VerificationInput
): Promise<VerificationResult> {
  const { attendanceData, parentConfirmations, auditData } = input;

  // Calculate base attendance rate from records
  const totalDays = attendanceData.length;
  const presentDays = attendanceData.filter((r) => r.present).length;
  let attendanceRate = (presentDays / totalDays) * 100;

  // Apply parent confirmation adjustments (if available)
  if (parentConfirmations) {
    const parentConfirmCount = Object.values(parentConfirmations).filter(
      (c) => c === true
    ).length;
    const parentTotal = Object.keys(parentConfirmations).length;
    const parentConfirmationRate = (parentConfirmCount / parentTotal) * 100;

    // Weighted average: 70% attendance records, 30% parent confirmation
    attendanceRate = attendanceRate * 0.7 + parentConfirmationRate * 0.3;
  }

  // Apply audit adjustments (if available)
  if (auditData) {
    const auditVerificationRate =
      (auditData.verifiedAttendances / auditData.spotChecks) * 100;
    
    // If audit shows significant discrepancy, adjust
    if (Math.abs(auditVerificationRate - attendanceRate) > 10) {
      // Weighted average: 60% records, 40% audit
      attendanceRate = attendanceRate * 0.6 + auditVerificationRate * 0.4;
    }
  }

  // Round to nearest integer
  attendanceRate = Math.round(attendanceRate);

  // Hash the verification data
  const verificationData = {
    attendanceData,
    parentConfirmations,
    auditData,
    attendanceRate,
    timestamp: new Date().toISOString(),
  };

  const hash = ethers.keccak256(
    ethers.toUtf8Bytes(JSON.stringify(verificationData))
  );

  return {
    attendanceRate,
    verified: attendanceRate >= 85, // 85% threshold
    hash,
  };
}
