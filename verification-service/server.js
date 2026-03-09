const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Twilio SMS integration (optional - works without credentials for development)
let twilioClient = null;
try {
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    const twilio = require('twilio');
    twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    console.log('✅ Twilio SMS integration enabled');
  } else {
    console.log('⚠️  Twilio credentials not found. SMS features will be simulated.');
  }
} catch (error) {
  console.log('⚠️  Twilio not installed. Run: npm install twilio');
}

// Blockchain integration (ethers.js)
let ethers = null;
let verificationOracle = null;
let provider = null;
let signer = null;

try {
  ethers = require('ethers');
  
  const RPC_URL = process.env.RPC_URL || 'http://localhost:8545';
  const VERIFICATION_ORACLE_ADDRESS = process.env.VERIFICATION_ORACLE_ADDRESS || '';
  const PRIVATE_KEY = process.env.PRIVATE_KEY || '';
  
  if (VERIFICATION_ORACLE_ADDRESS && PRIVATE_KEY) {
    provider = new ethers.JsonRpcProvider(RPC_URL);
    signer = new ethers.Wallet(PRIVATE_KEY, provider);
    
    // VerificationOracle ABI (minimal - just what we need)
    const VerificationOracleABI = [
      'function submitVerification(uint256 tokenId, bytes32 attendanceHash, bytes32 parentConfirmationHash, bytes32 auditHash, uint256 attendanceRate) external',
      'function getVerification(uint256 tokenId) external view returns (tuple(uint256 tokenId, bytes32 attendanceHash, bytes32 parentConfirmationHash, bytes32 auditHash, uint256 attendanceRate, uint256 timestamp, bool verified))',
    ];
    
    verificationOracle = new ethers.Contract(
      VERIFICATION_ORACLE_ADDRESS,
      VerificationOracleABI,
      signer
    );
    
    console.log('✅ Blockchain integration enabled');
    console.log(`   RPC: ${RPC_URL}`);
    console.log(`   Oracle: ${VERIFICATION_ORACLE_ADDRESS}`);
  } else {
    console.log('⚠️  Blockchain credentials not found. Blockchain submission disabled.');
    console.log('   Set VERIFICATION_ORACLE_ADDRESS and PRIVATE_KEY in .env to enable');
  }
} catch (error) {
  console.log('⚠️  ethers.js not installed. Run: npm install ethers');
  console.log('   Blockchain submission will be disabled.');
}

const app = express();
const PORT = process.env.PORT || 3001;
const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE_NUMBER || '';

// Middleware
app.use(cors());
app.use(express.json());

// In-memory storage (in production, use a database)
const attendanceRecords = [];
const parentConfirmations = [];
const auditReports = [];
const parentPhoneNumbers = {}; // studentId => phoneNumber
const studentEnrollments = {}; // programId => [studentIds]
const studentMetadata = {}; // studentId => { programId, enrolledAt, notes }

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'verification-service', port: PORT });
});

// ============================================
// STUDENT ENROLLMENT
// ============================================

// Generate anonymous student IDs for a program
app.post('/api/students/generate-ids', (req, res) => {
  try {
    const { programId, count } = req.body;

    if (!programId || !count || count <= 0) {
      return res.status(400).json({ 
        error: 'Missing required fields: programId, count' 
      });
    }

    const programIdStr = programId.toString();
    if (!studentEnrollments[programIdStr]) {
      studentEnrollments[programIdStr] = [];
    }

    const existingCount = studentEnrollments[programIdStr].length;
    const studentIds = [];

    for (let i = 1; i <= count; i++) {
      const studentId = `PROG-${programId}-STU-${String(existingCount + i).padStart(3, '0')}`;
      studentIds.push(studentId);
      
      // Store metadata
      studentMetadata[studentId] = {
        programId: parseInt(programId),
        enrolledAt: new Date().toISOString(),
        notes: '',
      };
    }

    // Add to enrollments
    studentEnrollments[programIdStr].push(...studentIds);

    console.log(`[Enrollment] Generated ${count} student IDs for Program ${programId}`);

    res.json({
      success: true,
      message: `Generated ${count} anonymous student IDs`,
      studentIds,
      programId: parseInt(programId),
    });
  } catch (error) {
    console.error('[Enrollment] Error:', error);
    res.status(500).json({ error: 'Failed to generate student IDs', details: error.message });
  }
});

// Get enrolled students for a program
app.get('/api/students/program/:programId', (req, res) => {
  try {
    const { programId } = req.params;
    const students = studentEnrollments[programId] || [];

    // Enrich with metadata
    const enriched = students.map(studentId => ({
      studentId,
      ...studentMetadata[studentId],
    }));

    res.json({
      success: true,
      data: enriched,
      count: enriched.length,
    });
  } catch (error) {
    console.error('[Enrollment] Error:', error);
    res.status(500).json({ error: 'Failed to fetch enrolled students' });
  }
});

