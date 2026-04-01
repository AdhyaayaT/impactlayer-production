const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { query, initializeDatabase } = require('./db');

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

  if (process.env.NODE_ENV === 'production') {
    if (!VERIFICATION_ORACLE_ADDRESS) {
      console.error('❌ FATAL: VERIFICATION_ORACLE_ADDRESS env var is required in production');
      process.exit(1);
    }
    if (!PRIVATE_KEY) {
      console.error('❌ FATAL: PRIVATE_KEY env var is required in production');
      process.exit(1);
    }
    if (!process.env.IMPACT_CREDIT_USDC_ADDRESS) {
      console.error('❌ FATAL: IMPACT_CREDIT_USDC_ADDRESS env var is required in production');
      process.exit(1);
    }
    if (!process.env.DATABASE_URL) {
      console.error('❌ FATAL: DATABASE_URL env var is required in production');
      process.exit(1);
    }
  }

  if (VERIFICATION_ORACLE_ADDRESS && PRIVATE_KEY) {
    provider = new ethers.JsonRpcProvider(RPC_URL);
    signer = new ethers.Wallet(PRIVATE_KEY, provider);
    
    // VerificationOracle ABI (minimal - just what we need)
    const VerificationOracleABI = [
      'function submitVerification(uint256 tokenId, bytes32 attendanceHash, bytes32 parentConfirmationHash, bytes32 auditHash, uint256 attendanceRate) external',
      'function getVerification(uint256 tokenId) external view returns (tuple(uint256 tokenId, bytes32 attendanceHash, bytes32 parentConfirmationHash, bytes32 auditHash, uint256 attendanceRate, uint256 timestamp, bool verified))',
      'function authorizedDataProviders(address) external view returns (bool)',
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
// Increase body size limit to 50MB for image uploads (base64 images can be large)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Initialize database on startup
let dbInitialized = false;
initializeDatabase().then(() => {
  dbInitialized = true;
  console.log('✅ Database ready');
}).catch((err) => {
  console.error('❌ Database initialization failed:', err);
  console.log('⚠️  Server will continue but database operations may fail');
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'verification-service', port: PORT });
});

// ============================================
// STUDENT ENROLLMENT
// ============================================

// Generate anonymous student IDs for a program
app.post('/api/students/generate-ids', async (req, res) => {
  try {
    const { programId, count } = req.body;

    // Check if programId is provided (can be 0, so check for null/undefined specifically)
    if (programId === null || programId === undefined || programId === '') {
      return res.status(400).json({ 
        error: 'Missing required field: programId' 
      });
    }

    if (!count || count <= 0) {
      return res.status(400).json({ 
        error: 'Missing or invalid required field: count (must be > 0)' 
      });
    }

    const programIdNum = parseInt(programId);

    // Get existing count from database
    const existingResult = await query(
      'SELECT COUNT(*) as count FROM students WHERE program_id = $1',
      [programIdNum]
    );
    const existingCount = parseInt(existingResult.rows[0].count);

    const studentIds = [];
    const insertPromises = [];

    for (let i = 1; i <= count; i++) {
      const studentId = `PROG-${programId}-STU-${String(existingCount + i).padStart(3, '0')}`;
      studentIds.push(studentId);
      
      // Insert into database
      insertPromises.push(
        query(
          'INSERT INTO students (student_id, program_id, enrolled_at, notes) VALUES ($1, $2, $3, $4) ON CONFLICT (student_id) DO NOTHING',
          [studentId, programIdNum, new Date(), '']
        )
      );
    }

    // Insert all students in parallel
    await Promise.all(insertPromises);

    console.log(`[Enrollment] Generated ${count} student IDs for Program ${programId}`);

    res.json({
      success: true,
      message: `Generated ${count} anonymous student IDs`,
      studentIds,
      programId: programIdNum,
    });
  } catch (error) {
    console.error('[Enrollment] Error:', error);
    res.status(500).json({ error: 'Failed to generate student IDs', details: error.message });
  }
});

// Get enrolled students for a program
app.get('/api/students/program/:programId', async (req, res) => {
  try {
    const { programId } = req.params;
    const programIdNum = parseInt(programId);

    const result = await query(
      'SELECT student_id, program_id, enrolled_at, notes FROM students WHERE program_id = $1 ORDER BY enrolled_at DESC',
      [programIdNum]
    );

    const enriched = result.rows.map(row => ({
      studentId: row.student_id,
      programId: row.program_id,
      enrolledAt: row.enrolled_at.toISOString(),
      notes: row.notes || '',
    }));

    res.json({
      success: true,
      data: enriched,
      count: enriched.length,
    });
  } catch (error) {
    console.error('[Enrollment] Error:', error);
    res.status(500).json({ error: 'Failed to fetch enrolled students', details: error.message });
  }
});

