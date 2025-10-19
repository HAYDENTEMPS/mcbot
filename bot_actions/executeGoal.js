import { tryToEat } from './tryToEat.js';
import { huntForFood } from './huntForFood.js';
import { gatherResource } from './gatherResource.js';
import { craftWithBrain } from './craftWithBrain.js';
import { exploreWorld } from './exploreWorld.js';
import { equipBestTool } from './equipBestTool.js';

export async function mineDiamondsWithBrain(bot, brain, botState) {
  console.log('💎 Brain-guided diamond mining...');
  
  if (bot.entity.position.y > 16) {
    console.log('   📍 Need to go deeper (Y < 16)');
    return;
  }
  
  // Start learning action
  const actionId = brain.learning.startAction('mining_diamonds', {
    health: bot.health,
    hunger: bot.food,
    inventory: bot.inventory.items().length
  });
  
  try {
    const diamondOre = bot.findBlock({
      matching: (block) => block.name === 'diamond_ore',
      maxDistance: 32,
      count: 1
    });
    
    if (diamondOre) {
      console.log('   ✨ Diamond ore found!');
      const targetBlock = bot.blockAt(diamondOre);
      
      if (targetBlock) {
        botState.isMining = true;
        await bot.dig(targetBlock);
        botState.isMining = false;
        brain.learning.endAction(actionId, true, { resourcesGained: 1 });
      } else {
        brain.learning.endAction(actionId, false, { reason: 'mining_failed' });
      }
    } else {
      console.log('   🔍 Searching for diamonds...');
      brain.learning.endAction(actionId, false, { reason: 'not_found' });
      exploreWorld(bot, botState, brain);
    }
  } catch (error) {
    brain.learning.endAction(actionId, false, { reason: error.message });
  }
}

async function executeTask(bot, brain, task) {
  console.log(`📋 Executing task: ${task.description}`);
  
  // Start the task
  brain.tasks.startTask(task.id);
  
  // Parse task and execute
  // This is a simplified version - expand based on task types
  if (task.description.includes('gather')) {
    const match = task.description.match(/gather (\w+)/);
    if (match) {
      await gatherResource(bot, brain, match[1], { isMining: false, isExploring: false });
      brain.tasks.completeTask(task.id, 'gathered successfully');
    }
  } else if (task.description.includes('craft')) {
    const match = task.description.match(/craft (\w+)/);
    if (match) {
      const success = await craftWithBrain(bot, brain, null, match[1]);
      if (success) {
        brain.tasks.completeTask(task.id, 'crafted successfully');
      } else {
        brain.tasks.failTask(task.id, 'crafting failed');
      }
    }
  }
}

export async function executeGoal(bot, decision, CONFIG, botState, brain, crafting) {
  if (!decision || !decision.goal || !brain) return;
  
  // CRITICAL: Check health/food BEFORE doing anything else!
  // BUT: Allow gathering wood and crafting even at low health (we need tools to survive!)
  const allowedAtLowHealth = [
    'gather_resource',  // Need to gather wood for tools
    'craft_item'        // Need to craft tools/weapons
  ];
  
  if ((bot.health < 10 || bot.food < 10) && !allowedAtLowHealth.includes(decision.goal)) {
    console.log(`⚠️  CRITICAL: Health ${bot.health}/20, Food ${bot.food}/20`);
    
    // Try to eat immediately
    const hasFood = bot.inventory.items().some(item => 
      item.name.includes('beef') ||
      item.name.includes('porkchop') ||
      item.name.includes('mutton') ||
      item.name.includes('chicken') ||
      item.name.includes('bread') ||
      item.name.includes('apple')
    );
    
    if (hasFood) {
      console.log('🍖 Eating emergency food...');
      await tryToEat(bot, botState, brain);
    } else if (bot.food < 10) {
      console.log('🍖 No food! Must hunt immediately!');
      await huntForFood(bot, brain, botState);
    } else {
      // Low health but no food available and can't hunt without tools
      // Allow the bot to continue with its goal (probably gathering/crafting)
      console.log('⚠️  Low health but allowing tool preparation...');
    }
    
    // If we just ate or tried to hunt, stop here
    if (hasFood || bot.food < 10) {
      return;
    }
    // Otherwise, continue with the goal below
  }
  
  // AUTO-EQUIP BEST TOOL FOR TASK TYPE
  if (decision.goal === 'hunt_food') {
    await equipBestTool(bot, 'combat');
  } else if (decision.goal === 'gather_resource') {
    if (decision.resource && (decision.resource.includes('log') || decision.resource.includes('wood'))) {
      await equipBestTool(bot, 'chopping');
    } else if (decision.resource && (decision.resource.includes('ore') || decision.resource.includes('stone') || decision.resource.includes('cobblestone'))) {
      await equipBestTool(bot, 'mining');
    }
  } else if (decision.goal === 'mine_diamonds' || decision.goal === 'mine_iron') {
    await equipBestTool(bot, 'mining');
  }
  
  console.log(`🎯 Goal: ${decision.goal} (${decision.reason})`);
  
  switch (decision.goal) {
    case 'emergency_eat':
      await tryToEat(bot, botState, brain);
      break;
      
    case 'manage_inventory':
      await brain.manageInventory();
      break;
      
    case 'hunt_food':
      await huntForFood(bot, brain, botState);
      break;
      
    case 'build_shelter':
      const shelterResult = await brain.buildShelter();
      // Check if shelter building needs prerequisites
      if (shelterResult && shelterResult.needsPrerequisite) {
        console.log(`🔄 Shelter needs materials first, switching goal...`);
        await executeGoal(bot, shelterResult.prerequisiteGoal, CONFIG, botState, brain, crafting);
      }
      break;
      
    case 'setup_spawn':
      await brain.setupSpawnPoint();
      break;
      
    case 'light_base':
      await brain.lightUpBase();
      break;
      
    case 'gather_resource':
      if (decision.resource) {
        await gatherResource(bot, brain, decision.resource, botState);
      }
      break;
      
    case 'craft_item':
      if (decision.item) {
        await craftWithBrain(bot, brain, crafting, decision.item);
      }
      break;
      
    case 'mine_diamonds':
      await mineDiamondsWithBrain(bot, brain, botState);
      break;
      
    case 'execute_task':
      if (decision.task) {
        await executeTask(bot, brain, decision.task);
      }
      break;
      
    case 'explore':
    case 'wait':
    default:
      if (!botState.isExploring) {
        exploreWorld(bot, botState, brain);
      }
      break;
  }
}
