'use client';

import { useState, useEffect } from 'react';
import { Save, Key, AlertCircle, CheckCircle, TestTube } from 'lucide-react';

interface ApiConfig {
  openrouter_api_key?: string;
  anthropic_api_key?: string;
  openai_api_key?: string;
}

const API_CONFIGS = [
  {
    key: 'openrouter_api_key',
    label: 'OpenRouter API Key',
    description: 'Access multiple AI models through OpenRouter',
    placeholder: 'sk-or-v1-...',
    testEndpoint: 'https://openrouter.ai/api/v1/models',
  },
  {
    key: 'anthropic_api_key',
    label: 'Anthropic API Key',
    description: 'Direct access to Claude models',
    placeholder: 'sk-ant-api03-...',
    testEndpoint: 'https://api.anthropic.com/v1/models',
  },
  {
    key: 'openai_api_key',
    label: 'OpenAI API Key',
    description: 'Access GPT models',
    placeholder: 'sk-...',
    testEndpoint: 'https://api.openai.com/v1/models',
  },
];

export default function SettingsMVPApp() {
  const [config, setConfig] = useState<ApiConfig>({});
  const [tempConfig, setTempConfig] = useState<ApiConfig>({});
  const [saveStatus, setSaveStatus] = useState<Record<string, 'idle' | 'saving' | 'saved' | 'error'>>({});
  const [testStatus, setTestStatus] = useState<Record<string, 'idle' | 'testing' | 'success' | 'error'>>({});
  const [testMessages, setTestMessages] = useState<Record<string, string>>({});

  // Load from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('legacyai-api-config');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setConfig(parsed);
        setTempConfig(parsed);
      } catch (e) {
        console.error('Failed to parse stored API config:', e);
      }
    }
  }, []);

  const saveKey = (key: string) => {
    setSaveStatus({ ...saveStatus, [key]: 'saving' });

    const newConfig = { ...config, [key]: tempConfig[key as keyof ApiConfig] };
    setConfig(newConfig);

    // Save to localStorage
    localStorage.setItem('legacyai-api-config', JSON.stringify(newConfig));

    // Also save to sessionStorage for immediate access by API routes
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem('legacyai-api-config', JSON.stringify(newConfig));
    }

    setTimeout(() => {
      setSaveStatus({ ...saveStatus, [key]: 'saved' });
      setTimeout(() => {
        setSaveStatus({ ...saveStatus, [key]: 'idle' });
      }, 2000);
    }, 500);
  };

  const testApiKey = async (configKey: string) => {
    const apiConfig = API_CONFIGS.find(c => c.key === configKey);
    const apiKey = tempConfig[configKey as keyof ApiConfig];

    if (!apiConfig || !apiKey) {
      setTestMessages({ ...testMessages, [configKey]: 'No API key entered' });
      return;
    }

    setTestStatus({ ...testStatus, [configKey]: 'testing' });
    setTestMessages({ ...testMessages, [configKey]: 'Testing connection...' });

    try {
      let headers: HeadersInit = {};

      if (configKey === 'openrouter_api_key') {
        headers = { 'Authorization': `Bearer ${apiKey}` };
      } else if (configKey === 'anthropic_api_key') {
        headers = {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        };
      } else if (configKey === 'openai_api_key') {
        headers = { 'Authorization': `Bearer ${apiKey}` };
      }

      // For MVP, we'll just check if the key format looks valid
      // In production, you'd make an actual API call to validate
      let isValid = false;
      if (configKey === 'openrouter_api_key' && apiKey.startsWith('sk-or-v1-')) {
        isValid = true;
      } else if (configKey === 'anthropic_api_key' && apiKey.startsWith('sk-ant-')) {
        isValid = true;
      } else if (configKey === 'openai_api_key' && apiKey.startsWith('sk-')) {
        isValid = true;
      }

      if (isValid) {
        setTestStatus({ ...testStatus, [configKey]: 'success' });
        setTestMessages({ ...testMessages, [configKey]: '✓ API key format is valid' });
      } else {
        setTestStatus({ ...testStatus, [configKey]: 'error' });
        setTestMessages({ ...testMessages, [configKey]: 'Invalid API key format' });
      }
    } catch (error: any) {
      setTestStatus({ ...testStatus, [configKey]: 'error' });
      setTestMessages({ ...testMessages, [configKey]: error.message || 'Connection failed' });
    }

    setTimeout(() => {
      setTestStatus({ ...testStatus, [configKey]: 'idle' });
    }, 3000);
  };

  const clearKey = (key: string) => {
    const newConfig = { ...config };
    delete newConfig[key as keyof ApiConfig];
    setConfig(newConfig);

    const newTempConfig = { ...tempConfig };
    delete newTempConfig[key as keyof ApiConfig];
    setTempConfig(newTempConfig);

    localStorage.setItem('legacyai-api-config', JSON.stringify(newConfig));
    window.sessionStorage.setItem('legacyai-api-config', JSON.stringify(newConfig));

    setSaveStatus({ ...saveStatus, [key]: 'idle' });
    setTestStatus({ ...testStatus, [key]: 'idle' });
    setTestMessages({ ...testMessages, [key]: '' });
  };

  const hasAnyKey = Object.values(config).some(v => v && v.length > 0);

  return (
    <div className="flex h-full flex-col  ">
      <header className="border-b border-black/10 bg-black/5 text-slate-800 px-6 py-4">
        <h1 className="text-xl font-semibold text-slate-900">Workspace Settings</h1>
        <p className="text-sm text-slate-600">Configure API keys for AI services (MVP - stored locally)</p>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        {/* Status Banner */}
        {!hasAnyKey && (
          <div className="mb-6 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 text-amber-400" size={20} />
              <div>
                <p className="font-semibold text-amber-100">No API Keys Configured</p>
                <p className="mt-1 text-sm text-amber-700/80">
                  Add at least one API key below to enable AI features. Your keys are stored locally in your browser.
                </p>
              </div>
            </div>
          </div>
        )}

        {hasAnyKey && (
          <div className="mb-6 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4">
            <div className="flex items-start gap-3">
              <CheckCircle className="mt-0.5 text-emerald-400" size={20} />
              <div>
                <p className="font-semibold text-emerald-100">API Keys Configured</p>
                <p className="mt-1 text-sm text-emerald-600/80">
                  You can now use the AI Chat and other AI-powered features.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* API Key Configuration */}
        <div className="space-y-4">
          {API_CONFIGS.map(apiConfig => {
            const key = apiConfig.key;
            const value = tempConfig[key as keyof ApiConfig] || '';
            const savedValue = config[key as keyof ApiConfig] || '';
            const hasChanged = value !== savedValue;
            const status = saveStatus[key] || 'idle';
            const testState = testStatus[key] || 'idle';
            const testMsg = testMessages[key] || '';

            return (
              <div key={key} className="rounded-xl border border-black/10 bg-black/5 text-slate-800 p-5">
                <div className="mb-4">
                  <div className="flex items-center gap-2">
                    <Key size={16} className="text-slate-500" />
                    <h3 className="font-semibold">{apiConfig.label}</h3>
                    {savedValue && (
                      <span className="ml-2 rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-600">
                        Configured
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{apiConfig.description}</p>
                </div>

                <div className="flex gap-3">
                  <input
                    type="password" placeholder={apiConfig.placeholder}
                    value={value}
                    onChange={(e) => setTempConfig({ ...tempConfig, [key]: e.target.value })} className="flex-1 rounded-lg bg-black/40 px-4 py-2 text-sm  placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50" />

                  <button
                    onClick={() => testApiKey(key)}
                    disabled={!value || testState === 'testing'} className="flex items-center gap-2 rounded-lg bg-blue-500/20 px-4 py-2 text-sm font-medium text-blue-300 hover:bg-blue-500/30 disabled:text-slate-500 disabled:cursor-not-allowed" >
                    <TestTube size={16} />
                    {testState === 'testing' ? 'Testing...' : 'Test'}
                  </button>

                  <button
                    onClick={() => saveKey(key)}
                    disabled={!hasChanged || !value}
                    className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition disabled:text-slate-400 disabled:cursor-not-allowed ${
                      status === 'saved'
                        ? 'bg-emerald-500/20 text-emerald-600'
                        : 'bg-emerald-500 text-white hover:bg-emerald-400'
                    }`}
                  >
                    <Save size={16} />
                    {status === 'saving' ? 'Saving...' : status === 'saved' ? 'Saved!' : 'Save'}
                  </button>

                  {savedValue && (
                    <button
                      onClick={() => clearKey(key)} className="rounded-lg bg-rose-500/20 px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-500/30" >
                      Clear
                    </button>
                  )}
                </div>

                {testMsg && (
                  <div className={`mt-3 text-sm ${
                    testState === 'success' ? 'text-emerald-400' :
                    testState === 'error' ? 'text-rose-400' :
                    'text-slate-600'
                  }`}>
                    {testMsg}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Info Section */}
        <div className="mt-8 rounded-xl border border-black/10 bg-black/5 text-slate-800 p-5">
          <h3 className="mb-3 font-semibold text-slate-800">Getting API Keys</h3>
          <div className="space-y-2 text-sm text-slate-600">
            <div>
              <strong className="text-slate-700">OpenRouter:</strong> Sign up at{' '}
              <a href="https://openrouter.ai" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:text-emerald-600">
                openrouter.ai
              </a>{' '}
              for access to multiple AI models with a single API key.
            </div>
            <div>
              <strong className="text-slate-700">Anthropic:</strong> Get direct Claude access at{' '}
              <a href="https://console.anthropic.com" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:text-emerald-600">
                console.anthropic.com
              </a>
            </div>
            <div>
              <strong className="text-slate-700">OpenAI:</strong> Create an API key at{' '}
              <a href="https://platform.openai.com" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:text-emerald-600">
                platform.openai.com
              </a>
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-700/80">
          <p>
            <strong>MVP Note:</strong> API keys are stored in your browser&apos;s localStorage. In production, they would be encrypted and stored securely in Supabase.
          </p>
        </div>
      </div>
    </div>
  );
}