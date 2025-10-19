import { exploreWorld } from './exploreWorld.js';

export async function tryToEat(bot, botState, brain) {
  if (botState.isEating) return;
  
  const food = bot.inventory.items().find(item => 
    item.name.includes('beef') ||
    item.name.includes('porkchop') ||
    item.name.includes('mutton') ||
    item.name.includes('chicken') ||
    item.name.includes('bread') ||
    item.name.includes('apple') ||
    item.name.includes('carrot') ||
    item.name.includes('potato') ||
    item.name.includes('melon')
  );
  
  if (!food) {
    console.log('🍖 No food in inventory!');
    return;
  }
  
  botState.isEating = true;
  botState.isExploring = false;
  bot.pathfinder.setGoal(null);
  bot.clearControlStates();
  
  console.log(`🍖 Eating ${food.name}...`);
  
  try {
    await bot.equip(food, 'hand');
    bot.activateItem();
    
    await new Promise(resolve => {
      const eatTimeout = setTimeout(() => {
        bot.deactivateItem();
        resolve();
      }, 2000);
      
      const foodListener = () => {
        clearTimeout(eatTimeout);
        bot.removeListener('food', foodListener);
        bot.deactivateItem();
        resolve();
      };
      
      bot.once('food', foodListener);
    });
    
    console.log(`✅ Finished eating! Food: ${bot.food}/20, Health: ${bot.health}/20`);
    botState.isEating = false;
    
    setTimeout(() => {
      if (!botState.isFighting) {
        exploreWorld(bot, botState, brain);
      }
    }, 1000);
    
  } catch (error) {
    console.error('❌ Failed to eat:', error.message);
    botState.isEating = false;
  }
}
