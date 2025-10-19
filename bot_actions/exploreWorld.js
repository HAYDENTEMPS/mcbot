import minecraftData from 'minecraft-data';
import pathfinderPlugin from 'mineflayer-pathfinder';

const { Movements, goals } = pathfinderPlugin;

export function exploreWorld(bot, botState, brain) {
  if (botState.isExploring && Date.now() - botState.lastExploreTime < 10000) {
    return;
  }
  
  // Start learning action
  const actionId = brain?.learning?.startAction('exploring_caves', {
    health: bot.health,
    hunger: bot.food
  });
  
  botState.isExploring = true;
  botState.lastExploreTime = Date.now();
  
  // IMPROVED: Try to explore towards areas with different biomes/terrain
  // This increases chances of finding resources
  const angle = Math.random() * Math.PI * 2;
  const distance = 30 + Math.random() * 40; // Increased range
  
  const targetX = bot.entity.position.x + Math.cos(angle) * distance;
  const targetZ = bot.entity.position.z + Math.sin(angle) * distance;
  const targetY = bot.entity.position.y;
  
  console.log(`🚶 Exploring towards (${Math.floor(targetX)}, ${Math.floor(targetZ)})`);
  
  // Quick scan for nearby trees before moving
  const nearbyTrees = bot.findBlocks({
    matching: (block) => block && (block.name.includes('_wood') || block.name.includes('_log')),
    maxDistance: 32,
    count: 5
  });
  
  if (nearbyTrees.length > 0) {
    console.log(`🌳 Found ${nearbyTrees.length} trees nearby during exploration!`);
  }
  
  const mcData = minecraftData(bot.version);
  const defaultMove = new Movements(bot, mcData);
  
  bot.pathfinder.setMovements(defaultMove);
  bot.pathfinder.setGoal(new goals.GoalNear(targetX, targetY, targetZ, 2));
  
  const pathTimeout = setTimeout(() => {
    console.log('⏱️  Path timeout, trying new direction');
    botState.isExploring = false;
    bot.pathfinder.setGoal(null);
    
    if (brain?.learning && actionId) {
      brain.learning.endAction(actionId, false, { reason: 'timeout' });
    }
    
    setTimeout(() => exploreWorld(bot, botState, brain), 2000);
  }, 30000);
  
  bot.once('goal_reached', () => {
    clearTimeout(pathTimeout);
    console.log('✅ Reached exploration point');
    botState.isExploring = false;
    
    if (brain?.learning && actionId) {
      brain.learning.endAction(actionId, true, { distance });
    }
    
    setTimeout(() => {
      if (!botState.isFighting && !botState.isEating) {
        exploreWorld(bot, botState, brain);
      }
    }, 5000);
  });
}
