// onChat.js - Chat command handler
import { askAI, parseAIResponse } from '../utils/aiClient.js';
import { craftWithBrain } from '../bot_actions/craftWithBrain.js';
import { exploreWorld } from '../bot_actions/exploreWorld.js';
import { executeAction } from '../bot_actions/executeAction.js';

export async function onChat(bot, username, message, CONFIG, brain, crafting, botState) {
  if (username === bot.username) return;
  if (!message.toLowerCase().startsWith('@bot')) return;

  const userMessage = message.substring(4).trim();
  if (!userMessage) return;

  console.log(`\n💬 ${username}: ${userMessage}`);

  // Brain status command
  if (userMessage.toLowerCase().includes('status') || 
      userMessage.toLowerCase().includes('progress')) {
    if (brain) {
      const status = brain.getStatus();
      bot.chat(`💎 ${status.progress.diamonds} diamonds | ` +
               `🔧 ${status.progress.currentTool} | ` +
               `🍖 ${status.progress.foodStock} food | ` +
               `💀 ${status.progress.deathCount} deaths`);
      bot.chat(`📋 Tasks: ${status.tasks.completed} done, ${status.tasks.queued} queued`);
      bot.chat(`🎓 Learning: ${status.learning.successRate} avg success, ${status.learning.trainedSkills} skills trained`);
    }
    return;
  }

  // Learning stats command
  if (userMessage.toLowerCase().includes('learning') || 
      userMessage.toLowerCase().includes('stats')) {
    if (brain && brain.learning) {
      const stats = brain.learning.getStats();
      bot.chat(`🎓 ${stats.totalActions} total actions`);
      bot.chat(`   ${stats.averageSuccessRate} average success rate`);
      
      const best = brain.learning.getBestSkills(3);
      if (best.length > 0) {
        bot.chat(`🏆 Best: ${best.map(s => `${s.name}(${s.successRate.toFixed(0)}%)`).join(', ')}`);
      }
    }
    return;
  }

  // Analytics report command
  if (userMessage.toLowerCase().includes('report') || 
      userMessage.toLowerCase().includes('analytics')) {
    if (brain && brain.analytics) {
      console.log('\n📊 Generating performance report...');
      brain.analytics.printReport();
      bot.chat('Report generated in console! Check terminal.');
    }
    return;
  }

  // Milestone progress command
  if (userMessage.toLowerCase().includes('milestone') || 
      userMessage.toLowerCase().includes('progress')) {
    if (brain && brain.milestones) {
      const progress = brain.milestones.getProgress();
      bot.chat(`🎯 Milestones: ${progress.completed}/${progress.total} (${progress.percentage})`);
      
      const next = brain.milestones.getNextMilestone();
      if (next) {
        bot.chat(`Next: ${next.name}`);
      } else {
        bot.chat('🏆 ALL COMPLETE!');
      }
    }
    return;
  }

  // Full milestone list command
  if (userMessage.toLowerCase().includes('list milestones')) {
    if (brain && brain.milestones) {
      console.log('\n🎯 Printing milestone progress...');
      brain.milestones.printProgress();
      bot.chat('Milestone list in console!');
    }
    return;
  }

  // What are you working on?
  if (userMessage.toLowerCase().includes('what') && 
      (userMessage.toLowerCase().includes('doing') || userMessage.toLowerCase().includes('working'))) {
    if (brain && brain.tasks) {
      const task = brain.tasks.getNextTask();
      if (task) {
        bot.chat(`Working on: ${task.description}`);
      } else {
        bot.chat('Thinking about what to do next...');
      }
    }
    return;
  }

  // Manual crafting command
  if (userMessage.toLowerCase().includes('craft ')) {
    const match = userMessage.match(/craft (\w+)/);
    if (match && crafting) {
      const item = match[1];
      bot.chat(`Crafting ${item}...`);
      await craftWithBrain(bot, brain, crafting, item);
    }
    return;
  }

  // Stop/start exploration
  if (userMessage.toLowerCase().includes('stop exploring')) {
    botState.isExploring = false;
    bot.pathfinder.setGoal(null);
    bot.clearControlStates();
    bot.chat('Stopping exploration');
    console.log('🛑 Exploration stopped by user');
    return;
  }

  if (userMessage.toLowerCase().includes('start exploring')) {
    botState.isExploring = true;
    bot.chat('Resuming exploration!');
    console.log('🌍 Exploration resumed by user');
    exploreWorld(bot, brain, botState);
    return;
  }

  // AI conversation mode
  try {
    const worldContext = summarizeWorld(bot);
    
    const messages = [
      {
        role: 'system',
        content: `You are an autonomous Minecraft survival bot with persistent memory and learning. You have a brain.json that remembers everything. Respond ONLY with valid JSON:
{"action": "say"|"move"|"dig"|"attack"|"eat"|"gather"|"explore"|"stop", "params": {...}}

Current state: ${worldContext}

Be helpful and choose appropriate survival actions. Always respond with valid JSON only.`
      },
      {
        role: 'user',
        content: userMessage
      }
    ];

    const aiResponse = await askAI(
      CONFIG.ai.provider,
      CONFIG.ai.model,
      messages,
      CONFIG.ai.apiKey,
      200
    );

    const action = parseAIResponse(aiResponse);
    
    if (!action) {
      bot.chat(`Sorry ${username}, I couldn't understand that.`);
      return;
    }

    await executeAction(bot, brain, crafting, botState, action, username);

  } catch (error) {
    console.error('❌ Error processing message:', error.message);
    bot.chat(`Error: ${error.message.substring(0, 50)}`);
  }
}

function summarizeWorld(bot) {
  const pos = bot.entity.position;
  const health = bot.health;
  const food = bot.food;
  
  const nearbyEntities = Object.values(bot.entities)
    .filter(e => e.position.distanceTo(pos) < 10 && e.type !== 'object')
    .map(e => e.name || e.type)
    .slice(0, 5);

  const inventoryCount = bot.inventory.items().length;
  const time = bot.time.timeOfDay;
  const isDaytime = time < 13000;
  
  return `Position: ${Math.floor(pos.x)}, ${Math.floor(pos.y)}, ${Math.floor(pos.z)} | ` +
         `Health: ${health}/20 | Food: ${food}/20 | ` +
         `Time: ${isDaytime ? 'Day' : 'Night'} | ` +
         `Nearby: ${nearbyEntities.join(', ') || 'none'} | ` +
         `Inventory: ${inventoryCount} items`;
}
