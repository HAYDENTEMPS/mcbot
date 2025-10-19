import { executeGoal } from './executeGoal.js';
import { getNearestHostileMob } from './attackEntity.js';
import { attackEntity } from './attackEntity.js';

export function startIntelligentSurvival(bot, CONFIG, botState, brain, crafting) {
  console.log('🧠 Starting intelligent survival with learning system...');
  
  // Main thinking loop - bot decides what to do
  setInterval(async () => {
    if (botState.isEating || botState.isFighting || botState.isMining) return;
    
    try {
      // Let the brain decide what to do
      const decision = await brain.think();
      
      if (decision && decision.goal) {
        await executeGoal(bot, decision, CONFIG, botState, brain, crafting);
      }
    } catch (error) {
      console.error('🧠 Brain error:', error.message);
    }
  }, 5000); // Think every 5 seconds
  
  // Keep combat monitoring
  setInterval(() => {
    if (!CONFIG.survival.fightBack || botState.isFighting || botState.isEating) return;
    
    const hostileMob = getNearestHostileMob(bot);
    if (hostileMob && hostileMob.position.distanceTo(bot.entity.position) < 5) {
      console.log(`⚔️  Hostile mob detected: ${hostileMob.name || hostileMob.type}`);
      attackEntity(bot, hostileMob, botState, brain);
    }
  }, 500);
  
  // Status reporting every 30 seconds
  setInterval(() => {
    if (!brain) return;
    
    const status = brain.getStatus();
    console.log(`📊 ${status.progress.diamonds}💎 | ${status.progress.currentTool} | ` +
                `${status.progress.foodStock}🍖 | ${status.tasks.inProgress} tasks active | ` +
                `${status.learning.successRate}% success`);
  }, 30000);
  
  // Detailed analytics report every 10 minutes
  setInterval(() => {
    if (!brain || !brain.analytics) return;
    
    console.log('\n📊 === 10-MINUTE PERFORMANCE REPORT ===');
    brain.analytics.printReport();
  }, 600000); // 10 minutes
  
  // Milestone check every 5 minutes
  setInterval(() => {
    if (!brain || !brain.milestones) return;
    
    const progress = brain.milestones.getProgress();
    const next = brain.milestones.getNextMilestone();
    
    console.log(`\n🎯 Milestones: ${progress.completed}/${progress.total} (${progress.percentage})`);
    if (next) {
      console.log(`   Next: ${next.name} - ${next.description}`);
    }
  }, 300000); // 5 minutes
}
