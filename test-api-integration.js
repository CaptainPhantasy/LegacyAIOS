// Comprehensive API Integration Test
// Tests all entry points and validates LLM connections

const fetch = require('node-fetch');

// Configuration
const BASE_URL = 'http://localhost:3847';
const TEST_TIMEOUT = 30000; // 30 seconds timeout

// Color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[36m',
  bold: '\x1b[1m'
};

// Helper function to log with colors
function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

// Helper to get stored API configuration
function getStoredApiConfig() {
  // Simulate reading from localStorage (in real browser environment)
  // For testing, we'll use mock config - replace with actual keys for real test
  return {
    openrouter_api_key: process.env.OPENROUTER_API_KEY || '',
    openai_api_key: process.env.OPENAI_API_KEY || '',
    anthropic_api_key: process.env.ANTHROPIC_API_KEY || ''
  };
}

// Test 1: Verify MVP Chat API endpoint
async function testChatMVPEndpoint() {
  log('\n=== Testing /api/ai/chat-mvp Endpoint ===', 'blue');

  const apiConfig = getStoredApiConfig();
  const hasValidKey = Object.values(apiConfig).some(key => key && key.length > 0);

  if (!hasValidKey) {
    log('⚠️  No API keys found. Please configure keys in Workspace Settings', 'yellow');
    log('   Set environment variables: OPENROUTER_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY', 'yellow');
    return false;
  }

  try {
    const response = await fetch(`${BASE_URL}/api/ai/chat-mvp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Config': JSON.stringify(apiConfig)
      },
      body: JSON.stringify({
        messages: [
          { role: 'user', content: 'Say "Hello from LegacyAI OS test" in exactly 5 words.' }
        ],
        model: 'claude-3.5-sonnet',
        max_tokens: 50
      })
    });

    const responseText = await response.text();

    if (response.ok) {
      const data = JSON.parse(responseText);
      log('✅ Chat MVP endpoint working', 'green');
      log(`   Response: ${data.content?.substring(0, 100)}...`, 'green');
      log(`   Tokens used: ${JSON.stringify(data.usage)}`, 'green');
      return true;
    } else {
      log(`❌ Chat MVP endpoint failed: ${response.status}`, 'red');
      log(`   Error: ${responseText.substring(0, 200)}`, 'red');
      return false;
    }
  } catch (error) {
    log(`❌ Network error: ${error.message}`, 'red');
    return false;
  }
}

// Test 2: Test different providers
async function testProviderPriority() {
  log('\n=== Testing Provider Priority ===', 'blue');

  const testConfigs = [
    {
      name: 'OpenRouter Only',
      config: {
        openrouter_api_key: process.env.OPENROUTER_API_KEY || 'sk-or-v1-test',
        openai_api_key: '',
        anthropic_api_key: ''
      },
      expectedProvider: 'openrouter'
    },
    {
      name: 'Anthropic Only',
      config: {
        openrouter_api_key: '',
        anthropic_api_key: process.env.ANTHROPIC_API_KEY || 'sk-ant-api03-test',
        openai_api_key: ''
      },
      expectedProvider: 'anthropic'
    },
    {
      name: 'OpenAI Only',
      config: {
        openrouter_api_key: '',
        anthropic_api_key: '',
        openai_api_key: process.env.OPENAI_API_KEY || 'sk-test'
      },
      expectedProvider: 'openai'
    }
  ];

  let allPassed = true;

  for (const test of testConfigs) {
    log(`\nTesting ${test.name}...`, 'yellow');

    // Skip if no real key is available
    const hasRealKey = Object.values(test.config).some(key => key && !key.includes('test'));
    if (!hasRealKey) {
      log(`   ⏭️  Skipped (no real API key for ${test.expectedProvider})`, 'yellow');
      continue;
    }

    try {
      const response = await fetch(`${BASE_URL}/api/ai/chat-mvp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Config': JSON.stringify(test.config)
        },
        body: JSON.stringify({
          messages: [
            { role: 'user', content: 'Reply with just the word "test".' }
          ],
          model: 'claude-3.5-sonnet',
          max_tokens: 10
        })
      });

      if (response.ok) {
        log(`   ✅ ${test.expectedProvider} provider working`, 'green');
      } else {
        const error = await response.text();
        log(`   ❌ ${test.expectedProvider} provider failed: ${error.substring(0, 100)}`, 'red');
        allPassed = false;
      }
    } catch (error) {
      log(`   ❌ Network error: ${error.message}`, 'red');
      allPassed = false;
    }
  }

  return allPassed;
}

