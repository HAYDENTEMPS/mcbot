import { equipBestTool } from './equipBestTool.js';
import { tryToEat } from './tryToEat.js';
import { exploreWorld } from './exploreWorld.js';

export function getNearestHostileMob(bot) {
  // IMPORTANT: Endermen removed - they're neutral unless provoked and deal 7 damage per hit!
  const hostileTypes = ['zombie', 'skeleton', 'creeper', 'spider', 'witch'];
  
  let nearest = null;
  let nearestDistance = Infinity;
  
  for (const entity of Object.values(bot.entities)) {
    if (!entity.name) continue;
    
    // Skip endermen unless they're VERY close and already aggressive
    if (entity.name.includes('enderman')) {
      // Only fight endermen if they're already attacking (very close and looking at us)
      const distance = entity.position.distanceTo(bot.entity.position);
      if (distance < 3) {
        console.log('⚠️  Enderman nearby - will defend if attacked');
        if (distance < nearestDistance && distance < 2) {
          nearest = entity;
          nearestDistance = distance;
        }
      }
      continue;
    }
    
    const isHostile = hostileTypes.some(type => entity.name.toLowerCase().includes(type));
    if (isHostile) {
      const distance = entity.position.distanceTo(bot.entity.position);
      if (distance < nearestDistance) {
        nearest = entity;
        nearestDistance = distance;
      }
    }
  }
  
  return nearest;
}

export async function attackEntity(bot, entity, botState, brain) {
  if (botState.isFighting || !entity) return;
  
  botState.isFighting = true;
  botState.isExploring = false;
  bot.pathfinder.setGoal(null);
  
  // Auto-equip best weapon before combat
  await equipBestTool(bot, 'combat');
  
  console.log(`⚔️  Engaging ${entity.name || entity.type} in combat!`);
  
  // Start learning action
  const skillName = entity.name.includes('zombie') ? 'fighting_zombies' :
                    entity.name.includes('skeleton') ? 'fighting_skeletons' :
                    entity.name.includes('creeper') ? 'fighting_creepers' :
                    'fighting_zombies';
  
  const actionId = brain?.learning?.startAction(skillName, {
    health: bot.health,
    hunger: bot.food
  });
  
  const initialHealth = bot.health;
  
  const attackLoop = setInterval(async () => {
    // CRITICAL: Check our health first!
    if (bot.health < 6) {
      console.log('⚠️  CRITICAL HEALTH! Retreating from combat!');
      clearInterval(attackLoop);
      botState.isFighting = false;
      bot.clearControlStates();
      
      if (brain?.learning && actionId) {
        brain.learning.endAction(actionId, false, { reason: 'low_health_retreat', damageTaken: initialHealth - bot.health });
      }
      
      // Try to eat immediately
      await tryToEat(bot, botState, brain);
      return;
    }
    
    // Check if entity is still valid and nearby
    if (!entity || !entity.isValid || entity.position.distanceTo(bot.entity.position) > 10) {
      clearInterval(attackLoop);
      botState.isFighting = false;
      bot.clearControlStates();
      
      const damageTaken = initialHealth - bot.health;
      
      if (brain?.learning && actionId) {
        brain.learning.endAction(actionId, true, { damageTaken });
      }
      
      console.log(`✅ Combat ended (took ${damageTaken} damage)`);
      
      setTimeout(() => {
        if (!botState.isEating) {
          exploreWorld(bot, botState, brain);
        }
      }, 2000);
      return;
    }
    
    try {
      if (entity.position.distanceTo(bot.entity.position) > 3) {
        bot.lookAt(entity.position.offset(0, entity.height, 0));
        bot.setControlState('forward', true);
      } else {
        bot.clearControlStates();
        await bot.attack(entity);
      }
    } catch (error) {
      // Entity might be dead
    }
  }, 500);
}
