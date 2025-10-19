import { gatherResource } from './gatherResource.js';

export async function craftWithBrain(bot, brain, crafting, itemName) {
  console.log(`🔨 Crafting ${itemName}...`);
  
  // Start learning action
  const actionId = brain.learning.startAction('crafting_tools', {
    health: bot.health,
    hunger: bot.food
  });
  
  try {
    if (!crafting) {
      console.log('❌ Crafting system not initialized');
      brain.learning.endAction(actionId, false, { reason: 'no_crafting_system' });
      return false;
    }
    
    const plan = crafting.getCraftingPlan(itemName);
    
    if (plan.length === 0) {
      console.log(`   ❌ No plan for ${itemName}`);
      brain.learning.endAction(actionId, false, { reason: 'no_recipe' });
      return false;
    }
    
    console.log(`   📋 ${plan.length} step plan`);
    
    for (const step of plan) {
      if (step.step === 'gather') {
        await gatherResource(bot, brain, step.item, { isMining: false, isExploring: false });
      } else if (step.step === 'craft') {
        const success = await crafting.craftItem(step.item, step.count || 1);
        if (!success) {
          console.log(`   ❌ Failed: ${step.item}`);
          brain.learning.endAction(actionId, false, { reason: `failed_at_${step.item}` });
          return false;
        }
      }
    }
    
    console.log(`   ✅ Crafted ${itemName}`);
    brain.learning.endAction(actionId, true, { resourcesGained: 1 });
    return true;
    
  } catch (error) {
    console.error(`❌ Craft error: ${error.message}`);
    brain.learning.endAction(actionId, false, { reason: error.message });
    return false;
  }
}