// Test 3: Test error handling
async function testErrorHandling() {
  log('\n=== Testing Error Handling ===', 'blue');

  const errorTests = [
    {
      name: 'No API Config',
      config: {},
      expectedError: 'No valid API key'
    },
    {
      name: 'Invalid API Key',
      config: { openrouter_api_key: 'invalid-key-format' },
      expectedError: 'API error'
    },
    {
      name: 'Missing Messages',
      config: { openrouter_api_key: 'sk-or-v1-test' },
      body: { model: 'claude-3.5-sonnet', max_tokens: 100 },
      expectedError: 'messages'
    }
  ];

  let allPassed = true;

  for (const test of errorTests) {
    log(`\nTesting ${test.name}...`, 'yellow');

    try {
      const body = test.body || {
        messages: [{ role: 'user', content: 'test' }],
        model: 'claude-3.5-sonnet',
        max_tokens: 10
      };

      const response = await fetch(`${BASE_URL}/api/ai/chat-mvp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Config': JSON.stringify(test.config)
        },
        body: JSON.stringify(body)
      });

      const responseText = await response.text();

      if (!response.ok && responseText.toLowerCase().includes(test.expectedError.toLowerCase())) {
        log(`   ✅ Error handled correctly: ${responseText.substring(0, 100)}`, 'green');
      } else {
        log(`   ❌ Unexpected response: ${responseText.substring(0, 100)}`, 'red');
        allPassed = false;
      }
    } catch (error) {
      log(`   ❌ Unexpected error: ${error.message}`, 'red');
      allPassed = false;
    }
  }

  return allPassed;
}

// Test 4: Test AI Chat app integration
async function testAIChatIntegration() {
  log('\n=== Testing AI Chat App Integration ===', 'blue');

  // This simulates what the AI Chat app does
  const apiConfig = getStoredApiConfig();
  const hasValidKey = Object.values(apiConfig).some(key => key && key.length > 0 && !key.includes('test'));

  if (!hasValidKey) {
    log('⚠️  Cannot test AI Chat without real API keys', 'yellow');
    return null;
  }

  const testMessages = [
    { role: 'user', content: 'What is 2+2?' },
    { role: 'assistant', content: '2+2 equals 4.' },
    { role: 'user', content: 'And what is 3+3?' }
  ];

  try {
    log('Testing multi-turn conversation...', 'yellow');

    const response = await fetch(`${BASE_URL}/api/ai/chat-mvp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Config': JSON.stringify(apiConfig)
      },
      body: JSON.stringify({
        messages: testMessages,
        model: 'claude-3.5-sonnet',
        max_tokens: 100
      })
    });

    if (response.ok) {
      const data = await response.json();
      log('✅ AI Chat multi-turn conversation working', 'green');
      log(`   Response: ${data.content?.substring(0, 100)}...`, 'green');
      return true;
    } else {
      const error = await response.text();
      log(`❌ AI Chat conversation failed: ${error.substring(0, 100)}`, 'red');
      return false;
    }
  } catch (error) {
    log(`❌ Network error: ${error.message}`, 'red');
    return false;
  }
}

// Main test runner
async function runAllTests() {
  log('\n' + '='.repeat(60), 'bold');
  log('LegacyAI OS - API Integration Test Suite', 'bold');
  log('='.repeat(60), 'bold');

  log('\nChecking server connection...', 'yellow');

  try {
    const response = await fetch(BASE_URL);
    if (response.ok) {
      log('✅ Server is running on port 3847', 'green');
    }
  } catch (error) {
    log('❌ Server is not running. Please start with: npm run dev', 'red');
    process.exit(1);
  }

  const results = {
    chatMVP: await testChatMVPEndpoint(),
    providers: await testProviderPriority(),
    errorHandling: await testErrorHandling(),
    aiChat: await testAIChatIntegration()
  };

  // Summary
  log('\n' + '='.repeat(60), 'bold');
  log('TEST SUMMARY', 'bold');
  log('='.repeat(60), 'bold');

  const tests = Object.entries(results);
  const passed = tests.filter(([, result]) => result === true).length;
  const failed = tests.filter(([, result]) => result === false).length;
  const skipped = tests.filter(([, result]) => result === null).length;

  log(`\nTotal Tests: ${tests.length}`, 'blue');
  if (passed > 0) log(`Passed: ${passed}`, 'green');
  if (failed > 0) log(`Failed: ${failed}`, 'red');
  if (skipped > 0) log(`Skipped: ${skipped}`, 'yellow');

  if (failed === 0 && passed > 0) {
    log('\n🎉 All tests passed successfully!', 'green');
  } else if (failed > 0) {
    log('\n⚠️  Some tests failed. Please check the errors above.', 'red');
  } else {
    log('\n📝 No tests could run with real API keys. Please configure API keys.', 'yellow');
  }

  log('\n' + '='.repeat(60) + '\n', 'bold');
}

// Run tests
runAllTests().catch(error => {
  log(`\n❌ Fatal error: ${error.message}`, 'red');
  process.exit(1);
});