export interface BYOKProvider {
  id: string
  name: string
  description: string
  requiredKeys: string[]
  supportedModels: string[]
  configFields: {
    key: string
    label: string
    type: 'text' | 'password' | 'select'
    required: boolean
    placeholder?: string
    options?: { value: string; label: string }[]
  }[]
}

export const BYOK_PROVIDERS: BYOKProvider[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    description: 'Use your own OpenAI API key for GPT models',
    requiredKeys: ['apiKey'],
    supportedModels: [
      'gpt-4o',
      'gpt-4o-mini',
      'gpt-4-turbo',
      'gpt-3.5-turbo',
      'o1-preview',
      'o1-mini'
    ],
    configFields: [
      {
        key: 'apiKey',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'sk-...'
      },
      {
        key: 'organization',
        label: 'Organization ID (Optional)',
        type: 'text',
        required: false,
        placeholder: 'org-...'
      },
      {
        key: 'baseUrl',
        label: 'Base URL (Optional)',
        type: 'text',
        required: false,
        placeholder: 'https://api.openai.com/v1'
      }
    ]
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    description: 'Use your own Anthropic API key for Claude models',
    requiredKeys: ['apiKey'],
    supportedModels: [
      'claude-3-5-sonnet-20241022',
      'claude-3-5-haiku-20241022',
      'claude-3-opus-20240229',
      'claude-3-sonnet-20240229',
      'claude-3-haiku-20240307'
    ],
    configFields: [
      {
        key: 'apiKey',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'sk-ant-...'
      },
      {
        key: 'baseUrl',
        label: 'Base URL (Optional)',
        type: 'text',
        required: false,
        placeholder: 'https://api.anthropic.com'
      }
    ]
  },
  {
    id: 'google',
    name: 'Google AI',
    description: 'Use your own Google AI API key for Gemini models',
    requiredKeys: ['apiKey'],
    supportedModels: [
      'gemini-1.5-pro',
      'gemini-1.5-flash',
      'gemini-1.0-pro'
    ],
    configFields: [
      {
        key: 'apiKey',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'AIza...'
      }
    ]
  },
  {
    id: 'azure',
    name: 'Azure OpenAI',
    description: 'Use your Azure OpenAI deployment',
    requiredKeys: ['apiKey', 'endpoint', 'deploymentName'],
    supportedModels: [
      'gpt-4o',
      'gpt-4-turbo',
      'gpt-35-turbo'
    ],
    configFields: [
      {
        key: 'apiKey',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'Your Azure OpenAI API key'
      },
      {
        key: 'endpoint',
        label: 'Endpoint',
        type: 'text',
        required: true,
        placeholder: 'https://your-resource.openai.azure.com'
      },
      {
        key: 'deploymentName',
        label: 'Deployment Name',
        type: 'text',
        required: true,
        placeholder: 'gpt-4o'
      },
      {
        key: 'apiVersion',
        label: 'API Version',
        type: 'text',
        required: false,
        placeholder: '2024-02-15-preview'
      }
    ]
  }
]

export interface BYOKConfig {
  providerId: string
  enabled: boolean
  config: Record<string, string>
  createdAt: Date
  updatedAt: Date
}

export function validateBYOKConfig(providerId: string, config: Record<string, string>): string[] {
  const provider = BYOK_PROVIDERS.find(p => p.id === providerId)
  if (!provider) {
    return ['Invalid provider']
  }

  const errors: string[] = []
  
  for (const requiredKey of provider.requiredKeys) {
    if (!config[requiredKey] || config[requiredKey].trim() === '') {
      const field = provider.configFields.find(f => f.key === requiredKey)
      errors.push(`${field?.label || requiredKey} is required`)
    }
  }

  return errors
}

export function getBYOKProvider(providerId: string): BYOKProvider | undefined {
  return BYOK_PROVIDERS.find(p => p.id === providerId)
}

export function getAllSupportedModels(): string[] {
  return BYOK_PROVIDERS.flatMap(provider => provider.supportedModels)
}