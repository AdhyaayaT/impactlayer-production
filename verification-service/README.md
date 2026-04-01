# Verification Service

Backend API service for ImpactLayer verification modules (Attendance, Parent Confirmation, Audit).

## Quick Start

```bash
# Install dependencies (first time only)
npm install

# Start the service
npm start
```

The service will run on **http://localhost:3001**

## API Endpoints

### Health Check
```
GET /health
```

### Attendance Recording (Teacher)
```
POST /api/attendance/submit
Body: {
  "studentId": "STU-001",
  "programId": 0,
  "attendanceRecords": [
    {
      "date": "2024-01-15",
      "present": true,
      "notes": "On time"
    }
  ]
}
```

### Parent Confirmation
```
POST /api/parent/confirm
Body: {
  "studentId": "STU-001",
  "programId": 0,
  "tokenId": 123,
  "confirmed": true,
  "notes": "Confirmed attendance"
}
```

### Audit Reports (Auditor)
```
POST /api/attendance/audit
Body: {
  "programId": 0,
  "tokenId": 123,
  "auditData": {...},
  "findings": [...],
  "recommendation": "..."
}
```

### Verification Status
```
GET /api/verify/:tokenId
```

## Notes

- Data is stored in-memory (resets on restart)
- In production, connect to a database
- CORS is enabled for localhost:3000 (frontend)