// Get student metadata
app.get('/api/students/:studentId', (req, res) => {
  try {
    const { studentId } = req.params;
    const metadata = studentMetadata[studentId];

    if (!metadata) {
      return res.status(404).json({ error: 'Student not found' });
    }

    res.json({
      success: true,
      data: {
        studentId,
        ...metadata,
      },
    });
  } catch (error) {
    console.error('[Enrollment] Error:', error);
    res.status(500).json({ error: 'Failed to fetch student data' });
  }
});

// ============================================
// ATTENDANCE RECORDING (Teacher)
// ============================================

// Submit attendance records
app.post('/api/attendance/submit', (req, res) => {
  try {
    const { studentId, programId, attendanceRecords: records } = req.body;

    if (!studentId || programId === undefined || !records || records.length === 0) {
      return res.status(400).json({ 
        error: 'Missing required fields: studentId, programId, attendanceRecords' 
      });
    }

    // Store attendance records
    const submission = {
      id: Date.now().toString(),
      studentId,
      programId: parseInt(programId),
      records: records.map(record => ({
        date: record.date,
        present: record.present,
        notes: record.notes || '',
      })),
      submittedAt: new Date().toISOString(),
    };

    attendanceRecords.push(submission);

    console.log(`[Attendance] Submitted: Student ${studentId}, Program ${programId}, ${records.length} records`);

    res.json({
      success: true,
      message: 'Attendance records submitted successfully',
      submissionId: submission.id,
      data: submission,
    });
  } catch (error) {
    console.error('[Attendance] Error:', error);
    res.status(500).json({ error: 'Failed to submit attendance records', details: error.message });
  }
});

// Get attendance records for a student
app.get('/api/attendance/student/:studentId', (req, res) => {
  try {
    const { studentId } = req.params;
    const records = attendanceRecords.filter(r => r.studentId === studentId);
    res.json({ success: true, data: records });
  } catch (error) {
    console.error('[Attendance] Error:', error);
    res.status(500).json({ error: 'Failed to fetch attendance records' });
  }
});

// Get attendance records for a program
app.get('/api/attendance/program/:programId', (req, res) => {
  try {
    const { programId } = req.params;
    const records = attendanceRecords.filter(r => r.programId === parseInt(programId));
    res.json({ success: true, data: records });
  } catch (error) {
    console.error('[Attendance] Error:', error);
    res.status(500).json({ error: 'Failed to fetch attendance records' });
  }
});

// ============================================
// PARENT CONFIRMATION
// ============================================

// Register parent phone number for SMS notifications
app.post('/api/parent/register-phone', (req, res) => {
  try {
    const { studentId, phoneNumber } = req.body;

    if (!studentId || !phoneNumber) {
      return res.status(400).json({ 
        error: 'Missing required fields: studentId, phoneNumber' 
      });
    }

    parentPhoneNumbers[studentId] = phoneNumber;
    console.log(`[Parent] Registered phone for Student ${studentId}: ${phoneNumber}`);

    res.json({
      success: true,
      message: 'Phone number registered successfully',
      studentId,
      phoneNumber,
    });
  } catch (error) {
    console.error('[Parent] Error:', error);
    res.status(500).json({ error: 'Failed to register phone number', details: error.message });
  }
});

// Send SMS to parent for weekly confirmation
app.post('/api/parent/send-sms', async (req, res) => {
  try {
    const { studentId, programId, weekNumber } = req.body;

    if (!studentId || !programId) {
      return res.status(400).json({ 
        error: 'Missing required fields: studentId, programId' 
      });
    }

    const phoneNumber = parentPhoneNumbers[studentId];
    if (!phoneNumber) {
      return res.status(404).json({ 
        error: 'Phone number not registered for this student' 
      });
    }

    const message = `ImpactLayer: Please confirm your child's attendance for week ${weekNumber || 'this week'}. Reply YES to confirm or NO if they were absent. Program ID: ${programId}`;

    if (twilioClient && TWILIO_PHONE_NUMBER) {
      // Send real SMS via Twilio
      const messageResult = await twilioClient.messages.create({
        body: message,
        from: TWILIO_PHONE_NUMBER,
        to: phoneNumber,
      });

      console.log(`[SMS] Sent to ${phoneNumber}: ${messageResult.sid}`);

      res.json({
        success: true,
        message: 'SMS sent successfully',
        messageSid: messageResult.sid,
        phoneNumber,
      });
    } else {
      // Simulate SMS for development
      console.log(`[SMS] [SIMULATED] Would send to ${phoneNumber}: ${message}`);
      res.json({
        success: true,
        message: 'SMS simulated (Twilio not configured)',
        phoneNumber,
        simulated: true,
      });
    }
  } catch (error) {
    console.error('[SMS] Error:', error);
    res.status(500).json({ error: 'Failed to send SMS', details: error.message });
  }
});

