// ===================================
// MINECRAFT AI BOT - MASTER FILE
// Lightweight orchestration file
// All functionality moved to /managers, /bot_events, /bot_actions, /utils
// ===================================

import mineflayer from 'mineflayer';
import pathfinderPlugin from 'mineflayer-pathfinder';
import { CONFIG, validateConfig } from './utils/config.js';

const { pathfinder } = pathfinderPlugin;

// Import Managers
import { SurvivalBrain } from './managers/survivalBrain.js';
import { CraftingSystem } from './managers/craftingSystem.js';

// Import Event Handlers
import { onSpawn } from './bot_events/onSpawn.js';
import { onDeath } from './bot_events/onDeath.js';
import { onChat } from './bot_events/onChat.js';
import { onHealth } from './bot_events/onHealth.js';
import { onEntityHurt } from './bot_events/onEntityHurt.js';
import { onError } from './bot_events/onError.js';

// Import Actions
import { startIntelligentSurvival } from './bot_actions/startIntelligentSurvival.js';

// ===== STARTUP =====
console.log('🤖 Starting Minecraft AI Bot with Persistent Memory...');
console.log(`   Host: ${CONFIG.minecraft.host}:${CONFIG.minecraft.port}`);
console.log(`   Username: ${CONFIG.minecraft.username}`);
console.log(`   Version: ${CONFIG.minecraft.version || 'auto-detect'}`);
console.log(`   AI Provider: ${CONFIG.ai.provider} (${CONFIG.ai.model})`);
console.log(`   Survival Mode: ${CONFIG.survival.enabled ? '✅ ENABLED (Full Autonomy + Learning)' : '❌ DISABLED'}`);

validateConfig();

// ===== CREATE BOT =====
const bot = mineflayer.createBot(CONFIG.minecraft);
bot.loadPlugin(pathfinder);

// ===== GLOBAL STATE =====
export const botState = {
  isMoving: false,
  movementTimeout: null,
  isEating: false,
  isFighting: false,
  isExploring: false,
  isMining: false,
  currentGoal: null,
  lastHealthCheck: Date.now(),
  lastFoodCheck: Date.now(),
  lastExploreTime: Date.now(),
  homePosition: null,
  explorationMode: 'wander',
  currentActionId: null
};

// ===== SHARED SYSTEMS (exported for use by event handlers and actions) =====
export let brain = null;
export let crafting = null;

export function setBrain(newBrain) {
  brain = newBrain;
}

export function setCrafting(newCrafting) {
  crafting = newCrafting;
}

// ===== EVENT HANDLERS =====
bot.once('spawn', () => onSpawn(bot, CONFIG, botState, setBrain, setCrafting, startIntelligentSurvival));
bot.on('death', () => onDeath(bot, brain));
bot.on('chat', (username, message) => onChat(bot, username, message, CONFIG, brain, crafting, botState));
bot.on('health', () => onHealth(bot));
bot.on('entityHurt', (entity) => onEntityHurt(bot, entity));
bot.on('error', (err) => onError(err));

bot.on('kicked', async (reason) => {
  console.error('❌ Bot was kicked:', reason);
  if (brain) {
    await brain.shutdown();
  }
  process.exit(1);
});

bot.on('end', async () => {
  console.log('🔌 Bot disconnected');
  if (brain) {
    await brain.shutdown();
  }
  process.exit(0);
});

// ===== SHUTDOWN HANDLER =====
process.on('SIGINT', async () => {
  console.log('\n👋 Shutting down bot...');
  bot.clearControlStates();
  bot.pathfinder.setGoal(null);
  
  if (brain) {
    await brain.shutdown();
  }
  
  bot.quit();
  process.exit(0);
});

console.log('✅ Bot is ready with persistent memory and learning! 🧠🎓\n');

// Export bot for use by other modules
export default bot;
