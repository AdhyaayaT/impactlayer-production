# How Verification Data Works

## The Problem

The verification dashboard shows "Unknown" status and all layers as "Not Started" because:

1. **Data is stored by `studentId`** (e.g., "PROG-0-STU-001")
2. **But credits are identified by `tokenId`** (e.g., 0, 1, 2...)
3. **The link between them** needs to be established

## How It Works Now

### Data Flow

```
┌─────────────────────────────────────────────────────────┐
│  Credit (Token ID: 0)                                    │
│  ├─ studentId: "PROG-0-STU-001" (stored in contract)   │
│  └─ programId: 0                                         │
└─────────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────────┐
│  Verification Service                                    │
│  1. Fetches credit info from blockchain                  │
│  2. Extracts studentId from credit                       │
│  3. Looks up data by studentId:                          │
│     - Attendance records (by studentId)                  │
│     - Parent confirmations (by studentId)                │
│     - Audit reports (by programId)                       │
└─────────────────────────────────────────────────────────┘
```

### Step-by-Step Process

1. **User enters Token ID** (e.g., 0) in dashboard
2. **Frontend fetches credit info** from `ImpactCreditUSDC.getCreditInfo(tokenId)`
3. **Frontend calls** `/api/verify/:tokenId`
4. **Backend fetches credit info** from blockchain to get `studentId`
5. **Backend looks up data**:
   - Attendance: `attendanceRecords.filter(r => r.studentId === studentId)`
   - Parent: `parentConfirmations.filter(c => c.studentId === studentId)`
   - Audit: `auditReports.filter(a => a.programId === programId)`
6. **Backend calculates** attendance rate from all layers
7. **Returns aggregated data** to frontend

## How to Get Data Showing

### Option 1: Submit Data Using Student ID

When submitting attendance, use the student ID from the credit:

1. **Get student ID from credit**:
   ```javascript
   const creditInfo = await contract.getCreditInfo(0);
   const studentId = creditInfo.studentId; // "PROG-0-STU-001"
   ```

2. **Submit attendance with that student ID**:
   ```bash
   curl -X POST http://localhost:3001/api/attendance/submit \
     -H "Content-Type: application/json" \
     -d '{
       "studentId": "PROG-0-STU-001",
       "programId": 0,
       "attendanceRecords": [{"date": "2024-01-15", "present": true}]
     }'
   ```

3. **Submit parent confirmation**:
   ```bash
   curl -X POST http://localhost:3001/api/attendance/parent-confirm \
     -H "Content-Type: application/json" \
     -d '{
       "studentId": "PROG-0-STU-001",
       "parentPhone": "+1234567890",
       "confirmed": true
     }'
   ```

4. **Submit audit** (uses programId):
   ```bash
   curl -X POST http://localhost:3001/api/attendance/audit \
     -H "Content-Type: application/json" \
     -d '{
       "programId": 0,
       "auditReport": "Test audit",
       "attendanceRate": 90,
       "spotChecks": 10,
       "verifiedAttendances": 9
     }'
   ```

5. **Check verification status**:
   ```bash
   curl http://localhost:3001/api/verify/0
   ```

### Option 2: Use the Frontend Forms

1. **Record Attendance** (`/verification/attendance`):
   - Select program
   - Select student ID from dropdown (shows enrolled students)
   - Add attendance records
   - Submit

2. **Parent Confirmation** (`/verification/parent-confirm`):
   - Enter student ID (e.g., "PROG-0-STU-001")
   - Enter parent phone
   - Confirm or dispute
   - Submit

3. **Submit Audit** (`/verification/audit`):
   - Select program
   - Enter audit data
   - Submit

4. **View Dashboard** (`/verification/dashboard`):
   - Enter token ID
   - See all verification layers
   - Click "Submit to Blockchain" when ready

## Data Linking

### Current Implementation

The verification service now:
1. ✅ Fetches `studentId` from blockchain when you query by `tokenId`
2. ✅ Looks up attendance by `studentId`
3. ✅ Looks up parent confirmations by `studentId`
4. ✅ Looks up audits by `programId`
5. ✅ Calculates attendance rate automatically
6. ✅ Shows all data in dashboard

### Student ID Format

Student IDs follow this pattern:
```
PROG-{programId}-STU-{studentNumber}
```

Examples:
- `PROG-0-STU-001` - First student in program 0
- `PROG-0-STU-002` - Second student in program 0
- `PROG-1-STU-001` - First student in program 1

## Troubleshooting

### If you see "Not Started" for all layers:

1. **Check if credit exists**:
   ```bash
   # Check on-chain
   curl -X POST http://localhost:8545 \
     -H "Content-Type: application/json" \
     -d '{
       "jsonrpc": "2.0",
       "method": "eth_call",
       "params": [{
         "to": "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9",
         "data": "0x..." // getCreditInfo(0)
       }, "latest"],
       "id": 1
     }'
   ```

2. **Check if data exists**:
   ```bash
   # Check attendance
   curl http://localhost:3001/api/attendance/program/0
   
   # Check parent confirmations
   curl http://localhost:3001/api/parent/token/0
   
   # Check audits
   curl http://localhost:3001/api/audit/token/0
   ```

3. **Verify student ID matches**:
   - Get student ID from credit: `creditInfo.studentId`
   - Make sure attendance uses same student ID
   - Make sure parent confirmation uses same student ID

### If attendance rate shows "N/A":

- No attendance records found for this token/student
- Submit attendance records first using the student ID

### If status shows "Unknown":

- Credit might not exist
- Check token ID is correct
- Verify contract address is correct

## Example: Complete Flow

```bash
# 1. Get student ID from credit (Token ID 0)
# Credit has studentId: "PROG-0-STU-001"

# 2. Submit attendance
curl -X POST http://localhost:3001/api/attendance/submit \
  -d '{"studentId":"PROG-0-STU-001","programId":0,"attendanceRecords":[{"date":"2024-01-15","present":true}]}'

# 3. Submit parent confirmation
curl -X POST http://localhost:3001/api/attendance/parent-confirm \
  -d '{"studentId":"PROG-0-STU-001","parentPhone":"+1234567890","confirmed":true}'

# 4. Submit audit
curl -X POST http://localhost:3001/api/attendance/audit \
  -d '{"programId":0,"auditReport":"Test","attendanceRate":90,"spotChecks":10,"verifiedAttendances":9}'

# 5. Check verification (now shows all data!)
curl http://localhost:3001/api/verify/0

# 6. Submit to blockchain
curl -X POST http://localhost:3001/api/verify/aggregate-and-submit/0
```

## Summary

**The data linking now works automatically!** 

When you query `/api/verify/:tokenId`, the service:
1. Fetches the credit from blockchain
2. Gets the `studentId` from the credit
3. Looks up all data using that `studentId`
4. Returns everything linked together

Just make sure you submit data using the correct student ID that matches the credit's student ID.