// Webhook endpoint for receiving SMS responses (Twilio)
app.post('/api/parent/sms-webhook', (req, res) => {
  try {
    const { From, Body } = req.body; // Twilio webhook format

    if (!From || !Body) {
      return res.status(400).json({ error: 'Missing From or Body in webhook' });
    }

    const phoneNumber = From.replace('+', ''); // Remove + prefix
    const response = Body.trim().toUpperCase();

    // Find student by phone number
    const studentId = Object.keys(parentPhoneNumbers).find(
      id => parentPhoneNumbers[id] === phoneNumber || parentPhoneNumbers[id] === `+${phoneNumber}`
    );

    if (!studentId) {
      console.log(`[SMS] Unknown phone number: ${phoneNumber}`);
      return res.status(404).json({ error: 'Phone number not registered' });
    }

    // Parse response (YES/NO)
    const confirmed = response === 'YES' || response === 'Y' || response.startsWith('YES');

    // Create confirmation from SMS
    const confirmation = {
      id: Date.now().toString(),
      studentId,
      confirmed: confirmed,
      notes: `SMS confirmation: ${Body}`,
      confirmedAt: new Date().toISOString(),
      source: 'sms',
    };

    parentConfirmations.push(confirmation);

    console.log(`[SMS] Received confirmation from ${phoneNumber} (Student ${studentId}): ${confirmed ? 'YES' : 'NO'}`);

    // Respond to Twilio (optional)
    res.type('text/xml');
    res.send(`
      <Response>
        <Message>Thank you! Your confirmation has been recorded.</Message>
      </Response>
    `);
  } catch (error) {
    console.error('[SMS] Webhook error:', error);
    res.status(500).json({ error: 'Failed to process SMS webhook', details: error.message });
  }
});

// Submit parent confirmation (web interface or SMS)
app.post('/api/parent/confirm', (req, res) => {
  try {
    const { studentId, programId, tokenId, confirmed, notes } = req.body;

    if (!studentId || programId === undefined || tokenId === undefined || confirmed === undefined) {
      return res.status(400).json({ 
        error: 'Missing required fields: studentId, programId, tokenId, confirmed' 
      });
    }

    const confirmation = {
      id: Date.now().toString(),
      studentId,
      programId: parseInt(programId),
      tokenId: parseInt(tokenId),
      confirmed: Boolean(confirmed),
      notes: notes || '',
      confirmedAt: new Date().toISOString(),
      source: 'web',
    };

    parentConfirmations.push(confirmation);

    console.log(`[Parent] Confirmed: Student ${studentId}, Token ${tokenId}, Confirmed: ${confirmed}`);

    res.json({
      success: true,
      message: 'Parent confirmation submitted successfully',
      confirmationId: confirmation.id,
      data: confirmation,
    });
  } catch (error) {
    console.error('[Parent] Error:', error);
    res.status(500).json({ error: 'Failed to submit parent confirmation', details: error.message });
  }
});

// Get parent confirmations for a token
app.get('/api/parent/token/:tokenId', (req, res) => {
  try {
    const { tokenId } = req.params;
    const confirmations = parentConfirmations.filter(c => c.tokenId === parseInt(tokenId));
    res.json({ success: true, data: confirmations });
  } catch (error) {
    console.error('[Parent] Error:', error);
    res.status(500).json({ error: 'Failed to fetch parent confirmations' });
  }
});

// Parent confirmation endpoint (matches frontend expectation)
// This endpoint accepts studentId, parentPhone, and confirmed
app.post('/api/attendance/parent-confirm', (req, res) => {
  try {
    const { studentId, parentPhone, confirmed } = req.body;

    if (!studentId || !parentPhone || confirmed === undefined) {
      return res.status(400).json({ 
        error: 'Missing required fields: studentId, parentPhone, confirmed' 
      });
    }

    // Register phone number if not already registered
    if (!parentPhoneNumbers[studentId]) {
      parentPhoneNumbers[studentId] = parentPhone.replace(/[\s-()]/g, '');
      console.log(`[Parent] Registered phone for Student ${studentId}: ${parentPhone}`);
    }

    // Get student metadata to find programId
    const metadata = studentMetadata[studentId];
    const programId = metadata ? metadata.programId : null;

    // Create confirmation record
    // Note: tokenId is optional here since we're confirming by studentId
    const confirmation = {
      id: Date.now().toString(),
      studentId,
      programId: programId || null,
      tokenId: null, // Will be set when linked to a credit
      confirmed: Boolean(confirmed),
      notes: `Phone: ${parentPhone}`,
      confirmedAt: new Date().toISOString(),
      source: 'web',
      parentPhone: parentPhone.replace(/[\s-()]/g, ''),
    };

    parentConfirmations.push(confirmation);

    console.log(`[Parent] Confirmed via /api/attendance/parent-confirm: Student ${studentId}, Confirmed: ${confirmed}`);

    res.json({
      success: true,
      message: 'Parent confirmation submitted successfully',
      confirmationId: confirmation.id,
      data: confirmation,
    });
  } catch (error) {
    console.error('[Parent] Error:', error);
    res.status(500).json({ error: 'Failed to submit parent confirmation', details: error.message });
  }
});

// ============================================
// AUDIT REPORTS (Auditor)
// ============================================

