// Test script for MVP API endpoint
// This tests the new chat-mvp endpoint with different API configurations

async function testMVPEndpoint() {
  const baseUrl = 'http://localhost:3847';

  // Test configuration - you'll need to add real API keys to test
  const testConfigs = [
    {
      name: 'OpenRouter',
      config: { openrouter_api_key: 'sk-or-v1-test' },
      shouldWork: false // Will fail with test key
    },
    {
      name: 'Anthropic',
      config: { anthropic_api_key: 'sk-ant-api03-test' },
      shouldWork: false // Will fail with test key
    },
    {
      name: 'No API Keys',
      config: {},
      shouldWork: false
    }
  ];

  console.log('Testing MVP Chat API Endpoint...\n');

  for (const test of testConfigs) {
    console.log(`Testing ${test.name}...`);

    try {
      const response = await fetch(`${baseUrl}/api/ai/chat-mvp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Config': JSON.stringify(test.config)
        },
        body: JSON.stringify({
          messages: [
            { role: 'user', content: 'Hello, this is a test message.' }
          ],
          model: 'claude-3.5-sonnet',
          max_tokens: 100
        })
      });

      const responseText = await response.text();

      if (response.ok) {
        const data = JSON.parse(responseText);
        console.log(`✅ Success: Received response with content length ${data.content?.length || 0}`);
      } else {
        console.log(`❌ Expected error (${response.status}): ${responseText.substring(0, 100)}`);
      }
    } catch (error) {
      console.log(`❌ Network error: ${error.message}`);
    }

    console.log('');
  }

  console.log('Test complete. To test with real API keys:');
  console.log('1. Open http://localhost:3847 in your browser');
  console.log('2. Open the Workspace Settings app');
  console.log('3. Enter your API keys and save them');
  console.log('4. Open the AI Chat app and test sending messages');
}

// Check if server is running first
fetch('http://localhost:3847')
  .then(() => {
    console.log('Server is running on port 3847\n');
    testMVPEndpoint();
  })
  .catch(() => {
    console.log('Error: Server is not running on port 3847');
    console.log('Please run: npm run dev');
  });