// learningSystem.js - Reinforcement Learning for Skill Improvement

export class LearningSystem {
  constructor(brainMemory) {
    this.memory = brainMemory;
    this.activeActions = new Map(); // Track actions in progress
    
    // Skill categories
    this.skills = [
      'gathering_logs',
      'mining_stone',
      'mining_iron',
      'mining_diamonds',
      'crafting_tools',
      'building_shelter',
      'placing_torches',
      'fighting_zombies',
      'fighting_skeletons',
      'fighting_creepers',
      'fighting_spiders',
      'managing_inventory',
      'cooking_food',
      'exploring_caves',
      'navigating_safely',
      'returning_to_base',
      'smelting_ore',
      'hunting_animals'
    ];
    
    this.initializeSkills();
  }

  /**
   * Initialize all skills in brain if not present
   */
  initializeSkills() {
    const brain = this.memory.getBrain();
    
    if (!brain.reinforcementLearning.skills) {
      brain.reinforcementLearning.skills = {};
    }

    for (const skillName of this.skills) {
      if (!brain.reinforcementLearning.skills[skillName]) {
        brain.reinforcementLearning.skills[skillName] = {
          attempts: 0,
          successes: 0,
          failures: 0,
          successRate: 0,
          averageTime: 0,
          totalTime: 0,
          resourcesGained: 0,
          resourcesUsed: 0,
          efficiency: 0,
          damageTaken: 0,
          damageAvoided: 0,
          bestTime: null,
          worstTime: null,
          lastAttempt: null,
          improvements: []
        };
      }
    }
  }

  /**
   * Start tracking an action
   */
  startAction(skillName, context = {}) {
    if (!this.skills.includes(skillName)) {
      console.warn(`⚠️ Unknown skill: ${skillName}`);
      return null;
    }

    const actionId = `${skillName}_${Date.now()}`;
    const action = {
      id: actionId,
      skill: skillName,
      startTime: Date.now(),
      startHealth: context.health || 20,
      startHunger: context.hunger || 20,
      startInventory: context.inventory || {},
      context
    };

    this.activeActions.set(actionId, action);
    
    // Increment attempts
    const brain = this.memory.getBrain();
    brain.reinforcementLearning.skills[skillName].attempts++;
    brain.reinforcementLearning.globalStats.totalActions++;
    
    return actionId;
  }

  /**
   * End an action and record the outcome
   */
  endAction(actionId, success, data = {}) {
    const action = this.activeActions.get(actionId);
    
    if (!action) {
      console.warn(`⚠️ Action ${actionId} not found`);
      return false;
    }

    const brain = this.memory.getBrain();
    const skill = brain.reinforcementLearning.skills[action.skill];
    
    // Calculate duration
    const endTime = Date.now();
    const duration = (endTime - action.startTime) / 1000; // seconds
    
    // Record outcome
    if (success) {
      skill.successes++;
      brain.reinforcementLearning.globalStats.totalSuccesses++;
    } else {
      skill.failures++;
      brain.reinforcementLearning.globalStats.totalFailures++;
    }
    
    // Update time statistics
    skill.totalTime += duration;
    skill.averageTime = skill.totalTime / skill.attempts;
    
    if (!skill.bestTime || duration < skill.bestTime) {
      skill.bestTime = duration;
    }
    if (!skill.worstTime || duration > skill.worstTime) {
      skill.worstTime = duration;
    }
    
    // Update success rate
    skill.successRate = skill.attempts > 0 ? (skill.successes / skill.attempts) * 100 : 0;
    
    // Update resources
    if (data.resourcesGained) {
      skill.resourcesGained += data.resourcesGained;
    }
    if (data.resourcesUsed) {
      skill.resourcesUsed += data.resourcesUsed;
    }
    
    // Calculate efficiency (resources gained per attempt)
    skill.efficiency = skill.attempts > 0 ? skill.resourcesGained / skill.attempts : 0;
    
    // Update damage
    if (data.damageTaken) {
      skill.damageTaken += data.damageTaken;
    }
    if (data.damageAvoided) {
      skill.damageAvoided += data.damageAvoided;
    }
    
    // Record last attempt
    skill.lastAttempt = {
      timestamp: new Date().toISOString(),
      success,
      duration,
      data
    };
    
    // Check for improvement
    this.checkImprovement(action.skill, skill);
    
    // Update global stats
    const totalAttempts = brain.reinforcementLearning.globalStats.totalActions;
    const totalSuccesses = brain.reinforcementLearning.globalStats.totalSuccesses;
    brain.reinforcementLearning.globalStats.averageSuccessRate = 
      totalAttempts > 0 ? (totalSuccesses / totalAttempts) * 100 : 0;
    
    // Remove from active actions
    this.activeActions.delete(actionId);
    
    // Log result
    const emoji = success ? '✅' : '❌';
    console.log(`${emoji} ${action.skill}: ${duration.toFixed(1)}s (${skill.successRate.toFixed(1)}% success rate)`);
    
    return true;
  }