// Submit audit report
// Accepts two formats:
// 1. Frontend format: { programId, auditReport, attendanceRate, spotChecks, verifiedAttendances }
// 2. API format: { programId, tokenId, auditData, findings, recommendation }
app.post('/api/attendance/audit', (req, res) => {
  try {
    console.log('[Audit] Received request:', JSON.stringify(req.body, null, 2));
    
    const { 
      programId, 
      tokenId, 
      auditData, 
      findings, 
      recommendation,
      // Frontend format fields
      auditReport,
      attendanceRate,
      spotChecks,
      verifiedAttendances,
    } = req.body;

    // Validate programId (can be 0, so check for null/undefined specifically)
    if (programId === null || programId === undefined || programId === '') {
      return res.status(400).json({ 
        error: 'Missing required field: programId',
        received: req.body
      });
    }

    let audit;

    // Handle frontend format (program-level audit without tokenId)
    if (auditReport !== undefined || attendanceRate !== undefined || spotChecks !== undefined) {
      // Check for empty strings and validate values
      const hasAuditReport = auditReport && typeof auditReport === 'string' && auditReport.trim() !== '';
      const hasAttendanceRate = attendanceRate !== undefined && attendanceRate !== null && attendanceRate !== '';
      const hasSpotChecks = spotChecks !== undefined && spotChecks !== null && spotChecks !== '';
      const hasVerifiedAttendances = verifiedAttendances !== undefined && verifiedAttendances !== null && verifiedAttendances !== '';
      
      if (!hasAuditReport || !hasAttendanceRate || !hasSpotChecks || !hasVerifiedAttendances) {
        return res.status(400).json({ 
          error: 'Missing required fields: programId, auditReport, attendanceRate, spotChecks, verifiedAttendances',
          received: {
            programId,
            hasAuditReport,
            attendanceRate,
            spotChecks,
            verifiedAttendances,
            types: {
              programId: typeof programId,
              auditReport: typeof auditReport,
              attendanceRate: typeof attendanceRate,
              spotChecks: typeof spotChecks,
              verifiedAttendances: typeof verifiedAttendances,
            }
          }
        });
      }

      // Convert frontend format to auditData structure (handle string numbers)
      const spotChecksNum = typeof spotChecks === 'string' ? parseInt(spotChecks) : Number(spotChecks);
      const verifiedNum = typeof verifiedAttendances === 'string' ? parseInt(verifiedAttendances) : Number(verifiedAttendances);
      const attendanceRateNum = typeof attendanceRate === 'string' ? parseFloat(attendanceRate) : Number(attendanceRate);

      // Validate parsed numbers
      if (isNaN(spotChecksNum) || isNaN(verifiedNum) || isNaN(attendanceRateNum)) {
        return res.status(400).json({ 
          error: 'Invalid numeric values for spotChecks, verifiedAttendances, or attendanceRate',
          received: { spotChecks, verifiedAttendances, attendanceRate }
        });
      }

      const convertedAuditData = {
        spotChecks: spotChecksNum,
        verifiedAttendances: verifiedNum,
        attendanceRate: attendanceRateNum,
        report: typeof auditReport === 'string' ? auditReport.trim() : String(auditReport),
      };

      audit = {
        id: Date.now().toString(),
        programId: parseInt(programId),
        tokenId: tokenId ? parseInt(tokenId) : null, // tokenId is optional for program-level audits
        auditData: convertedAuditData,
        findings: findings || [],
        recommendation: recommendation || auditReport, // Use auditReport as recommendation if not provided
        submittedAt: new Date().toISOString(),
      };
    } else {
      // Handle API format (with tokenId and auditData)
      if (tokenId === undefined || !auditData) {
        return res.status(400).json({ 
          error: 'Missing required fields: programId, tokenId, auditData' 
        });
      }

      audit = {
        id: Date.now().toString(),
        programId: parseInt(programId),
        tokenId: parseInt(tokenId),
        auditData,
        findings: findings || [],
        recommendation: recommendation || '',
        submittedAt: new Date().toISOString(),
      };
    }

    auditReports.push(audit);

    console.log(`[Audit] Submitted: Program ${audit.programId}, Token ${audit.tokenId || 'N/A'}`);

    res.json({
      success: true,
      message: 'Audit report submitted successfully',
      auditId: audit.id,
      data: audit,
    });
  } catch (error) {
    console.error('[Audit] Error:', error);
    res.status(500).json({ error: 'Failed to submit audit report', details: error.message });
  }
});

// Get audit reports for a token
app.get('/api/audit/token/:tokenId', (req, res) => {
  try {
    const { tokenId } = req.params;
    const audits = auditReports.filter(a => a.tokenId === parseInt(tokenId));
    res.json({ success: true, data: audits });
  } catch (error) {
    console.error('[Audit] Error:', error);
    res.status(500).json({ error: 'Failed to fetch audit reports' });
  }
});

// ============================================
// VERIFICATION DASHBOARD
// ============================================

