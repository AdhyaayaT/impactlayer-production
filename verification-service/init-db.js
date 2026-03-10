#!/usr/bin/env node

/**
 * Database Initialization Script
 * Run this script to set up the PostgreSQL database schema
 * Usage: node init-db.js
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function initializeDatabase() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
  });

  try {
    console.log('🔄 Connecting to PostgreSQL database...');
    await pool.query('SELECT NOW()');
    console.log('✅ Connected to database');

    console.log('🔄 Reading schema file...');
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    console.log('🔄 Creating tables...');
    await pool.query(schema);
    console.log('✅ Database schema initialized successfully');

    console.log('\n📊 Database tables created:');
    console.log('   - students');
    console.log('   - parent_phones');
    console.log('   - attendance_records');
    console.log('   - parent_confirmations');
    console.log('   - audit_reports');
    console.log('   - verification_status');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error initializing database:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

initializeDatabase();
