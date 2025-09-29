#!/usr/bin/env node

// Endpoint Testing Script for LegacyAI OS
const https = require('https');
const http = require('http');

const BASE_URL = 'http://localhost:3847';
const TEST_RESULTS = [];

// Test Configuration
const TESTS = [
  {
    name: 'Homepage',
    url: '/',
    method: 'GET',
    expectedStatus: 200
  },
  {
    name: 'Terminal App',
    url: '/apps/terminal',
    method: 'GET',
    expectedStatus: 200
  },
  {
    name: 'Editor App',
    url: '/apps/editor',
    method: 'GET',
    expectedStatus: 200
  },
  {
    name: 'Settings App',
    url: '/apps/settings',
    method: 'GET',
    expectedStatus: 200
  },
  {
    name: 'AI Chat App',
    url: '/apps/ai-chat',
    method: 'GET',
    expectedStatus: 200
  },
  {
    name: 'Database Browser App',
    url: '/apps/database-browser',
    method: 'GET',
    expectedStatus: 200
  },
  {
    name: 'File Manager App',
    url: '/apps/file-manager',
    method: 'GET',
    expectedStatus: 200
  },
  {
    name: 'API - AI Respond',
    url: '/api/ai/respond',
    method: 'GET',
    expectedStatus: [405, 401, 200] // May return method not allowed or unauthorized
  },
  {
    name: 'API - Auth After Signup',
    url: '/api/auth/after-signup',
    method: 'GET',
    expectedStatus: [405, 401, 200]
  },
  {
    name: 'API - Billing Checkout',
    url: '/api/billing/checkout',
    method: 'GET',
    expectedStatus: [405, 401, 200]
  },
  {
    name: 'API - Database Query',
    url: '/api/db/query',
    method: 'GET',
    expectedStatus: [405, 401, 200]
  },
  {
    name: 'API - Config',
    url: '/api/config',
    method: 'GET',
    expectedStatus: [401, 200]
  }
];

function makeRequest(test) {
  return new Promise((resolve) => {
    const url = new URL(BASE_URL + test.url);
    const protocol = url.protocol === 'https:' ? https : http;

    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: test.method,
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 5000
    };

    const req = protocol.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const expectedStatuses = Array.isArray(test.expectedStatus)
          ? test.expectedStatus
          : [test.expectedStatus];

        const success = expectedStatuses.includes(res.statusCode);
        const result = {
          name: test.name,
          url: test.url,
          status: res.statusCode,
          success: success,
          message: success ? 'PASS' : `FAIL (Expected ${expectedStatuses.join(' or ')}, got ${res.statusCode})`
        };

        TEST_RESULTS.push(result);
        resolve(result);
      });
    });

    req.on('error', (error) => {
      const result = {
        name: test.name,
        url: test.url,
        status: 0,
        success: false,
        message: `ERROR: ${error.message}`
      };
      TEST_RESULTS.push(result);
      resolve(result);
    });

    req.on('timeout', () => {
      req.destroy();
      const result = {
        name: test.name,
        url: test.url,
        status: 0,
        success: false,
        message: 'TIMEOUT'
      };
      TEST_RESULTS.push(result);
      resolve(result);
    });

    req.end();
  });
}

async function runTests() {
  console.log('🔍 Testing LegacyAI OS Endpoints...\n');
  console.log(`Base URL: ${BASE_URL}\n`);
  console.log('─'.repeat(60));

  for (const test of TESTS) {
    const result = await makeRequest(test);
    const icon = result.success ? '✅' : '❌';
    console.log(`${icon} ${result.name.padEnd(25)} | ${result.url.padEnd(30)} | ${result.message}`);
  }

  console.log('─'.repeat(60));

  const passed = TEST_RESULTS.filter(r => r.success).length;
  const failed = TEST_RESULTS.filter(r => !r.success).length;
  const total = TEST_RESULTS.length;

  console.log(`\n📊 Test Summary:`);
  console.log(`   Total Tests: ${total}`);
  console.log(`   ✅ Passed: ${passed}`);
  console.log(`   ❌ Failed: ${failed}`);
  console.log(`   Success Rate: ${((passed/total) * 100).toFixed(1)}%`);

  if (failed > 0) {
    console.log('\n❌ Failed Tests:');
    TEST_RESULTS.filter(r => !r.success).forEach(r => {
      console.log(`   - ${r.name}: ${r.message}`);
    });
  }

  console.log('\n✨ Testing Complete!');
}

// Run the tests
runTests().catch(console.error);