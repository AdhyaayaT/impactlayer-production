# How Parent Confirmation Works

## Overview

Parent confirmation is **Layer 2** of the 4-layer verification system. Parents can verify their child's attendance through two methods:

1. **Web Interface** - Parents access a web form to confirm attendance
2. **SMS (Text Message)** - Parents receive SMS notifications and can reply to confirm

## Two Methods of Confirmation

### Method 1: Web Interface

**Access**: `/verification/parent-confirm`

**Who can access**: 
- Users with `PARENT` role
- Users with `ADMIN` role

**Process**:
1. Parent connects wallet (must have PARENT role)
2. Parent fills out form:
   - **Student ID**: The anonymous identifier for their child (e.g., "PROG-0-STU-001")
   - **Parent Phone Number**: Their contact number (with country code, e.g., "+1234567890")
   - **Confirmation Status**: 
     - ✓ **Confirm Attendance**: "I confirm my child attended school as recorded"
     - ✗ **Dispute Attendance**: "I dispute the attendance records"
3. Parent submits the form
4. System:
   - Registers the phone number (if not already registered)
   - Stores the confirmation record
   - Sends SMS confirmation (if Twilio is configured)

**Frontend Form Fields**:
```typescript
{
  studentId: string,      // e.g., "PROG-0-STU-001"
  parentPhone: string,    // e.g., "+1234567890"
  confirmed: boolean     // true = confirm, false = dispute
}
```

**API Endpoint**: `POST /api/attendance/parent-confirm`

### Method 2: SMS (Text Message)

**Setup Required**:
- Twilio account credentials (optional - works without for development)
- Parent phone number must be registered

**Process**:

#### Step 1: Register Parent Phone Number
- Phone number is automatically registered when parent submits via web form
- Or can be registered via: `POST /api/parent/register-phone`
  ```json
  {
    "studentId": "PROG-0-STU-001",
    "phoneNumber": "+1234567890"
  }
  ```

#### Step 2: Send SMS to Parent
- System sends SMS via: `POST /api/parent/send-sms`
  ```json
  {
    "studentId": "PROG-0-STU-001",
    "programId": 0,
    "weekNumber": 1
  }
  ```
- SMS message example:
  ```
  ImpactLayer: Please confirm your child's attendance for week 1. 
  Reply YES to confirm or NO if they were absent. Program ID: 0
  ```

#### Step 3: Parent Replies via SMS
- Parent replies with:
  - **YES** or **Y** → Confirms attendance
  - **NO** or **N** → Disputes attendance
- SMS webhook receives reply: `POST /api/parent/sms-webhook`
- System automatically creates confirmation record

**SMS Webhook Format (Twilio)**:
```json
{
  "From": "+1234567890",
  "Body": "YES"
}
```

## Data Flow

### 1. Parent Submits Confirmation

```
Parent (Web/SMS)
    ↓
Verification Service
    ↓
Stores in parentConfirmations[]
    ↓
Links to studentId
    ↓
Available for verification dashboard
```

### 2. Confirmation Record Structure

```javascript
{
  id: "1234567890",
  studentId: "PROG-0-STU-001",
  programId: 0,
  tokenId: null,  // Will be linked when credit is purchased
  confirmed: true,  // true = confirm, false = dispute
  notes: "Phone: +1234567890",
  confirmedAt: "2024-01-15T10:30:00Z",
  source: "web" | "sms",
  parentPhone: "+1234567890"
}
```

### 3. Linking to Credits

When a credit is purchased:
- System looks up the credit's `studentId`
- Finds parent confirmations for that `studentId`
- Links them together for verification

## Current Implementation Status

### ✅ Working Features

1. **Web Interface**
   - ✅ Parent can access `/verification/parent-confirm`
   - ✅ Form validation (phone number format, required fields)
   - ✅ Role-based access control (PARENT or ADMIN only)
   - ✅ Confirmation submission via API
   - ✅ Success/error feedback

2. **SMS Integration**
   - ✅ Twilio integration (optional - works without credentials)
   - ✅ SMS sending endpoint (`/api/parent/send-sms`)
   - ✅ SMS webhook for receiving replies (`/api/parent/sms-webhook`)
   - ✅ Phone number registration
   - ✅ Automatic confirmation record creation from SMS

3. **Data Storage**
   - ✅ In-memory storage (for PoC)
   - ✅ Stores by `studentId`
   - ✅ Links to `tokenId` when available
   - ✅ Tracks confirmation source (web vs SMS)

### ⚠️ Development Mode

**SMS Simulation**:
- If Twilio credentials are not set, SMS is **simulated** (logged to console)
- Real SMS requires:
  ```env
  TWILIO_ACCOUNT_SID=your_account_sid
  TWILIO_AUTH_TOKEN=your_auth_token
  TWILIO_PHONE_NUMBER=+1234567890
  ```

**In-Memory Storage**:
- Confirmations are stored in memory (lost on server restart)
- For production, needs database integration

## User Journey: Parent Confirmation

### Scenario 1: Web Confirmation