// Get verification status for a token
app.get('/api/verify/:tokenId', async (req, res) => {
  try {
    const { tokenId } = req.params;
    const tokenIdNum = parseInt(tokenId);

    // Try to get studentId from blockchain if available - REQUIRED to verify token exists
    let studentId = null;
    let programId = null;
    let creditExists = false;
    
    if (verificationOracle && provider) {
      try {
        // Get credit info from ImpactCreditUSDC contract
        const ImpactCreditUSDCABI = [
          'function getCreditInfo(uint256 tokenId) external view returns (tuple(uint256 programId, string programName, string location, uint256 price, string studentId, uint8 status, uint256 purchaseTime, address purchaser, bool verified, uint256 verificationTime))',
        ];
        
        const IMPACT_CREDIT_ADDRESS = process.env.IMPACT_CREDIT_USDC_ADDRESS || 
          '0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9';
        
        const impactCredit = new ethers.Contract(
          IMPACT_CREDIT_ADDRESS,
          ImpactCreditUSDCABI,
          provider
        );
        
        const creditInfo = await impactCredit.getCreditInfo(tokenIdNum);
        programId = Number(creditInfo.programId);
        
        // Check if credit actually exists
        // Valid credits have: programName not empty, price > 0, and programId >= 0
        // Note: programId can be 0 (first program), so we check >= 0, not > 0
        const hasValidProgramName = creditInfo.programName && creditInfo.programName.trim() !== '';
        const hasValidPrice = creditInfo.price && Number(creditInfo.price) > 0;
        const hasValidProgramId = programId >= 0; // Program IDs start at 0
        
        if (hasValidProgramId && hasValidProgramName && hasValidPrice) {
          creditExists = true;
          
          // Extract studentId - handle BigInt serialization issue
          // studentId is a string field in the contract (5th field, index 4: programId, programName, location, price, studentId, ...)
          // Try accessing it directly first
          try {
            // Access by property name
            if (creditInfo.studentId && typeof creditInfo.studentId === 'string') {
              const studentIdValue = creditInfo.studentId.trim();
              if (studentIdValue && studentIdValue !== '') {
                studentId = studentIdValue;
              }
            }
            
            // If still null, try accessing by index (studentId is 4th index: 0=programId, 1=programName, 2=location, 3=price, 4=studentId)
            if (!studentId && Array.isArray(creditInfo) && creditInfo.length > 4) {
              const studentIdValue = String(creditInfo[4]).trim();
              if (studentIdValue && studentIdValue !== '' && studentIdValue !== '0' && studentIdValue !== '0x') {
                studentId = studentIdValue;
              }
            }
            
            // Also try accessing as object property (ethers.js returns tuples as objects)
            if (!studentId && creditInfo[4] && typeof creditInfo[4] === 'string') {
              studentId = creditInfo[4].trim();
            }
          } catch (err) {
            console.log(`[Verify] Error extracting studentId: ${err.message}`);
          }
          
          console.log(`[Verify] Token ${tokenIdNum}: programId=${programId}, studentId=${studentId || 'null'}`);
        } else {
          // Credit doesn't exist (programId is 0 or programName is empty)
          console.log(`[Verify] Token ${tokenIdNum} does not exist (invalid programId or empty programName)`);
          creditExists = false;
        }
      } catch (err) {
        // If we can't fetch credit info, assume it doesn't exist
        console.log(`[Verify] Could not fetch credit info from blockchain: ${err.message}`);
        console.log(`[Verify] Token ${tokenIdNum} likely does not exist`);
        creditExists = false;
      }
    } else {
      // If blockchain integration is not available, we can't verify token existence
      // Return error to prevent showing incorrect data
      return res.status(503).json({ 
        success: false,
        error: 'Blockchain integration not available. Cannot verify token existence.',
        data: null
      });
    }

    // If credit doesn't exist, return empty data with error flag
    if (!creditExists) {
      return res.json({
        success: true,
        data: {
          tokenId: tokenIdNum,
          attendance: null,
          parentConfirmation: null,
          audits: null,
          onChainVerification: null,
          verificationStatus: {
            attendanceRecorded: false,
            parentConfirmed: false,
            auditSubmitted: false,
            onChainVerified: false,
          },
          error: 'Credit does not exist',
        },
      });
    }

    // Get all related data - ONLY if credit exists
    // Attendance records are stored by studentId, not tokenId
    // So we look up by studentId directly
    let attendance = [];
    if (studentId) {
      attendance = attendanceRecords.filter(r => {
        const match = r.studentId === studentId;
        if (match) {
          console.log(`[Verify] Found attendance for studentId ${studentId}:`, r.id);
        }
        return match;
      });
      console.log(`[Verify] Looking for attendance with studentId="${studentId}", found ${attendance.length} records out of ${attendanceRecords.length} total`);
      if (attendanceRecords.length > 0) {
        console.log(`[Verify] Available studentIds in attendanceRecords:`, [...new Set(attendanceRecords.map(r => r.studentId))]);
      }
    }
    
    // Fallback: if no studentId but we have programId, try to find any attendance for the program
    // (This should rarely happen, but helps with backwards compatibility)
    if (attendance.length === 0 && programId !== null && !studentId) {
      attendance = attendanceRecords.filter(r => r.programId === programId);
    }
    
    // DO NOT fall back to programId for attendance - only use studentId
    // This prevents showing data from other students in the same program
    
    // Parent confirmations: try by tokenId, then studentId
    let parentConf = parentConfirmations.filter(c => c.tokenId === tokenIdNum);
    if (parentConf.length === 0 && studentId) {
      parentConf = parentConfirmations.filter(c => c.studentId === studentId);
    }
    
    // Audit reports: try by tokenId first, then programId (audits are program-level)
    let audits = auditReports.filter(a => a.tokenId === tokenIdNum);
    if (audits.length === 0 && programId !== null) {
      audits = auditReports.filter(a => a.programId === programId);
    }

    // Try to get on-chain verification status if blockchain is enabled
    let onChainVerification = null;
    if (verificationOracle) {
      try {
        const verification = await verificationOracle.getVerification(tokenIdNum);
        onChainVerification = {
          verified: verification.verified,
          attendanceRate: Number(verification.attendanceRate),
          timestamp: Number(verification.timestamp),
        };
      } catch (err) {
        // Not verified on-chain yet, that's okay
        console.log(`[Verify] No on-chain verification for token ${tokenIdNum}`);
      }
    }

    res.json({
      success: true,
      data: {
        tokenId: tokenIdNum,
        studentId: studentId, // Include studentId in response
        programId: programId,  // Include programId in response
        attendance: attendance.length > 0 ? attendance : null,
        parentConfirmation: parentConf.length > 0 ? parentConf[0] : null,
        audits: audits,
        onChainVerification: onChainVerification,
        verificationStatus: {
          attendanceRecorded: attendance.length > 0,
          parentConfirmed: parentConf.length > 0 && parentConf[0].confirmed,
          auditSubmitted: audits.length > 0,
          onChainVerified: onChainVerification ? onChainVerification.verified : false,
        },
      },
    });
  } catch (error) {
    console.error('[Verify] Error:', error);
    res.status(500).json({ error: 'Failed to fetch verification status' });
  }
});

