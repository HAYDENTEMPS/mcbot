import pathfinderPlugin from 'mineflayer-pathfinder';
import { attackEntity } from './attackEntity.js';
import { exploreWorld } from './exploreWorld.js';

const { goals } = pathfinderPlugin;

export async function huntForFood(bot, brain, botState) {
  console.log('🐄 Hunting for food...');
  
  // Start learning action
  const actionId = brain.learning.startAction('hunting_animals', {
    health: bot.health,
    hunger: bot.food
  });
  
  try {
    const animals = ['cow', 'pig', 'chicken', 'sheep'];
    let nearest = null;
    let nearestDist = Infinity;
    
    for (const entity of Object.values(bot.entities)) {
      if (!entity.name) continue;
      
      const isAnimal = animals.some(a => entity.name.toLowerCase().includes(a));
      if (isAnimal) {
        const dist = entity.position.distanceTo(bot.entity.position);
        if (dist < nearestDist && dist < 32) {
          nearest = entity;
          nearestDist = dist;
        }
      }
    }
    
    if (nearest) {
      console.log(`   🎯 Found ${nearest.name}`);
      const killPos = nearest.position.clone();
      await attackEntity(bot, nearest, botState, brain);
      
      // Wait for items to drop and collect them
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const droppedItems = Object.values(bot.entities).filter(e => 
        e.displayName === 'Item' && 
        e.position.distanceTo(killPos) < 4
      );
      
      if (droppedItems.length > 0) {
        console.log(`   📦 Collecting ${droppedItems.length} dropped items...`);
        for (const item of droppedItems) {
          try {
            await bot.pathfinder.goto(new goals.GoalNear(
              item.position.x, 
              item.position.y, 
              item.position.z, 
              1
            ));
          } catch (e) {
            // Item might have been auto-collected or despawned
          }
        }
        console.log(`   ✅ Food collected!`);
      }
      
      brain.learning.endAction(actionId, true, { resourcesGained: 1 });
    } else {
      console.log('   🔍 No animals nearby, exploring...');
      brain.learning.endAction(actionId, false, { reason: 'no_animals_found' });
      exploreWorld(bot, botState, brain);
    }
  } catch (error) {
    brain.learning.endAction(actionId, false, { reason: error.message });
  }
}
