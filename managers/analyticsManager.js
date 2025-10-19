// analyticsManager.js - Performance Analytics and Reporting

export class AnalyticsManager {
  constructor(brainMemory) {
    this.memory = brainMemory;
  }

  /**
   * Generate comprehensive performance report
   */
  generatePerformanceReport() {
    const brain = this.memory.getBrain();
    
    const report = {
      summary: this.getSummary(),
      skills: this.getSkillsReport(),
      efficiency: this.getEfficiencyReport(),
      progression: this.getProgressionReport(),
      survival: this.getSurvivalReport(),
      recommendations: this.getRecommendations()
    };
    
    return report;
  }

  /**
   * Get summary statistics
   */
  getSummary() {
    const brain = this.memory.getBrain();
    const learning = brain.reinforcementLearning;
    
    const playTime = this.calculatePlaytime();
    const diamondsPerHour = playTime > 0 ? (brain.progress.diamonds / playTime) * 60 : 0;
    
    return {
      playTime: `${Math.floor(playTime)} minutes`,
      diamonds: brain.progress.diamonds,
      diamondsPerHour: diamondsPerHour.toFixed(2),
      currentTool: brain.progress.currentTool,
      deaths: brain.survival.deathCount,
      deathsPerHour: playTime > 0 ? (brain.survival.deathCount / playTime) * 60 : 0,
      totalActions: learning.globalStats.totalActions,
      successRate: learning.globalStats.averageSuccessRate.toFixed(1) + '%',
      milestonesCompleted: this.countMilestones()
    };
  }

  /**
   * Calculate total playtime
   */
  calculatePlaytime() {
    const brain = this.memory.getBrain();
    const currentSession = brain.sessions.current;
    
    if (!currentSession.startTime) return 0;
    
    const start = new Date(currentSession.startTime);
    const now = new Date();
    const minutes = (now - start) / 1000 / 60;
    
    return minutes;
  }

  /**
   * Count completed milestones
   */
  countMilestones() {
    const brain = this.memory.getBrain();
    const milestones = brain.progress.milestones;
    
    return Object.values(milestones).filter(v => v === true).length;
  }

  /**
   * Get skills report
   */
  getSkillsReport() {
    const brain = this.memory.getBrain();
    const skills = brain.reinforcementLearning.skills;
    
    // Get all skills with attempts
    const trainedSkills = Object.entries(skills)
      .filter(([name, data]) => data.attempts > 0)
      .map(([name, data]) => ({
        name,
        attempts: data.attempts,
        successRate: data.successRate.toFixed(1) + '%',
        averageTime: data.averageTime.toFixed(1) + 's',
        bestTime: data.bestTime ? data.bestTime.toFixed(1) + 's' : 'N/A',
        efficiency: data.efficiency.toFixed(2),
        improvements: data.improvements.length
      }))
      .sort((a, b) => b.attempts - a.attempts);
    
    return {
      totalSkills: Object.keys(skills).length,
      trainedSkills: trainedSkills.length,
      topSkills: trainedSkills.slice(0, 5),
      allSkills: trainedSkills
    };
  }

  /**
   * Get efficiency metrics
   */
  getEfficiencyReport() {
    const brain = this.memory.getBrain();
    const skills = brain.reinforcementLearning.skills;
    
    // Calculate overall efficiency metrics
    let totalTime = 0;
    let totalResources = 0;
    let totalDamage = 0;
    
    for (const [name, data] of Object.entries(skills)) {
      totalTime += data.totalTime || 0;
      totalResources += data.resourcesGained || 0;
      totalDamage += data.damageTaken || 0;
    }
    
    const resourcesPerMinute = totalTime > 0 ? (totalResources / totalTime) * 60 : 0;
    const damagePerHour = totalTime > 0 ? (totalDamage / totalTime) * 3600 : 0;
    
    return {
      totalTimeSpent: (totalTime / 60).toFixed(1) + ' minutes',
      totalResourcesGained: totalResources,
      resourcesPerMinute: resourcesPerMinute.toFixed(2),
      totalDamageTaken: totalDamage,
      damagePerHour: damagePerHour.toFixed(1),
      efficiency: totalResources > 0 ? (totalResources / (totalDamage + 1)).toFixed(2) : 0
    };
  }

