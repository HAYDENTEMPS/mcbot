// onSpawn.js - Bot spawn event handler
import { SurvivalBrain } from '../managers/survivalBrain.js';
import { CraftingSystem } from '../managers/craftingSystem.js';

export async function onSpawn(bot, CONFIG, botState, setBrain, setCrafting, startIntelligentSurvival) {
  console.log('✅ Bot spawned in game!');
  console.log(`   Position: ${bot.entity.position}`);
  
  // Wait for chunks to load before doing anything
  console.log('⏳ Waiting for world chunks to load...');
  await new Promise(resolve => setTimeout(resolve, 3000));
  console.log('✅ World chunks loaded!');
  
  botState.homePosition = bot.entity.position.clone();
  
  // Initialize brain and crafting systems
  const brain = new SurvivalBrain(bot);
  const crafting = new CraftingSystem(bot);
  
  // Connect brain and crafting
  brain.setCraftingSystem(crafting);
  
  // Set the global references
  setBrain(brain);
  setCrafting(crafting);
  
  // Initialize brain (load from disk or create new)
  console.log('🧠 Initializing brain memory system...');
  const initialized = await brain.initialize();
  
  if (!initialized) {
    console.error('❌ Failed to initialize brain');
    return;
  }
  
  bot.chat('Hello! I have persistent memory and learn from experience! 🧠💎');
  
  if (CONFIG.survival.enabled) {
    console.log('🛡️  Autonomous survival with reinforcement learning active!');
    console.log('🧠 Brain persists across restarts - I remember everything!');
    console.log('🎓 Learning system enabled - I improve with experience!');
    console.log('🎯 Main Goal: Get full diamond weapons and armor');
    
    setTimeout(() => {
      startIntelligentSurvival(bot, CONFIG, botState, brain, crafting);
    }, 2000);
  }
}
