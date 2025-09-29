#!/usr/bin/env node

// Supabase Connection Test
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log('🔍 Testing Supabase Configuration...\n');
console.log('─'.repeat(60));

// Test 1: Check environment variables
console.log('📋 Environment Variables:');
console.log(`   URL: ${supabaseUrl ? '✅ Set' : '❌ Missing'}`);
console.log(`   Anon Key: ${supabaseAnonKey ? '✅ Set' : '❌ Missing'}`);
console.log(`   Service Key: ${supabaseServiceKey ? '✅ Set' : '❌ Missing'}`);
console.log('');

if (!supabaseUrl || !supabaseAnonKey) {
  console.log('❌ Missing required Supabase environment variables!');
  process.exit(1);
}

// Test 2: Create client and test connection
async function testConnection() {
  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  console.log('🔌 Testing Supabase Connection:');

  try {
    // Test auth health
    const { data: authData, error: authError } = await supabase.auth.getSession();
    if (!authError) {
      console.log('   ✅ Auth service connected');
    } else {
      console.log(`   ❌ Auth error: ${authError.message}`);
    }

    // Test database connection (try to query a simple count)
    const { count, error: dbError } = await supabase
      .from('orgs')
      .select('*', { count: 'exact', head: true });

    if (!dbError) {
      console.log('   ✅ Database connected');
      console.log(`   📊 orgs table exists (${count ?? 0} records)`);
    } else {
      console.log(`   ❌ Database error: ${dbError.message}`);
    }

    // Test storage buckets
    const { data: buckets, error: storageError } = await supabase
      .storage
      .listBuckets();

    if (!storageError) {
      console.log('   ✅ Storage service connected');
      console.log(`   📦 Buckets: ${buckets.map(b => b.name).join(', ') || 'None'}`);
    } else {
      console.log(`   ❌ Storage error: ${storageError.message}`);
    }

  } catch (error) {
    console.log(`   ❌ Connection failed: ${error.message}`);
  }

  console.log('');

  // Test 3: Check tables with service role
  if (supabaseServiceKey) {
    console.log('🔐 Testing Service Role Access:');
    const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

    try {
      // Get list of tables
      const { data: tables, error: tablesError } = await serviceClient
        .from('orgs')
        .select('*', { count: 'exact', head: true });

      if (!tablesError) {
        console.log('   ✅ Service role access works');

        // Check critical tables
        const criticalTables = [
          'orgs',
          'org_members',
          'projects',
          'billing_accounts',
          'credits_ledger',
          'ai_usage',
          'analytics_events'
        ];

        console.log('   📊 Checking critical tables:');
        for (const table of criticalTables) {
          const { error } = await serviceClient
            .from(table)
            .select('*', { count: 'exact', head: true });

          if (!error) {
            console.log(`      ✅ ${table}`);
          } else {
            console.log(`      ❌ ${table}: ${error.message}`);
          }
        }
      } else {
        console.log(`   ❌ Service role error: ${tablesError.message}`);
      }
    } catch (error) {
      console.log(`   ❌ Service role failed: ${error.message}`);
    }
  }
}

testConnection().then(() => {
  console.log('─'.repeat(60));
  console.log('\n✨ Supabase testing complete!');
}).catch(error => {
  console.error('❌ Test failed:', error);
  process.exit(1);
});