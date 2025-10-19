import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Get the correct API key based on provider
function getApiKey(provider) {
  const providerLower = (provider || 'anthropic').toLowerCase();
  switch (providerLower) {
    case 'openai':
      return process.env.OPENAI_API_KEY;
    case 'anthropic':
      return process.env.ANTHROPIC_API_KEY;
    case 'xai':
      return process.env.XAI_API_KEY;
    case 'groq':
      return process.env.GROQ_API_KEY;
    default:
      return null;
  }
}

// Configuration from .env
export const CONFIG = {
  minecraft: {
    host: process.env.MINECRAFT_HOST || 'localhost',
    port: parseInt(process.env.MINECRAFT_PORT) || 25565,
    username: process.env.MINECRAFT_USERNAME || 'AIBot',
    version: process.env.MINECRAFT_VERSION === 'false' || process.env.MINECRAFT_VERSION === 'auto' 
      ? false 
      : (process.env.MINECRAFT_VERSION || false)
  },
  ai: {
    provider: process.env.AI_PROVIDER || 'anthropic',
    model: process.env.AI_MODEL || 'claude-3-sonnet-20240229',
    apiKey: getApiKey(process.env.AI_PROVIDER)
  },
  survival: {
    enabled: process.env.SURVIVAL_MODE !== 'false',
    autoExplore: true,
    eatWhenHungry: true,
    fightBack: true,
    avoidDanger: true,
    seekShelter: true,
    gatherResources: true
  }
};

// Validate configuration
export function validateConfig() {
  if (!CONFIG.ai.apiKey) {
    console.error(`❌ Missing API key for provider: ${CONFIG.ai.provider}`);
    console.error(`   Please set ${CONFIG.ai.provider.toUpperCase()}_API_KEY in .env`);
    process.exit(1);
  }
  console.log('✅ Configuration validated');
}