// ============================================
// BLOCKCHAIN SUBMISSION (Layer 4: Oracle)
// ============================================

// Helper function to calculate attendance rate from all layers
function calculateAttendanceRate(tokenId, programId) {
  // Get attendance records for this token/student
  const studentId = `PROG-${programId}-STU-${String(tokenId).padStart(3, '0')}`;
  const attendance = attendanceRecords.filter(r => r.studentId === studentId);
  
  // Calculate from Layer 1: Attendance Records
  let attendanceRate = 0;
  let totalDays = 0;
  let presentDays = 0;
  
  attendance.forEach(record => {
    record.records.forEach(day => {
      totalDays++;
      if (day.present) presentDays++;
    });
  });
  
  if (totalDays > 0) {
    attendanceRate = (presentDays / totalDays) * 100;
  }
  
  // Get parent confirmations (Layer 2)
  const parentConfs = parentConfirmations.filter(c => c.studentId === studentId);
  let parentConfirmationRate = 0;
  if (parentConfs.length > 0) {
    const confirmed = parentConfs.filter(c => c.confirmed).length;
    parentConfirmationRate = (confirmed / parentConfs.length) * 100;
  }
  
  // Weighted average: 70% attendance + 30% parent confirmation
  if (parentConfirmationRate > 0) {
    attendanceRate = (attendanceRate * 0.7) + (parentConfirmationRate * 0.3);
  }
  
  return Math.round(attendanceRate * 10) / 10; // Round to 1 decimal
}