// Get student metadata
app.get('/api/students/:studentId', async (req, res) => {
  try {
    const { studentId } = req.params;

    const result = await query(
      'SELECT student_id, program_id, enrolled_at, notes FROM students WHERE student_id = $1',
      [studentId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const row = result.rows[0];
    res.json({
      success: true,
      data: {
        studentId: row.student_id,
        programId: row.program_id,
        enrolledAt: row.enrolled_at.toISOString(),
        notes: row.notes || '',
      },
    });
  } catch (error) {
    console.error('[Enrollment] Error:', error);
    res.status(500).json({ error: 'Failed to fetch student data', details: error.message });
  }
});

// ============================================
// ATTENDANCE RECORDING (Teacher)
// ============================================

// Submit attendance records
app.post('/api/attendance/submit', async (req, res) => {
  try {
    const { studentId, programId, attendanceRecords: records } = req.body;

    if (!studentId || programId === undefined || !records || records.length === 0) {
      return res.status(400).json({ 
        error: 'Missing required fields: studentId, programId, attendanceRecords' 
      });
    }

    const submissionId = Date.now().toString();
    const programIdNum = parseInt(programId);
    const submittedAt = new Date();

    // Insert attendance records into database
    const insertPromises = records.map(record => 
      query(
        'INSERT INTO attendance_records (submission_id, student_id, program_id, date, present, notes, submitted_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [
          submissionId,
          studentId,
          programIdNum,
          new Date(record.date),
          Boolean(record.present),
          record.notes || '',
          submittedAt
        ]
      )
    );

    await Promise.all(insertPromises);

    const submission = {
      id: submissionId,
      studentId,
      programId: programIdNum,
      records: records.map(record => ({
        date: record.date,
        present: record.present,
        notes: record.notes || '',
      })),
      submittedAt: submittedAt.toISOString(),
    };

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
app.get('/api/attendance/student/:studentId', async (req, res) => {
  try {
    const { studentId } = req.params;
    
    const result = await query(
      `SELECT submission_id, student_id, program_id, date, present, notes, submitted_at 
       FROM attendance_records 
       WHERE student_id = $1 
       ORDER BY date DESC, submitted_at DESC`,
      [studentId]
    );

    // Group by submission_id
    const submissions = {};
    result.rows.forEach(row => {
      if (!submissions[row.submission_id]) {
        submissions[row.submission_id] = {
          id: row.submission_id,
          studentId: row.student_id,
          programId: row.program_id,
          records: [],
          submittedAt: row.submitted_at.toISOString(),
        };
      }
      submissions[row.submission_id].records.push({
        date: row.date.toISOString().split('T')[0],
        present: row.present,
        notes: row.notes || '',
      });
    });

    res.json({ success: true, data: Object.values(submissions) });
  } catch (error) {
    console.error('[Attendance] Error:', error);
    res.status(500).json({ error: 'Failed to fetch attendance records', details: error.message });
  }
});

// Get attendance records for a program
app.get('/api/attendance/program/:programId', async (req, res) => {
  try {
    const { programId } = req.params;
    const programIdNum = parseInt(programId);
    
    const result = await query(
      `SELECT submission_id, student_id, program_id, date, present, notes, submitted_at 
       FROM attendance_records 
       WHERE program_id = $1 
       ORDER BY date DESC, submitted_at DESC`,
      [programIdNum]
    );

    // Group by submission_id
    const submissions = {};
    result.rows.forEach(row => {
      if (!submissions[row.submission_id]) {
        submissions[row.submission_id] = {
          id: row.submission_id,
          studentId: row.student_id,
          programId: row.program_id,
          records: [],
          submittedAt: row.submitted_at.toISOString(),
        };
      }
      submissions[row.submission_id].records.push({
        date: row.date.toISOString().split('T')[0],
        present: row.present,
        notes: row.notes || '',
      });
    });

    res.json({ success: true, data: Object.values(submissions) });
  } catch (error) {
    console.error('[Attendance] Error:', error);
    res.status(500).json({ error: 'Failed to fetch attendance records', details: error.message });
  }
});

// ============================================
// PARENT CONFIRMATION
// ============================================

// Register parent phone number for SMS notifications
app.post('/api/parent/register-phone', async (req, res) => {
  try {
    const { studentId, phoneNumber } = req.body;

    if (!studentId || !phoneNumber) {
      return res.status(400).json({ 
        error: 'Missing required fields: studentId, phoneNumber' 
      });
    }

    // Insert or update phone number
    await query(
      `INSERT INTO parent_phones (student_id, phone_number) 
       VALUES ($1, $2) 
       ON CONFLICT (student_id, phone_number) DO UPDATE SET updated_at = CURRENT_TIMESTAMP`,
      [studentId, phoneNumber]
    );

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

    // Get phone number from database
    const phoneResult = await query(
      'SELECT phone_number FROM parent_phones WHERE student_id = $1 LIMIT 1',
      [studentId]
    );
    
    if (phoneResult.rows.length === 0) {
      return res.status(404).json({ 
        error: 'Phone number not registered for this student' 
      });
    }
    
    const phoneNumber = phoneResult.rows[0].phone_number;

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
app.post('/api/parent/sms-webhook', async (req, res) => {
  try {
    const { From, Body } = req.body; // Twilio webhook format

    if (!From || !Body) {
      return res.status(400).json({ error: 'Missing From or Body in webhook' });
    }

    const phoneNumber = From.replace('+', ''); // Remove + prefix
    const response = Body.trim().toUpperCase();

    // Find student by phone number
    const studentResult = await query(
      'SELECT student_id FROM parent_phones WHERE phone_number = $1 OR phone_number = $2 LIMIT 1',
      [phoneNumber, `+${phoneNumber}`]
    );

    if (studentResult.rows.length === 0) {
      console.log(`[SMS] Unknown phone number: ${phoneNumber}`);
      return res.status(404).json({ error: 'Phone number not registered' });
    }

    const studentId = studentResult.rows[0].student_id;

    // Parse response (YES/NO)
    const confirmed = response === 'YES' || response === 'Y' || response.startsWith('YES');

    // Get programId from student record
    const programResult = await query(
      'SELECT program_id FROM students WHERE student_id = $1',
      [studentId]
    );
    const programId = programResult.rows.length > 0 ? programResult.rows[0].program_id : null;

    // Create confirmation from SMS
    const confirmationId = Date.now().toString();
    const confirmedAt = new Date();

    await query(
      `INSERT INTO parent_confirmations 
       (confirmation_id, student_id, program_id, confirmed, confirmation_method, phone_number, notes, confirmed_at) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        confirmationId,
        studentId,
        programId,
        confirmed,
        'sms',
        phoneNumber,
        `SMS confirmation: ${Body}`,
        confirmedAt
      ]
    );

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
app.post('/api/parent/confirm', async (req, res) => {
  try {
    const { studentId, programId, tokenId, confirmed, notes } = req.body;

    if (!studentId || programId === undefined || tokenId === undefined || confirmed === undefined) {
      return res.status(400).json({ 
        error: 'Missing required fields: studentId, programId, tokenId, confirmed' 
      });
    }

    const confirmationId = Date.now().toString();
    const confirmedAt = new Date();

    await query(
      `INSERT INTO parent_confirmations 
       (confirmation_id, student_id, program_id, confirmed, confirmation_method, notes, confirmed_at) 
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        confirmationId,
        studentId,
        parseInt(programId),
        Boolean(confirmed),
        'web',
        notes || '',
        confirmedAt
      ]
    );

    const confirmation = {
      id: confirmationId,
      studentId,
      programId: parseInt(programId),
      tokenId: parseInt(tokenId),
      confirmed: Boolean(confirmed),
      notes: notes || '',
      confirmedAt: confirmedAt.toISOString(),
      source: 'web',
    };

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
app.get('/api/parent/token/:tokenId', async (req, res) => {
  try {
    const { tokenId } = req.params;
    // Note: tokenId is not directly stored, so we'll need to get studentId from credit info
    // For now, return empty array - this endpoint may need refactoring
    res.json({ success: true, data: [] });
  } catch (error) {
    console.error('[Parent] Error:', error);
    res.status(500).json({ error: 'Failed to fetch parent confirmations', details: error.message });
  }
});

// Parent confirmation endpoint (matches frontend expectation)
// This endpoint accepts studentId, parentPhone, and confirmed
app.post('/api/attendance/parent-confirm', async (req, res) => {
  try {
    const { studentId, parentPhone, confirmed } = req.body;

    if (!studentId || !parentPhone || confirmed === undefined) {
      return res.status(400).json({ 
        error: 'Missing required fields: studentId, parentPhone, confirmed' 
      });
    }

    // Register phone number if not already registered
    const cleanPhone = parentPhone.replace(/[\s-()]/g, '');
    await query(
      `INSERT INTO parent_phones (student_id, phone_number) 
       VALUES ($1, $2) 
       ON CONFLICT (student_id, phone_number) DO UPDATE SET updated_at = CURRENT_TIMESTAMP`,
      [studentId, cleanPhone]
    );
    console.log(`[Parent] Registered phone for Student ${studentId}: ${cleanPhone}`);

    // Get student metadata to find programId
    const studentResult = await query(
      'SELECT program_id FROM students WHERE student_id = $1',
      [studentId]
    );
    const programId = studentResult.rows.length > 0 ? studentResult.rows[0].program_id : null;

    // Create confirmation record
    const confirmationId = Date.now().toString();
    const confirmedAt = new Date();

    await query(
      `INSERT INTO parent_confirmations 
       (confirmation_id, student_id, program_id, confirmed, confirmation_method, phone_number, notes, confirmed_at) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        confirmationId,
        studentId,
        programId,
        Boolean(confirmed),
        'web',
        cleanPhone,
        `Phone: ${parentPhone}`,
        confirmedAt
      ]
    );

    const confirmation = {
      id: confirmationId,
      studentId,
      programId: programId || null,
      tokenId: null, // Will be set when linked to a credit
      confirmed: Boolean(confirmed),
      notes: `Phone: ${parentPhone}`,
      confirmedAt: confirmedAt.toISOString(),
      source: 'web',
      parentPhone: cleanPhone,
    };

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
app.post('/api/attendance/audit', async (req, res) => {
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

    // Insert audit report into database
    await query(
      `INSERT INTO audit_reports 
       (report_id, program_id, auditor_address, audit_date, attendance_rate, compliance_score, findings, recommendations, verified, submitted_at) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        audit.id,
        audit.programId,
        null, // auditor_address - can be added later
        new Date(),
        audit.auditData?.attendanceRate || null,
        null, // compliance_score - can be calculated later
        JSON.stringify(audit.findings || []),
        audit.recommendation || '',
        false,
        new Date(audit.submittedAt)
      ]
    );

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
app.get('/api/audit/token/:tokenId', async (req, res) => {
  try {
    const { tokenId } = req.params;
    // Note: tokenId is not directly stored in audit_reports table
    // This endpoint may need refactoring based on requirements
    res.json({ success: true, data: [] });
  } catch (error) {
    console.error('[Audit] Error:', error);
    res.status(500).json({ error: 'Failed to fetch audit reports', details: error.message });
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
        
        const IMPACT_CREDIT_ADDRESS = process.env.IMPACT_CREDIT_USDC_ADDRESS;
        if (!IMPACT_CREDIT_ADDRESS) {
          return res.status(503).json({ success: false, error: 'IMPACT_CREDIT_USDC_ADDRESS not configured', data: null });
        }
        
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
      const attendanceResult = await query(
        `SELECT submission_id, student_id, program_id, date, present, notes, submitted_at 
         FROM attendance_records 
         WHERE student_id = $1 
         ORDER BY date DESC, submitted_at DESC`,
        [studentId]
      );

      // Group by submission_id
      const submissions = {};
      attendanceResult.rows.forEach(row => {
        if (!submissions[row.submission_id]) {
          submissions[row.submission_id] = {
            id: row.submission_id,
            studentId: row.student_id,
            programId: row.program_id,
            records: [],
            submittedAt: row.submitted_at.toISOString(),
          };
        }
        submissions[row.submission_id].records.push({
          date: row.date.toISOString().split('T')[0],
          present: row.present,
          notes: row.notes || '',
        });
      });
      attendance = Object.values(submissions);
      console.log(`[Verify] Looking for attendance with studentId="${studentId}", found ${attendance.length} records`);
    }
    
    // Parent confirmations: try by studentId
    let parentConf = [];
    if (studentId) {
      const parentResult = await query(
        `SELECT confirmation_id, student_id, program_id, confirmed, confirmation_method, phone_number, notes, confirmed_at 
         FROM parent_confirmations 
         WHERE student_id = $1 
         ORDER BY confirmed_at DESC`,
        [studentId]
      );
      parentConf = parentResult.rows.map(row => ({
        id: row.confirmation_id,
        studentId: row.student_id,
        programId: row.program_id,
        confirmed: row.confirmed,
        notes: row.notes || '',
        confirmedAt: row.confirmed_at.toISOString(),
        source: row.confirmation_method || 'web',
        parentPhone: row.phone_number || null,
      }));
    }
    
    // Audit reports: get by programId (audits are program-level)
    let audits = [];
    if (programId !== null) {
      const auditResult = await query(
        `SELECT report_id, program_id, auditor_address, audit_date, attendance_rate, compliance_score, findings, recommendations, verified, submitted_at 
         FROM audit_reports 
         WHERE program_id = $1 
         ORDER BY submitted_at DESC`,
        [programId]
      );
      audits = auditResult.rows.map(row => {
        let parsedFindings = [];
        if (row.findings) {
          try {
            parsedFindings = typeof row.findings === 'string' ? JSON.parse(row.findings) : row.findings;
            if (!Array.isArray(parsedFindings)) {
              parsedFindings = [];
            }
          } catch (e) {
            console.warn(`[Verify] Failed to parse findings for audit ${row.report_id}:`, e.message);
            parsedFindings = [];
          }
        }
        return {
          id: row.report_id,
          programId: row.program_id,
          auditData: {
            attendanceRate: row.attendance_rate ? parseFloat(row.attendance_rate) : null,
          },
          findings: parsedFindings,
          recommendation: row.recommendations || '',
          submittedAt: row.submitted_at.toISOString(),
        };
      });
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
      console.error('[Auth] Provider not initialized');
      return false;
    }
    
    if (!verificationOracle) {
      console.error('[Auth] VerificationOracle contract not initialized');
      return false;
    }
    
    // Check if address is authorized data provider
    try {
      const isAuthorizedProvider = await verificationOracle.authorizedDataProviders(address);
      console.log(`[Auth] Address ${address} authorized provider status: ${isAuthorizedProvider}`);
      if (isAuthorizedProvider) {
        return true;
      }
    } catch (error) {
      console.error('[Auth] Error checking authorized provider:', error.message);
    }
    
    // Check if address has ADMIN role
    const USER_ROLE_REGISTRY_ADDRESS = process.env.USER_ROLE_REGISTRY_ADDRESS;
    if (!USER_ROLE_REGISTRY_ADDRESS) {
      console.warn('[Auth] USER_ROLE_REGISTRY_ADDRESS not set; skipping role check');
      return false;
    }
    const UserRoleRegistryABI = [
      'function userRoles(address) external view returns (uint8)',
    ];
    
    try {
      const userRoleRegistry = new ethers.Contract(USER_ROLE_REGISTRY_ADDRESS, UserRoleRegistryABI, provider);
      const role = await userRoleRegistry.userRoles(address);
      const roleNum = Number(role);
      console.log(`[Auth] Address ${address} has role: ${roleNum} (5 = ADMIN)`);
      
      // ADMIN role is 5 (see UserRoleRegistry.sol)
      if (roleNum === 5) {
        return true;
      }
    } catch (error) {
      console.error('[Auth] Error checking user role:', error.message);
    }
    
    console.log(`[Auth] Address ${address} does NOT have permission`);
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
        const IMPACT_CREDIT_ADDRESS = process.env.IMPACT_CREDIT_USDC_ADDRESS;
        if (!IMPACT_CREDIT_ADDRESS) throw new Error('IMPACT_CREDIT_USDC_ADDRESS env var not set');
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
      try {
        const attendanceResult = await query(
          `SELECT submission_id, student_id, program_id, date, present, notes, submitted_at 
           FROM attendance_records 
           WHERE student_id = $1 
           ORDER BY date DESC, submitted_at DESC`,
          [studentId]
        );

        // Group by submission_id
        const submissions = {};
        attendanceResult.rows.forEach(row => {
          if (!submissions[row.submission_id]) {
            submissions[row.submission_id] = {
              id: row.submission_id,
              studentId: row.student_id,
              programId: row.program_id,
              records: [],
              submittedAt: row.submitted_at ? row.submitted_at.toISOString() : new Date().toISOString(),
            };
          }
          submissions[row.submission_id].records.push({
            date: row.date ? row.date.toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
            present: Boolean(row.present),
            notes: row.notes || '',
          });
        });
        attendance = Object.values(submissions);
      } catch (e) {
        console.error(`[Aggregation] Error fetching attendance records:`, e);
        attendance = [];
      }
    } else if (programId !== null) {
      // Fallback: try by programId
      try {
        const attendanceResult = await query(
          `SELECT submission_id, student_id, program_id, date, present, notes, submitted_at 
           FROM attendance_records 
           WHERE program_id = $1 
           ORDER BY date DESC, submitted_at DESC`,
          [programId]
        );

        // Group by submission_id
        const submissions = {};
        attendanceResult.rows.forEach(row => {
          if (!submissions[row.submission_id]) {
            submissions[row.submission_id] = {
              id: row.submission_id,
              studentId: row.student_id,
              programId: row.program_id,
              records: [],
              submittedAt: row.submitted_at ? row.submitted_at.toISOString() : new Date().toISOString(),
            };
          }
          submissions[row.submission_id].records.push({
            date: row.date ? row.date.toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
            present: Boolean(row.present),
            notes: row.notes || '',
          });
        });
        attendance = Object.values(submissions);
      } catch (e) {
        console.error(`[Aggregation] Error fetching attendance records by programId:`, e);
        attendance = [];
      }
    }

    // 2. Get parent confirmations by studentId
    let parentConfs = [];
    if (studentId) {
      try {
        const parentResult = await query(
          `SELECT confirmation_id, student_id, program_id, confirmed, confirmation_method, phone_number, notes, confirmed_at 
           FROM parent_confirmations 
           WHERE student_id = $1 
           ORDER BY confirmed_at DESC`,
          [studentId]
        );
        parentConfs = parentResult.rows.map(row => ({
          id: row.confirmation_id,
          studentId: row.student_id,
          programId: row.program_id,
          confirmed: Boolean(row.confirmed),
          notes: row.notes || '',
          confirmedAt: row.confirmed_at ? row.confirmed_at.toISOString() : new Date().toISOString(),
          source: row.confirmation_method || 'web',
          parentPhone: row.phone_number || null,
        }));
      } catch (e) {
        console.error(`[Aggregation] Error fetching parent confirmations:`, e);
        parentConfs = [];
      }
    }

    // 3. Get audit reports by programId (audits are program-level)
    let audits = [];
    if (programId !== null) {
      try {
        const auditResult = await query(
          `SELECT report_id, program_id, auditor_address, audit_date, attendance_rate, compliance_score, findings, recommendations, verified, submitted_at 
           FROM audit_reports 
           WHERE program_id = $1 
           ORDER BY submitted_at DESC`,
          [programId]
        );
        audits = auditResult.rows.map(row => {
          let parsedFindings = [];
          if (row.findings) {
            try {
              parsedFindings = typeof row.findings === 'string' ? JSON.parse(row.findings) : row.findings;
              if (!Array.isArray(parsedFindings)) {
                parsedFindings = [];
              }
            } catch (e) {
              console.warn(`[Aggregation] Failed to parse findings for audit ${row.report_id}:`, e.message);
              parsedFindings = [];
            }
          }
          
          let attendanceRate = null;
          if (row.attendance_rate !== null && row.attendance_rate !== undefined) {
            try {
              attendanceRate = parseFloat(row.attendance_rate);
              if (isNaN(attendanceRate)) {
                attendanceRate = null;
              }
            } catch (e) {
              console.warn(`[Aggregation] Failed to parse attendance_rate for audit ${row.report_id}:`, e.message);
            }
          }
          
          return {
            id: row.report_id,
            programId: row.program_id,
            auditorAddress: row.auditor_address || null,
            auditData: {
              attendanceRate: attendanceRate,
            },
            findings: parsedFindings,
            recommendation: row.recommendations || '',
            submittedAt: row.submitted_at ? row.submitted_at.toISOString() : new Date().toISOString(),
          };
        });
      } catch (e) {
        console.error(`[Aggregation] Error fetching audit reports:`, e);
        audits = [];
      }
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

    // attendanceRate is stored on-chain in tenths of a percent (929 = 92.9%).
    // The contract compares: attendanceRate >= threshold * 10  (threshold stored as whole %)
    const attendanceRateInt = Math.round(attendanceRate * 10);

    console.log(`[Aggregation] Calculated attendance rate: ${attendanceRate}% (stored as ${attendanceRateInt} tenths)`);
    console.log(`[Aggregation] Submitting to blockchain...`);
    console.log(`[Aggregation] Token ID: ${tokenIdNum}`);
    console.log(`[Aggregation] Attendance Hash: ${attendanceHash}`);
    console.log(`[Aggregation] Parent Hash: ${parentConfirmationHash}`);
    console.log(`[Aggregation] Audit Hash: ${auditHash}`);
    console.log(`[Aggregation] Attendance Rate Int: ${attendanceRateInt}`);

    // Check if credit is already verified before submitting
    try {
      const existingVerification = await verificationOracle.getVerification(tokenIdNum);
      if (existingVerification && existingVerification.verified) {
        console.log(`[Aggregation] Credit ${tokenIdNum} is already verified`);
        return res.status(400).json({ 
          error: 'This credit has already been verified on-chain',
          details: `Credit ${tokenIdNum} was verified at block timestamp ${existingVerification.timestamp}`
        });
      }
    } catch (checkError) {
      // If getVerification fails, it might mean the credit doesn't exist or hasn't been verified yet
      // That's okay, we'll proceed with submission
      console.log(`[Aggregation] Could not check existing verification (this is okay):`, checkError.message);
    }

    // Verify the credit exists and is in Purchased status
    if (verificationOracle && provider) {
      try {
        const ImpactCreditUSDCABI = [
          'function getCreditInfo(uint256 tokenId) external view returns (tuple(uint256 programId, string programName, string location, uint256 price, string studentId, uint8 status, uint256 purchaseTime, address purchaser, bool verified, uint256 verificationTime))',
        ];
        const IMPACT_CREDIT_ADDRESS = process.env.IMPACT_CREDIT_USDC_ADDRESS;
        if (!IMPACT_CREDIT_ADDRESS) throw new Error('IMPACT_CREDIT_USDC_ADDRESS env var not set');
        const impactCredit = new ethers.Contract(IMPACT_CREDIT_ADDRESS, ImpactCreditUSDCABI, provider);
        const creditInfo = await impactCredit.getCreditInfo(tokenIdNum);
        const creditStatus = Number(creditInfo.status);
        
        // Status: 0=Issued, 1=Purchased, 2=Verified, 3=Failed
        if (creditStatus === 2) {
          return res.status(400).json({ 
            error: 'Credit is already verified',
            details: `Credit ${tokenIdNum} status is Verified`
          });
        }
        if (creditStatus === 3) {
          return res.status(400).json({ 
            error: 'Credit has already failed',
            details: `Credit ${tokenIdNum} status is Failed`
          });
        }
        if (creditStatus === 0) {
          return res.status(400).json({ 
            error: 'Credit has not been purchased yet',
            details: `Credit ${tokenIdNum} status is Issued. Credits must be purchased before verification.`
          });
        }
        console.log(`[Aggregation] Credit ${tokenIdNum} status: ${creditStatus} (Purchased - ready for verification)`);
      } catch (creditCheckError) {
        console.error(`[Aggregation] Error checking credit status:`, creditCheckError);
        // Continue anyway - the contract will reject if credit doesn't exist
      }
    }

    // 7. Submit to blockchain
    let tx;
    try {
      tx = await verificationOracle.submitVerification(
        BigInt(tokenIdNum),
        attendanceHash,
        parentConfirmationHash,
        auditHash,
        BigInt(attendanceRateInt)
      );
      console.log(`[Aggregation] Transaction submitted: ${tx.hash}`);
    } catch (txError) {
      console.error(`[Aggregation] Transaction submission failed:`, txError);
      console.error(`[Aggregation] Error details:`, {
        message: txError.message,
        reason: txError.reason,
        code: txError.code,
        data: txError.data
      });
      
      // Check if it's already verified
      if (txError.message && (txError.message.includes('Already verified') || txError.message.includes('already verified'))) {
        return res.status(400).json({ 
          error: 'This credit has already been verified on-chain',
          details: txError.message
        });
      }
      // Check if it's a revert reason
      if (txError.reason) {
        return res.status(400).json({ 
          error: `Transaction failed: ${txError.reason}`,
          details: txError.message
        });
      }
      // Check for common contract errors
      if (txError.data) {
        return res.status(400).json({ 
          error: 'Transaction reverted',
          details: txError.message,
          data: txError.data
        });
      }
      throw txError; // Re-throw to be caught by outer catch
    }
    
    // Wait for confirmation
    let receipt;
    try {
      receipt = await tx.wait();
      console.log(`[Aggregation] Transaction confirmed in block ${receipt.blockNumber}`);
    } catch (waitError) {
      console.error(`[Aggregation] Transaction wait failed:`, waitError);
      // Transaction was submitted but confirmation failed
      return res.status(500).json({ 
        error: 'Transaction submitted but confirmation failed',
        transactionHash: tx.hash,
        details: waitError.message
      });
    }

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
    console.error('[Aggregation] Error stack:', error.stack);
    console.error('[Aggregation] Error name:', error.name);
    console.error('[Aggregation] Error code:', error.code);
    
    // Provide more detailed error information
    let errorMessage = error.message || 'Unknown error';
    let errorDetails = {
      message: errorMessage,
      code: error.code || 'AGGREGATION_ERROR',
      name: error.name || 'Error'
    };
    
    // Handle specific error types
    if (error.reason) {
      errorDetails.reason = error.reason;
    }
    if (error.data) {
      errorDetails.data = error.data;
    }
    if (error.transaction) {
      errorDetails.transaction = error.transaction;
    }
    
    res.status(500).json({ 
      error: 'Failed to aggregate and submit verification to blockchain',
      details: errorDetails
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

    // attendanceRate stored on-chain in tenths of a percent (929 = 92.9%)
    // Contract compares: attendanceRate >= threshold * 10
    const attendanceRateInt = Math.round(Number(attendanceRate) * 10);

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
// PROGRAM IMAGES (Image Upload & Management)
// ============================================

// Upload image for a program
app.post('/api/programs/:programId/images', async (req, res) => {
  try {
    const { programId } = req.params;
    const { imageUrl, thumbnailUrl, isThumbnail } = req.body;

    if (!imageUrl) {
      return res.status(400).json({ 
        error: 'Missing required field: imageUrl' 
      });
    }

    // Get current max order for this program
    const orderResult = await query(
      'SELECT MAX(image_order) as max_order FROM program_images WHERE program_id = $1',
      [parseInt(programId)]
    );
    const nextOrder = (orderResult.rows[0]?.max_order || 0) + 1;

    // If this is set as thumbnail, unset other thumbnails for this program
    if (isThumbnail) {
      await query(
        'UPDATE program_images SET is_thumbnail = FALSE WHERE program_id = $1',
        [parseInt(programId)]
      );
    }

    // Insert new image
    const result = await query(
      `INSERT INTO program_images (program_id, image_url, thumbnail_url, image_order, is_thumbnail)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, program_id, image_url, thumbnail_url, image_order, is_thumbnail, created_at`,
      [
        parseInt(programId),
        imageUrl,
        thumbnailUrl || imageUrl,
        nextOrder,
        Boolean(isThumbnail)
      ]
    );

    const image = result.rows[0];
    console.log(`[Program Images] Uploaded image for Program ${programId}: ${image.id}`);

    res.json({
      success: true,
      message: 'Image uploaded successfully',
      data: image,
    });
  } catch (error) {
    console.error('[Program Images] Error:', error);
    res.status(500).json({ 
      error: 'Failed to upload image', 
      details: error.message 
    });
  }
});

// Get all images for a program
app.get('/api/programs/:programId/images', async (req, res) => {
  try {
    const { programId } = req.params;

    const result = await query(
      `SELECT id, program_id, image_url, thumbnail_url, image_order, is_thumbnail, created_at
       FROM program_images
       WHERE program_id = $1
       ORDER BY image_order ASC, created_at ASC`,
      [parseInt(programId)]
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('[Program Images] Error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch images', 
      details: error.message 
    });
  }
});

// Set thumbnail for a program
app.put('/api/programs/:programId/images/:imageId/thumbnail', async (req, res) => {
  try {
    const { programId, imageId } = req.params;

    // Unset all thumbnails for this program
    await query(
      'UPDATE program_images SET is_thumbnail = FALSE WHERE program_id = $1',
      [parseInt(programId)]
    );

    // Set this image as thumbnail
    const result = await query(
      `UPDATE program_images 
       SET is_thumbnail = TRUE 
       WHERE id = $1 AND program_id = $2
       RETURNING id, program_id, image_url, thumbnail_url, is_thumbnail`,
      [parseInt(imageId), parseInt(programId)]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        error: 'Image not found' 
      });
    }

    console.log(`[Program Images] Set thumbnail for Program ${programId}: Image ${imageId}`);

    res.json({
      success: true,
      message: 'Thumbnail set successfully',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('[Program Images] Error:', error);
    res.status(500).json({ 
      error: 'Failed to set thumbnail', 
      details: error.message 
    });
  }
});

// Delete an image
app.delete('/api/programs/:programId/images/:imageId', async (req, res) => {
  try {
    const { programId, imageId } = req.params;

    const result = await query(
      'DELETE FROM program_images WHERE id = $1 AND program_id = $2 RETURNING id',
      [parseInt(imageId), parseInt(programId)]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        error: 'Image not found' 
      });
    }

    console.log(`[Program Images] Deleted image ${imageId} for Program ${programId}`);

    res.json({
      success: true,
      message: 'Image deleted successfully',
    });
  } catch (error) {
    console.error('[Program Images] Error:', error);
    res.status(500).json({ 
      error: 'Failed to delete image', 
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
