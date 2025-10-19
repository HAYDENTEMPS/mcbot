import dotenv from 'dotenv';
import { askAI, parseAIResponse } from './aiClient.js';
import readline from 'readline';

// Load environment variables
dotenv.config();

const CONFIG = {
  ai: {
    provider: process.env.AI_PROVIDER || 'anthropic',
    model: process.env.AI_MODEL || 'claude-3-5-sonnet-20241022',
    apiKey: getApiKey(process.env.AI_PROVIDER)
  }
};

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

console.log('🧪 AI Test Mode - No Minecraft Connection Required\n');
console.log(`AI Provider: ${CONFIG.ai.provider}`);
console.log(`AI Model: ${CONFIG.ai.model}\n`);

if (!CONFIG.ai.apiKey) {
  console.error(`❌ Missing API key for ${CONFIG.ai.provider}`);
  process.exit(1);
}

// Simulated bot state
const botState = {
  position: { x: 100, y: 64, z: -200 },
  health: 20,
  food: 18,
  nearbyEntities: ['Zombie', 'Cow', 'Chicken']
};

function getWorldContext() {
  return `Position: ${botState.position.x}, ${botState.position.y}, ${botState.position.z} | ` +
         `Health: ${botState.health}/20 | Food: ${botState.food}/20 | ` +
         `Nearby: ${botState.nearbyEntities.join(', ')}`;
}

async function testAI(userMessage) {
  console.log(`\n💬 You: ${userMessage}`);
  
  const messages = [
    {
      role: 'system',
      content: `You are a Minecraft bot. Respond ONLY with valid JSON in this exact format:
{"action": "say"|"move"|"dig"|"stop", "params": {...}}

Available actions:
- say: {"text": "message"} - Say something in chat
- move: {"direction": "forward"|"back"|"left"|"right", "duration": 1-5} - Move for N seconds
- dig: {"target": "below"|"front"} - Dig block below or in front
- stop: {} - Stop all movement

Current state: ${getWorldContext()}

Be helpful, concise, and choose appropriate actions. Always respond with valid JSON only.`
    },
    {
      role: 'user',
      content: userMessage
    }
  ];

  try {
    console.log('🤖 AI is thinking...');
    const response = await askAI(
      CONFIG.ai.provider,
      CONFIG.ai.model,
      messages,
      CONFIG.ai.apiKey,
      200
    );

    console.log('\n📝 Raw AI Response:');
    console.log(response);

    const action = parseAIResponse(response);
    
    if (action) {
      console.log('\n✅ Parsed Action:');
      console.log(JSON.stringify(action, null, 2));
      
      console.log('\n🎮 Simulated Execution:');
      switch (action.action) {
        case 'say':
          console.log(`   💬 Bot says: "${action.params.text}"`);
          break;
        case 'move':
          console.log(`   🏃 Moving ${action.params.direction} for ${action.params.duration}s`);
          break;
        case 'dig':
          console.log(`   ⛏️  Digging ${action.params.target}`);
          break;
        case 'stop':
          console.log(`   🛑 Stopping all movement`);
          break;
        default:
          console.log(`   ❓ Unknown action: ${action.action}`);
      }
    } else {
      console.log('\n❌ Failed to parse valid action from AI response');
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
  }
}

// Interactive mode
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('✅ Test mode ready! Type messages to test the AI (type "exit" to quit)\n');
console.log('Example commands:');
console.log('  - hello');
console.log('  - what do you see?');
console.log('  - move forward');
console.log('  - dig below\n');

function prompt() {
  rl.question('> ', async (input) => {
    const trimmed = input.trim();
    
    if (trimmed.toLowerCase() === 'exit' || trimmed.toLowerCase() === 'quit') {
      console.log('\n👋 Goodbye!');
      rl.close();
      return;
    }
    
    if (trimmed) {
      await testAI(trimmed);
    }
    
    prompt();
  });
}

prompt();