  /**
   * Get progression report
   */
  getProgressionReport() {
    const brain = this.memory.getBrain();
    const milestones = brain.progress.milestones;
    
    const phases = {
      wooden: milestones.wooden_tools_crafted,
      stone: milestones.stone_tools_crafted,
      iron: milestones.iron_tools_crafted,
      diamond: milestones.diamond_pickaxe_obtained,
      fullDiamond: milestones.diamond_armor_complete,
      nether: milestones.nether_entered,
      end: milestones.ender_dragon_defeated
    };
    
    let currentPhase = 'Starting';
    if (phases.end) currentPhase = 'End Game Complete!';
    else if (phases.nether) currentPhase = 'Nether Exploration';
    else if (phases.fullDiamond) currentPhase = 'Full Diamond Gear';
    else if (phases.diamond) currentPhase = 'Diamond Age';
    else if (phases.iron) currentPhase = 'Iron Age';
    else if (phases.stone) currentPhase = 'Stone Age';
    else if (phases.wooden) currentPhase = 'Wooden Age';
    
    return {
      currentPhase,
      milestones: {
        shelter: milestones.shelter_built,
        spawn: milestones.spawn_point_set,
        lighting: milestones.lighting_coverage_complete,
        storage: milestones.chest_storage_established,
        wooden: milestones.wooden_tools_crafted,
        stone: milestones.stone_tools_crafted,
        iron: milestones.iron_tools_crafted,
        diamond: milestones.diamond_pickaxe_obtained,
        fullDiamond: milestones.diamond_armor_complete
      },
      diamonds: brain.progress.diamonds,
      diamondsNeeded: 32 - brain.progress.diamonds
    };
  }

  /**
   * Get survival statistics
   */
  getSurvivalReport() {
    const brain = this.memory.getBrain();
    const survival = brain.survival;
    
    const playTime = this.calculatePlaytime();
    const survivalTime = playTime - (survival.deathCount * 5); // Rough estimate
    
    return {
      currentHealth: survival.health,
      currentFood: survival.food,
      foodStock: survival.foodStock,
      deaths: survival.deathCount,
      survivalTime: survivalTime.toFixed(1) + ' minutes',
      lastDeath: survival.lastDeath ? {
        cause: survival.lastDeath.cause,
        location: survival.lastDeath.location,
        timestamp: survival.lastDeath.timestamp
      } : null
    };
  }

  /**
   * Generate recommendations
   */
  getRecommendations() {
    const brain = this.memory.getBrain();
    const recommendations = [];
    
    // Check success rates
    const skills = brain.reinforcementLearning.skills;
    for (const [name, data] of Object.entries(skills)) {
      if (data.attempts > 5 && data.successRate < 60) {
        recommendations.push({
          priority: 'high',
          category: 'skill',
          message: `Practice ${name} - only ${data.successRate.toFixed(0)}% success rate`,
          suggestion: `Try different strategies or gather better equipment`
        });
      }
    }
    
    // Check progression
    if (!brain.progress.milestones.shelter_built) {
      recommendations.push({
        priority: 'high',
        category: 'survival',
        message: 'Build shelter for safety',
        suggestion: 'Find a flat area and construct a basic shelter'
      });
    }
    
    if (brain.progress.milestones.shelter_built && !brain.progress.milestones.spawn_point_set) {
      recommendations.push({
        priority: 'high',
        category: 'survival',
        message: 'Set spawn point with bed',
        suggestion: 'Craft and place a bed, then sleep to set spawn'
      });
    }
    
    if (brain.progress.milestones.shelter_built && !brain.progress.milestones.lighting_coverage_complete) {
      recommendations.push({
        priority: 'medium',
        category: 'safety',
        message: 'Light up base to prevent mob spawns',
        suggestion: 'Craft torches and place around base perimeter'
      });
    }
    
    // Check food
    if (brain.survival.foodStock < 10) {
      recommendations.push({
        priority: 'medium',
        category: 'survival',
        message: 'Food stock is low',
        suggestion: 'Hunt animals or farm crops for sustainable food supply'
      });
    }
    
    // Check tool progression
    const currentTool = brain.progress.currentTool;
    if (currentTool.includes('wooden') && brain.progress.diamonds === 0) {
      recommendations.push({
        priority: 'medium',
        category: 'progression',
        message: 'Upgrade to stone tools',
        suggestion: 'Mine stone and craft stone pickaxe'
      });
    }
    
    if (currentTool.includes('stone') && brain.progress.diamonds === 0) {
      recommendations.push({
        priority: 'medium',
        category: 'progression',
        message: 'Upgrade to iron tools',
        suggestion: 'Find iron ore, smelt it, and craft iron pickaxe'
      });
    }
    
    // Check deaths
    if (brain.survival.deathCount > 3) {
      recommendations.push({
        priority: 'high',
        category: 'survival',
        message: 'High death count - improve safety',
        suggestion: 'Better lighting, armor, food management, and combat strategy'
      });
    }
    
    // Storage
    if (!brain.progress.milestones.chest_storage_established && brain.inventory.usedSlots > 20) {
      recommendations.push({
        priority: 'low',
        category: 'organization',
        message: 'Set up storage system',
        suggestion: 'Craft chests to organize items by category'
      });
    }
    
    return recommendations;
  }

