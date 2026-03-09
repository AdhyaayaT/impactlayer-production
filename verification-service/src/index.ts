import express from 'express';
import cors from 'cors';
import { ethers } from 'ethers';
import dotenv from 'dotenv';
import { VerificationOracleABI } from './abis/VerificationOracle';
import { verifyAttendance } from './services/attendanceVerifier';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;
const RPC_URL = process.env.RPC_URL || 'http://localhost:8545';
const VERIFICATION_ORACLE_ADDRESS = process.env.VERIFICATION_ORACLE_ADDRESS || '';
const PRIVATE_KEY = process.env.PRIVATE_KEY || '';

// Initialize provider and signer
const provider = new ethers.JsonRpcProvider(RPC_URL);
const signer = new ethers.Wallet(PRIVATE_KEY, provider);
const verificationOracle = new ethers.Contract(
  VERIFICATION_ORACLE_ADDRESS,
  VerificationOracleABI,
  signer
);

/**
 * Layer 1: School Attendance Records
 * Teachers submit attendance data through this endpoint
 */
app.post('/api/attendance/submit', async (req, res) => {
  try {
    const { studentId, programId, attendanceRecords } = req.body;
    
    // Validate attendance data
    if (!studentId || !programId || !attendanceRecords) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Store attendance records (would be stored in database)
    // For PoC, we'll just return success
    res.json({
      success: true,
      message: 'Attendance records submitted',
      studentId,
      programId,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Layer 2: Parent Confirmation
 * Parents verify attendance through SMS/mobile
 */
app.post('/api/attendance/parent-confirm', async (req, res) => {
  try {
    const { studentId, parentPhone, confirmed } = req.body;
    
    if (!studentId || !parentPhone) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Store parent confirmation (would integrate with SMS service)
    res.json({
      success: true,
      message: 'Parent confirmation recorded',
      studentId,
      confirmed,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Layer 3: Independent Audit Submission
 * Third-party auditors submit audit reports
 */
app.post('/api/attendance/audit', async (req, res) => {
  try {
    const { programId, auditReport, attendanceRate } = req.body;
    
    if (!programId || !auditReport || attendanceRate === undefined) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Store audit report
    res.json({
      success: true,
      message: 'Audit report submitted',
      programId,
      attendanceRate,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Layer 4: Oracle Submission to Blockchain
 * Aggregates all verification layers and submits to blockchain
 */
app.post('/api/verify/submit-to-blockchain', async (req, res) => {
  try {
    const { tokenId, attendanceData, parentConfirmations, auditData } = req.body;
    
    if (!tokenId || !attendanceData) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Aggregate verification data from all layers
    const verificationResult = await verifyAttendance({
      tokenId,
      attendanceData,
      parentConfirmations,
      auditData,
    });

    // Hash the verification data
    const attendanceHash = ethers.keccak256(
      ethers.toUtf8Bytes(JSON.stringify(attendanceData))
    );
    const parentConfirmationHash = parentConfirmations
      ? ethers.keccak256(ethers.toUtf8Bytes(JSON.stringify(parentConfirmations)))
      : ethers.ZeroHash;
    const auditHash = auditData
      ? ethers.keccak256(ethers.toUtf8Bytes(JSON.stringify(auditData)))
      : ethers.ZeroHash;

    // Submit to blockchain
    const tx = await verificationOracle.submitVerification(
      tokenId,
      attendanceHash,
      parentConfirmationHash,
      auditHash,
      verificationResult.attendanceRate
    );

    await tx.wait();

    res.json({
      success: true,
      message: 'Verification submitted to blockchain',
      transactionHash: tx.hash,
      attendanceRate: verificationResult.attendanceRate,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get verification status for a credit
 */
app.get('/api/verify/:tokenId', async (req, res) => {
  try {
    const { tokenId } = req.params;
    const verification = await verificationOracle.getVerification(tokenId);
    
    res.json({
      tokenId,
      verified: verification.verified,
      attendanceRate: verification.attendanceRate.toString(),
      timestamp: verification.timestamp.toString(),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Verification service running on port ${PORT}`);
  console.log(`Oracle address: ${VERIFICATION_ORACLE_ADDRESS}`);
});
