-- ImpactLayer Verification Service Database Schema
-- Run this script to initialize the PostgreSQL database

-- Students table
CREATE TABLE IF NOT EXISTS students (
    id SERIAL PRIMARY KEY,
    student_id VARCHAR(100) UNIQUE NOT NULL,
    program_id INTEGER NOT NULL,
    enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_students_program_id ON students(program_id);
CREATE INDEX IF NOT EXISTS idx_students_student_id ON students(student_id);

-- Parent phone numbers table
CREATE TABLE IF NOT EXISTS parent_phones (
    id SERIAL PRIMARY KEY,
    student_id VARCHAR(100) NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
    phone_number VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(student_id, phone_number)
);

CREATE INDEX IF NOT EXISTS idx_parent_phones_student_id ON parent_phones(student_id);
CREATE INDEX IF NOT EXISTS idx_parent_phones_phone_number ON parent_phones(phone_number);

-- Attendance records table
CREATE TABLE IF NOT EXISTS attendance_records (
    id SERIAL PRIMARY KEY,
    submission_id VARCHAR(100) NOT NULL,
    student_id VARCHAR(100) NOT NULL,
    program_id INTEGER NOT NULL,
    date DATE NOT NULL,
    present BOOLEAN NOT NULL,
    notes TEXT,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_attendance_student_id ON attendance_records(student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_program_id ON attendance_records(program_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance_records(date);
CREATE INDEX IF NOT EXISTS idx_attendance_submission_id ON attendance_records(submission_id);

-- Parent confirmations table
CREATE TABLE IF NOT EXISTS parent_confirmations (
    id SERIAL PRIMARY KEY,
    confirmation_id VARCHAR(100) UNIQUE NOT NULL,
    student_id VARCHAR(100) NOT NULL,
    program_id INTEGER NOT NULL,
    week_number INTEGER,
    confirmed BOOLEAN NOT NULL,
    confirmation_method VARCHAR(50) DEFAULT 'sms',
    phone_number VARCHAR(20),
    notes TEXT,
    confirmed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_parent_confirmations_student_id ON parent_confirmations(student_id);
CREATE INDEX IF NOT EXISTS idx_parent_confirmations_program_id ON parent_confirmations(program_id);
CREATE INDEX IF NOT EXISTS idx_parent_confirmations_confirmation_id ON parent_confirmations(confirmation_id);

-- Audit reports table
CREATE TABLE IF NOT EXISTS audit_reports (
    id SERIAL PRIMARY KEY,
    report_id VARCHAR(100) UNIQUE NOT NULL,
    program_id INTEGER NOT NULL,
    auditor_address VARCHAR(100),
    audit_date DATE NOT NULL,
    attendance_rate DECIMAL(5, 2),
    compliance_score DECIMAL(5, 2),
    findings TEXT,
    recommendations TEXT,
    verified BOOLEAN DEFAULT FALSE,
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_reports_program_id ON audit_reports(program_id);
CREATE INDEX IF NOT EXISTS idx_audit_reports_report_id ON audit_reports(report_id);
CREATE INDEX IF NOT EXISTS idx_audit_reports_auditor_address ON audit_reports(auditor_address);

-- Verification status table (tracks blockchain submission status)
CREATE TABLE IF NOT EXISTS verification_status (
    id SERIAL PRIMARY KEY,
    token_id INTEGER NOT NULL,
    student_id VARCHAR(100) NOT NULL,
    program_id INTEGER NOT NULL,
    attendance_complete BOOLEAN DEFAULT FALSE,
    parent_confirmation_complete BOOLEAN DEFAULT FALSE,
    audit_complete BOOLEAN DEFAULT FALSE,
    oracle_submission_status VARCHAR(50) DEFAULT 'pending', -- pending, submitted, verified, failed
    blockchain_tx_hash VARCHAR(100),
    submitted_at TIMESTAMP,
    verified_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(token_id)
);

CREATE INDEX IF NOT EXISTS idx_verification_status_token_id ON verification_status(token_id);
CREATE INDEX IF NOT EXISTS idx_verification_status_student_id ON verification_status(student_id);
CREATE INDEX IF NOT EXISTS idx_verification_status_program_id ON verification_status(program_id);

-- Program images table (stores images for programs)
CREATE TABLE IF NOT EXISTS program_images (
    id SERIAL PRIMARY KEY,
    program_id INTEGER NOT NULL,
    image_url TEXT NOT NULL,
    thumbnail_url TEXT,
    image_order INTEGER DEFAULT 0,
    is_thumbnail BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_program_images_program_id ON program_images(program_id);
CREATE INDEX IF NOT EXISTS idx_program_images_is_thumbnail ON program_images(program_id, is_thumbnail);