  /**
   * Check if skill has improved and record it
   */
  checkImprovement(skillName, skill) {
    const improvements = skill.improvements || [];
    
    // Check if this is a new best time
    if (skill.bestTime && skill.lastAttempt.duration === skill.bestTime) {
      improvements.push({
        type: 'best_time',
        timestamp: new Date().toISOString(),
        value: skill.bestTime,
        message: `New best time: ${skill.bestTime.toFixed(1)}s`
      });
    }
    
    // Check if success rate improved significantly (every 10% milestone)
    const previousMilestone = Math.floor((skill.successRate - 10) / 10) * 10;
    const currentMilestone = Math.floor(skill.successRate / 10) * 10;
    
    if (currentMilestone > previousMilestone && currentMilestone > 0) {
      improvements.push({
        type: 'success_milestone',
        timestamp: new Date().toISOString(),
        value: currentMilestone,
        message: `Reached ${currentMilestone}% success rate`
      });
    }
    
    // Check if efficiency doubled
    if (skill.efficiency > 0 && skill.resourcesGained > skill.resourcesUsed * 2) {
      const ratio = skill.resourcesGained / (skill.resourcesUsed || 1);
      if (ratio >= 2 && improvements.length === 0) {
        improvements.push({
          type: 'efficiency',
          timestamp: new Date().toISOString(),
          value: ratio,
          message: `Efficiency ratio: ${ratio.toFixed(1)}x`
        });
      }
    }
    
    skill.improvements = improvements;
  }

  /**
   * Get skill performance data
   */
  getSkillPerformance(skillName) {
    const brain = this.memory.getBrain();
    return brain.reinforcementLearning.skills[skillName] || null;
  }

  /**
   * Get best performing skills
   */
  getBestSkills(limit = 5) {
    const brain = this.memory.getBrain();
    const skills = brain.reinforcementLearning.skills;
    
    const ranked = Object.entries(skills)
      .filter(([name, data]) => data.attempts > 0)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.successRate - a.successRate)
      .slice(0, limit);
    
    return ranked;
  }

  /**
   * Get skills needing improvement
   */
  getSkillsNeedingImprovement(limit = 5) {
    const brain = this.memory.getBrain();
    const skills = brain.reinforcementLearning.skills;
    
    const needsWork = Object.entries(skills)
      .filter(([name, data]) => data.attempts > 0 && data.successRate < 70)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => a.successRate - b.successRate)
      .slice(0, limit);
    
    return needsWork;
  }

  /**
   * Get learning statistics summary
   */
  getStats() {
    const brain = this.memory.getBrain();
    const global = brain.reinforcementLearning.globalStats;
    
    return {
      totalActions: global.totalActions,
      totalSuccesses: global.totalSuccesses,
      totalFailures: global.totalFailures,
      averageSuccessRate: global.averageSuccessRate.toFixed(1) + '%',
      skillCount: this.skills.length,
      trainedSkills: Object.values(brain.reinforcementLearning.skills)
        .filter(s => s.attempts > 0).length
    };
  }

  /**
   * Get improvement report
   */
  getImprovementReport() {
    const brain = this.memory.getBrain();
    const skills = brain.reinforcementLearning.skills;
    
    const report = {
      improvements: [],
      milestones: [],
      recommendations: []
    };
    
    for (const [name, data] of Object.entries(skills)) {
      if (data.improvements && data.improvements.length > 0) {
        report.improvements.push({
          skill: name,
          improvements: data.improvements
        });
      }
    }
    
    // Add recommendations
    const needsWork = this.getSkillsNeedingImprovement(3);
    for (const skill of needsWork) {
      report.recommendations.push({
        skill: skill.name,
        successRate: skill.successRate.toFixed(1) + '%',
        suggestion: `Practice ${skill.name} (currently ${skill.successRate.toFixed(1)}% success rate)`
      });
    }
    
    return report;
  }

  /**
   * Record a death for learning
   */
  recordDeath(cause, location, inventoryLost = {}, context = {}) {
    const brain = this.memory.getBrain();
    
    const deathRecord = {
      timestamp: new Date().toISOString(),
      cause,
      location,
      inventoryLost,
      context,
      deathNumber: brain.survival.deathCount + 1
    };
    
    brain.survival.lastDeath = deathRecord;
    brain.survival.deathCount++;
    
    // Learn from the death
    if (cause.includes('zombie')) {
      this.endAction(this.startAction('fighting_zombies'), false, { damageTaken: 20 });
    } else if (cause.includes('skeleton')) {
      this.endAction(this.startAction('fighting_skeletons'), false, { damageTaken: 20 });
    } else if (cause.includes('creeper')) {
      this.endAction(this.startAction('fighting_creepers'), false, { damageTaken: 20 });
    } else if (cause.includes('fall') || cause.includes('lava')) {
      this.endAction(this.startAction('navigating_safely'), false, { damageTaken: 20 });
    }
    
    console.log(`💀 Death #${deathRecord.deathNumber}: ${cause}`);
    console.log(`   📍 Location: ${JSON.stringify(location)}`);
  }

  /**
   * Calculate improvement over time
   */
  calculateImprovementCurve(skillName) {
    const brain = this.memory.getBrain();
    const skill = brain.reinforcementLearning.skills[skillName];
    
    if (!skill || skill.attempts === 0) {
      return null;
    }
    
    // Calculate trend (simplified - in real implementation would use time series)
    const recentSuccessRate = skill.successRate;
    const improvement = skill.improvements.length;
    
    return {
      skill: skillName,
      attempts: skill.attempts,
      currentSuccessRate: skill.successRate,
      averageTime: skill.averageTime,
      bestTime: skill.bestTime,
      efficiency: skill.efficiency,
      improvementCount: improvement,
      trend: improvement > 0 ? 'improving' : 'stable'
    };
  }
}