1. **Parent receives notification** (email, phone call, or sees it in app)
2. **Parent connects wallet** with PARENT role
3. **Parent navigates to** `/verification/parent-confirm`
4. **Parent enters**:
   - Their child's Student ID (e.g., "PROG-0-STU-001")
   - Their phone number
   - Confirmation status (Confirm or Dispute)
5. **Parent submits** form
6. **System confirms**:
   - ✅ "Parent confirmation submitted successfully! An SMS confirmation will be sent."
7. **Phone number is registered** for future SMS notifications

### Scenario 2: SMS Confirmation

1. **System sends SMS** to registered parent phone number:
   ```
   ImpactLayer: Please confirm your child's attendance for week 1. 
   Reply YES to confirm or NO if they were absent. Program ID: 0
   ```

2. **Parent replies** via SMS:
   - Replies "YES" to confirm
   - Replies "NO" to dispute

3. **System receives SMS** via webhook

4. **System creates confirmation** automatically:
   - Finds student by phone number
   - Creates confirmation record
   - Sets `source: "sms"`

5. **System responds** to parent:
   ```
   Thank you! Your confirmation has been recorded.
   ```

## API Endpoints

### 1. Submit Parent Confirmation (Web)
```
POST /api/attendance/parent-confirm
Content-Type: application/json

{
  "studentId": "PROG-0-STU-001",
  "parentPhone": "+1234567890",
  "confirmed": true
}
```

**Response**:
```json
{
  "success": true,
  "message": "Parent confirmation submitted successfully",
  "confirmationId": "1234567890",
  "data": {
    "id": "1234567890",
    "studentId": "PROG-0-STU-001",
    "programId": 0,
    "confirmed": true,
    "confirmedAt": "2024-01-15T10:30:00Z",
    "source": "web"
  }
}
```

### 2. Register Phone Number
```
POST /api/parent/register-phone
Content-Type: application/json

{
  "studentId": "PROG-0-STU-001",
  "phoneNumber": "+1234567890"
}
```

### 3. Send SMS to Parent
```
POST /api/parent/send-sms
Content-Type: application/json

{
  "studentId": "PROG-0-STU-001",
  "programId": 0,
  "weekNumber": 1
}
```

### 4. SMS Webhook (Twilio)
```
POST /api/parent/sms-webhook
Content-Type: application/x-www-form-urlencoded

From=+1234567890&Body=YES
```

## Verification Dashboard Integration

When viewing a credit on the verification dashboard:

1. **System fetches credit info** from blockchain:
   - Gets `studentId` from `CreditInfo`

2. **System queries verification service**:
   - Gets parent confirmations for that `studentId`
   - Shows confirmation status

3. **Display**:
   - ✅ **Confirmed**: Parent confirmed attendance
   - ❌ **Disputed**: Parent disputed attendance
   - ⏳ **Pending**: No confirmation yet

## Security & Privacy

### ✅ Current Protections

1. **Role-Based Access**: Only PARENT and ADMIN roles can access confirmation page
2. **Wallet Connection**: Requires wallet connection for web interface
3. **Phone Number Validation**: Validates phone number format
4. **Anonymous Student IDs**: Students are identified by anonymous IDs, not names

### ⚠️ Production Considerations

1. **Phone Number Verification**: Should verify phone ownership (e.g., SMS code)
2. **Rate Limiting**: Prevent spam submissions
3. **Database**: Move from in-memory to persistent database
4. **Encryption**: Encrypt sensitive data
5. **Audit Logging**: Log all confirmation attempts

## Testing Parent Confirmation

### Test Web Confirmation

1. **Connect as Parent**:
   - Use Parent wallet: `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC`
   - Ensure wallet has PARENT role

2. **Navigate to**: `http://localhost:3000/verification/parent-confirm`

3. **Fill form**:
   - Student ID: `PROG-0-STU-001` (or any enrolled student)
   - Phone: `+1234567890`
   - Confirmation: Select "Confirm Attendance"

4. **Submit** and verify success message

### Test SMS Confirmation (Simulated)

1. **Register phone**:
   ```bash
   curl -X POST http://localhost:3001/api/parent/register-phone \
     -H "Content-Type: application/json" \
     -d '{"studentId": "PROG-0-STU-001", "phoneNumber": "+1234567890"}'
   ```

2. **Send SMS** (simulated):
   ```bash
   curl -X POST http://localhost:3001/api/parent/send-sms \
     -H "Content-Type: application/json" \
     -d '{"studentId": "PROG-0-STU-001", "programId": 0, "weekNumber": 1}'
   ```

3. **Check logs** for simulated SMS message

### Test SMS Webhook

```bash
curl -X POST http://localhost:3001/api/parent/sms-webhook \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "From=+1234567890&Body=YES"
```

## Summary

**Parent confirmation works through**:
1. **Web Interface** - Parents fill out a form on the website
2. **SMS** - Parents receive text messages and reply

**Both methods**:
- Store confirmation records linked to `studentId`
- Support both confirmation and dispute
- Register phone numbers for future SMS notifications
- Integrate with the verification dashboard

**Current status**: ✅ Fully functional for PoC, needs database integration for production.