  /**
   * Get improvement trends
   */
  getImprovementTrends() {
    const brain = this.memory.getBrain();
    const skills = brain.reinforcementLearning.skills;
    
    const trends = [];
    
    for (const [name, data] of Object.entries(skills)) {
      if (data.improvements.length > 0) {
        trends.push({
          skill: name,
          improvements: data.improvements.map(imp => ({
            type: imp.type,
            message: imp.message,
            timestamp: imp.timestamp
          }))
        });
      }
    }
    
    return trends;
  }

  /**
   * Compare sessions
   */
  comparePerformance(session1Time, session2Time) {
    // Simple comparison - in real implementation would track session-specific data
    const brain = this.memory.getBrain();
    
    return {
      successRateChange: '+5.2%', // Placeholder
      efficiencyChange: '+12.3%',
      deathRateChange: '-33%',
      message: 'Performance improving over time!'
    };
  }

  /**
   * Print formatted report to console
   */
  printReport() {
    const report = this.generatePerformanceReport();
    
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║               🤖 BOT PERFORMANCE REPORT                    ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
    
    // Summary
    console.log('📊 SUMMARY');
    console.log('─'.repeat(60));
    console.log(`  Playtime:           ${report.summary.playTime}`);
    console.log(`  Diamonds:           ${report.summary.diamonds} (${report.summary.diamondsPerHour}/hour)`);
    console.log(`  Current Tool:       ${report.summary.currentTool}`);
    console.log(`  Deaths:             ${report.summary.deaths}`);
    console.log(`  Total Actions:      ${report.summary.totalActions}`);
    console.log(`  Success Rate:       ${report.summary.successRate}`);
    console.log(`  Milestones:         ${report.summary.milestonesCompleted}/18 completed\n`);
    
    // Progression
    console.log('🎯 PROGRESSION');
    console.log('─'.repeat(60));
    console.log(`  Current Phase:      ${report.progression.currentPhase}`);
    console.log(`  Diamonds Needed:    ${report.progression.diamondsNeeded} more\n`);
    
    // Top Skills
    console.log('🎓 TOP SKILLS');
    console.log('─'.repeat(60));
    if (report.skills.topSkills.length > 0) {
      report.skills.topSkills.forEach((skill, i) => {
        console.log(`  ${i + 1}. ${skill.name}`);
        console.log(`     ${skill.attempts} attempts | ${skill.successRate} success | ${skill.averageTime} avg time`);
      });
    } else {
      console.log('  No skills trained yet');
    }
    console.log('');
    
    // Efficiency
    console.log('⚡ EFFICIENCY');
    console.log('─'.repeat(60));
    console.log(`  Resources/Min:      ${report.efficiency.resourcesPerMinute}`);
    console.log(`  Damage/Hour:        ${report.efficiency.damagePerHour}`);
    console.log(`  Efficiency Score:   ${report.efficiency.efficiency}\n`);
    
    // Recommendations
    if (report.recommendations.length > 0) {
      console.log('💡 RECOMMENDATIONS');
      console.log('─'.repeat(60));
      report.recommendations.slice(0, 5).forEach((rec, i) => {
        const priorityIcon = rec.priority === 'high' ? '🔴' : rec.priority === 'medium' ? '🟡' : '🟢';
        console.log(`  ${priorityIcon} ${rec.message}`);
        console.log(`     → ${rec.suggestion}`);
      });
      console.log('');
    }
    
    console.log('═'.repeat(60) + '\n');
  }

  /**
   * Export report as JSON
   */
  exportReport(filename = 'bot_report.json') {
    const report = this.generatePerformanceReport();
    
    try {
      const fs = require('fs');
      fs.writeFileSync(filename, JSON.stringify(report, null, 2));
      console.log(`✅ Report exported to ${filename}`);
      return true;
    } catch (error) {
      console.error(`❌ Failed to export report: ${error.message}`);
      return false;
    }
  }
}