// Helper function to verify wallet signature
async function verifyWalletSignature(message, signature, expectedAddress) {
  try {
    if (!provider) {
      return false;
    }
    
    // Recover the signer address from the signature
    const recoveredAddress = ethers.verifyMessage(message, signature);
    
    // Check if recovered address matches expected address
    if (recoveredAddress.toLowerCase() !== expectedAddress.toLowerCase()) {
      console.log(`[Auth] Signature mismatch: expected ${expectedAddress}, got ${recoveredAddress}`);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('[Auth] Signature verification error:', error.message);
    return false;
  }
}

// Helper function to check if address has permission to submit oracle data
async function hasOraclePermission(address) {
  try {
    if (!provider) {
      return false;
    }
    
    // Check if address is authorized data provider
    const isAuthorizedProvider = await verificationOracle.authorizedDataProviders(address);
    if (isAuthorizedProvider) {
      return true;
    }
    
    // Check if address has ADMIN role
    const USER_ROLE_REGISTRY_ADDRESS = process.env.USER_ROLE_REGISTRY_ADDRESS || 
      '0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0';
    const UserRoleRegistryABI = [
      'function userRoles(address) external view returns (uint8)',
    ];
    const userRoleRegistry = new ethers.Contract(USER_ROLE_REGISTRY_ADDRESS, UserRoleRegistryABI, provider);
    const role = await userRoleRegistry.userRoles(address);
    
    // ADMIN role is 5 (see UserRoleRegistry.sol)
    if (Number(role) === 5) {
      return true;
    }
    
    return false;
  } catch (error) {
    console.error('[Auth] Permission check error:', error.message);
    return false;
  }
}

// Aggregation endpoint: Automatically aggregates all data and submits to blockchain
app.post('/api/verify/aggregate-and-submit/:tokenId', async (req, res) => {
  try {
    if (!verificationOracle) {
      return res.status(503).json({ 
        error: 'Blockchain integration not enabled. Set VERIFICATION_ORACLE_ADDRESS and PRIVATE_KEY in .env' 
      });
    }

    // ============================================
    // WALLET SIGNATURE AUTHENTICATION
    // ============================================
    const { signature, message, address } = req.body;
    
    if (!signature || !message || !address) {
      return res.status(401).json({ 
        error: 'Missing authentication. Please provide signature, message, and address.' 
      });
    }
    
    // Verify signature
    const isValidSignature = await verifyWalletSignature(message, signature, address);
    if (!isValidSignature) {
      return res.status(401).json({ 
        error: 'Invalid signature. Signature does not match the provided address.' 
      });
    }
    
    // Check if address has permission (ADMIN or authorized provider)
    const hasPermission = await hasOraclePermission(address);
    if (!hasPermission) {
      return res.status(403).json({ 
        error: 'Insufficient permissions. Only ADMIN or authorized oracle providers can submit verification data.' 
      });
    }
    
    console.log(`[Aggregation] Authenticated request from ${address} for token ${req.params.tokenId}`);

    const { tokenId } = req.params;
    const tokenIdNum = parseInt(tokenId);

    if (isNaN(tokenIdNum)) {
      return res.status(400).json({ error: 'Invalid tokenId' });
    }

    console.log(`[Aggregation] Starting aggregation for token ${tokenIdNum}...`);

    // First, get the studentId from the credit
    let studentId = null;
    let programId = null;
    
    if (verificationOracle && provider) {
      try {
        const ImpactCreditUSDCABI = [
          'function getCreditInfo(uint256 tokenId) external view returns (tuple(uint256 programId, string programName, string location, uint256 price, string studentId, uint8 status, uint256 purchaseTime, address purchaser, bool verified, uint256 verificationTime))',
        ];
        const IMPACT_CREDIT_ADDRESS = process.env.IMPACT_CREDIT_USDC_ADDRESS || 
          '0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9';
        const impactCredit = new ethers.Contract(IMPACT_CREDIT_ADDRESS, ImpactCreditUSDCABI, provider);
        const creditInfo = await impactCredit.getCreditInfo(tokenIdNum);
        programId = Number(creditInfo.programId);
        if (creditInfo.studentId && typeof creditInfo.studentId === 'string') {
          studentId = creditInfo.studentId.trim();
        }
      } catch (err) {
        console.log(`[Aggregation] Could not fetch credit info: ${err.message}`);
      }
    }

    // 1. Get all attendance records for this token by studentId
    let attendance = [];
    if (studentId) {
      attendance = attendanceRecords.filter(r => r.studentId === studentId);
    } else {
      // Fallback: try by programId
      attendance = attendanceRecords.filter(r => r.programId === programId);
    }

    // 2. Get parent confirmations by studentId
    let parentConfs = [];
    if (studentId) {
      parentConfs = parentConfirmations.filter(c => c.studentId === studentId);
    } else {
      // Fallback: try by tokenId
      parentConfs = parentConfirmations.filter(c => c.tokenId === tokenIdNum);
    }

    // 3. Get audit reports by programId (audits are program-level)
    let audits = [];
    if (programId !== null) {
      audits = auditReports.filter(a => a.programId === programId);
    } else {
      // Fallback: try by tokenId
      audits = auditReports.filter(a => a.tokenId === tokenIdNum);
    }

    // 4. Calculate attendance rate
    // For now, use the most recent audit's attendance rate if available
    // Otherwise calculate from attendance records
    let attendanceRate = 0;
    
    if (audits.length > 0 && audits[0].auditData && audits[0].auditData.attendanceRate) {
      // Use audit data if available
      attendanceRate = audits[0].auditData.attendanceRate;
    } else if (attendance.length > 0) {
      // Calculate from attendance records
      let totalDays = 0;
      let presentDays = 0;
      
      attendance.forEach(record => {
        if (record.records && Array.isArray(record.records)) {
          record.records.forEach(day => {
            totalDays++;
            if (day.present) presentDays++;
          });
        }
      });
      
      if (totalDays > 0) {
        attendanceRate = (presentDays / totalDays) * 100;
      }
      
      // Apply parent confirmation weighting if available
      if (parentConfs.length > 0) {
        const confirmed = parentConfs.filter(c => c.confirmed).length;
        const parentRate = (confirmed / parentConfs.length) * 100;
        attendanceRate = (attendanceRate * 0.7) + (parentRate * 0.3);
      }
    } else {
      return res.status(400).json({ 
        error: 'No verification data found for this token. Please submit attendance records first.' 
      });
    }

    // 5. Prepare data for hashing
    const attendanceData = attendance.length > 0 ? attendance : null;
    const parentConfirmationsData = parentConfs.length > 0 ? parentConfs : null;
    const auditData = audits.length > 0 ? audits : null;

    // 6. Hash the verification data
    const attendanceHash = attendanceData
      ? ethers.keccak256(ethers.toUtf8Bytes(JSON.stringify(attendanceData)))
      : ethers.ZeroHash;
    
    const parentConfirmationHash = parentConfirmationsData
      ? ethers.keccak256(ethers.toUtf8Bytes(JSON.stringify(parentConfirmationsData)))
      : ethers.ZeroHash;
    
    const auditHash = auditData
      ? ethers.keccak256(ethers.toUtf8Bytes(JSON.stringify(auditData)))
      : ethers.ZeroHash;

    // Convert attendance rate to integer (e.g., 92.9% = 929)
    const attendanceRateInt = Math.round(attendanceRate * 10);

    console.log(`[Aggregation] Calculated attendance rate: ${attendanceRate}% (${attendanceRateInt})`);
    console.log(`[Aggregation] Submitting to blockchain...`);

    // 7. Submit to blockchain
    const tx = await verificationOracle.submitVerification(
      BigInt(tokenIdNum),
      attendanceHash,
      parentConfirmationHash,
      auditHash,
      BigInt(attendanceRateInt)
    );

    console.log(`[Aggregation] Transaction submitted: ${tx.hash}`);
    
    // Wait for confirmation
    const receipt = await tx.wait();
    console.log(`[Aggregation] Transaction confirmed in block ${receipt.blockNumber}`);

    res.json({
      success: true,
      message: 'Verification aggregated and submitted to blockchain successfully',
      transactionHash: tx.hash,
      blockNumber: receipt.blockNumber,
      attendanceRate: attendanceRate,
      dataSummary: {
        attendanceRecords: attendance.length,
        parentConfirmations: parentConfs.length,
        auditReports: audits.length,
      },
    });
  } catch (error) {
    console.error('[Aggregation] Error:', error);
    res.status(500).json({ 
      error: 'Failed to aggregate and submit verification to blockchain',
      details: error.message,
      code: 'AGGREGATION_ERROR'
    });
  }
});

// Submit verification to blockchain (manual - requires all data)
// Aggregates data from all 3 layers and submits to VerificationOracle
app.post('/api/verify/submit-to-blockchain', async (req, res) => {
  try {
    if (!verificationOracle) {
      return res.status(503).json({ 
        error: 'Blockchain integration not enabled. Set VERIFICATION_ORACLE_ADDRESS and PRIVATE_KEY in .env' 
      });
    }

    const { tokenId, attendanceData, parentConfirmations, auditData, attendanceRate } = req.body;

    if (!tokenId || attendanceRate === undefined) {
      return res.status(400).json({ 
        error: 'Missing required fields: tokenId, attendanceRate' 
      });
    }

    // Hash the verification data
    const attendanceHash = attendanceData
      ? ethers.keccak256(ethers.toUtf8Bytes(JSON.stringify(attendanceData)))
      : ethers.ZeroHash;
    
    const parentConfirmationHash = parentConfirmations
      ? ethers.keccak256(ethers.toUtf8Bytes(JSON.stringify(parentConfirmations)))
      : ethers.ZeroHash;
    
    const auditHash = auditData
      ? ethers.keccak256(ethers.toUtf8Bytes(JSON.stringify(auditData)))
      : ethers.ZeroHash;

    // Convert attendance rate to integer (e.g., 92.9% = 929)
    const attendanceRateInt = Math.round(Number(attendanceRate) * 10); // 92.9% -> 929

    console.log(`[Blockchain] Submitting verification for token ${tokenId}:`);
    console.log(`   Attendance Rate: ${attendanceRate}% (${attendanceRateInt})`);
    console.log(`   Attendance Hash: ${attendanceHash}`);
    console.log(`   Parent Hash: ${parentConfirmationHash}`);
    console.log(`   Audit Hash: ${auditHash}`);

    // Submit to blockchain
    const tx = await verificationOracle.submitVerification(
      BigInt(tokenId),
      attendanceHash,
      parentConfirmationHash,
      auditHash,
      BigInt(attendanceRateInt)
    );

    console.log(`[Blockchain] Transaction submitted: ${tx.hash}`);
    
    // Wait for confirmation
    const receipt = await tx.wait();
    console.log(`[Blockchain] Transaction confirmed in block ${receipt.blockNumber}`);

    res.json({
      success: true,
      message: 'Verification submitted to blockchain successfully',
      transactionHash: tx.hash,
      blockNumber: receipt.blockNumber,
      attendanceRate: attendanceRate,
    });
  } catch (error) {
    console.error('[Blockchain] Error:', error);
    res.status(500).json({ 
      error: 'Failed to submit verification to blockchain',
      details: error.message 
    });
  }
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
  console.log(`✅ Verification Service running on http://localhost:${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/health`);
  console.log(`   Ready to accept attendance submissions!`);
});
