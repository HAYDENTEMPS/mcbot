// milestoneTracker.js - Track and Manage Game Progression Milestones

export class MilestoneTracker {
  constructor(brainMemory) {
    this.memory = brainMemory;
    
    // Define all milestones with requirements
    this.milestoneDefinitions = {
      // Early game
      shelter_built: {
        name: 'Shelter Built',
        description: 'Built a basic shelter for protection',
        phase: 'early',
        unlocks: ['bed_placed', 'lighting_coverage_complete']
      },
      bed_placed: {
        name: 'Bed Placed',
        description: 'Placed a bed in shelter',
        phase: 'early',
        requires: ['shelter_built'],
        unlocks: ['spawn_point_set']
      },
      spawn_point_set: {
        name: 'Spawn Point Set',
        description: 'Slept in bed to set respawn point',
        phase: 'early',
        requires: ['bed_placed']
      },
      chest_storage_established: {
        name: 'Storage System',
        description: 'Set up chest storage system',
        phase: 'early',
        unlocks: []
      },
      lighting_coverage_complete: {
        name: 'Base Lighting',
        description: 'Lit up base to prevent mob spawns',
        phase: 'early',
        requires: ['shelter_built']
      },
      
      // Tool progression
      wooden_tools_crafted: {
        name: 'Wooden Tools',
        description: 'Crafted wooden pickaxe',
        phase: 'wooden',
        unlocks: ['stone_tools_crafted']
      },
      stone_tools_crafted: {
        name: 'Stone Tools',
        description: 'Crafted stone pickaxe',
        phase: 'stone',
        requires: ['wooden_tools_crafted'],
        unlocks: ['iron_tools_crafted']
      },
      iron_tools_crafted: {
        name: 'Iron Tools',
        description: 'Crafted iron pickaxe',
        phase: 'iron',
        requires: ['stone_tools_crafted'],
        unlocks: ['diamond_pickaxe_obtained']
      },
      
      // Diamond progression
      diamond_pickaxe_obtained: {
        name: 'Diamond Pickaxe',
        description: 'Crafted diamond pickaxe',
        phase: 'diamond',
        requires: ['iron_tools_crafted'],
        unlocks: ['diamond_sword_crafted', 'diamond_armor_complete']
      },
      diamond_sword_crafted: {
        name: 'Diamond Sword',
        description: 'Crafted diamond sword',
        phase: 'diamond',
        requires: ['diamond_pickaxe_obtained']
      },
      diamond_armor_complete: {
        name: 'Full Diamond Armor',
        description: 'Obtained full set of diamond armor',
        phase: 'diamond',
        requires: ['diamond_pickaxe_obtained'],
        unlocks: ['nether_entered']
      },
      
      // Nether progression
      nether_entered: {
        name: 'Nether Portal',
        description: 'Entered the Nether dimension',
        phase: 'nether',
        requires: ['diamond_armor_complete'],
        unlocks: ['blaze_rods_collected']
      },
      blaze_rods_collected: {
        name: 'Blaze Rods',
        description: 'Collected blaze rods from Nether fortress',
        phase: 'nether',
        requires: ['nether_entered'],
        unlocks: ['ender_pearls_collected']
      },
      ender_pearls_collected: {
        name: 'Ender Pearls',
        description: 'Collected ender pearls from endermen',
        phase: 'nether',
        requires: ['blaze_rods_collected'],
        unlocks: ['eyes_of_ender_crafted']
      },
      eyes_of_ender_crafted: {
        name: 'Eyes of Ender',
        description: 'Crafted eyes of ender',
        phase: 'end',
        requires: ['ender_pearls_collected', 'blaze_rods_collected'],
        unlocks: ['stronghold_located']
      },
      
      // End game
      stronghold_located: {
        name: 'Stronghold Found',
        description: 'Located the End stronghold',
        phase: 'end',
        requires: ['eyes_of_ender_crafted'],
        unlocks: ['end_portal_activated']
      },
      end_portal_activated: {
        name: 'End Portal',
        description: 'Activated the End portal',
        phase: 'end',
        requires: ['stronghold_located'],
        unlocks: ['ender_dragon_defeated']
      },
      ender_dragon_defeated: {
        name: 'ENDER DRAGON DEFEATED!',
        description: 'Defeated the Ender Dragon!',
        phase: 'victory',
        requires: ['end_portal_activated']
      }
    };
  }

  /**
   * Complete a milestone
   */
  completeMilestone(milestoneId) {
    const brain = this.memory.getBrain();
    const milestone = this.milestoneDefinitions[milestoneId];
    
    if (!milestone) {
      console.warn(`⚠️ Unknown milestone: ${milestoneId}`);
      return false;
    }
    
    // Check if already completed
    if (brain.progress.milestones[milestoneId]) {
      return true; // Already done
    }
    
    // Check requirements
    if (milestone.requires) {
      for (const reqId of milestone.requires) {
        if (!brain.progress.milestones[reqId]) {
          console.warn(`⚠️ Cannot complete ${milestoneId}: requires ${reqId}`);
          return false;
        }
      }
    }
    
    // Mark as complete
    brain.progress.milestones[milestoneId] = true;
    
    // Add to goal history
    brain.goals.history.push({
      milestone: milestoneId,
      name: milestone.name,
      completedAt: new Date().toISOString()
    });
    
    // Celebrate!
    const emoji = this.getMilestoneEmoji(milestone.phase);
    console.log(`\n${'═'.repeat(60)}`);
    console.log(`${emoji} MILESTONE ACHIEVED: ${milestone.name.toUpperCase()} ${emoji}`);
    console.log(`   ${milestone.description}`);
    console.log(`${'═'.repeat(60)}\n`);
    
    // Check what unlocked
    if (milestone.unlocks && milestone.unlocks.length > 0) {
      console.log(`🔓 Unlocked: ${milestone.unlocks.join(', ')}\n`);
    }
    
    // Check if game complete
    if (milestoneId === 'ender_dragon_defeated') {
      this.celebrateVictory();
    }
    
    return true;
  }

  /**
   * Get emoji for phase
   */
  getMilestoneEmoji(phase) {
    const emojis = {
      early: '🏠',
      wooden: '🪵',
      stone: '🪨',
      iron: '⚙️',
      diamond: '💎',
      nether: '🔥',
      end: '🌟',
      victory: '🏆'
    };
    return emojis[phase] || '✅';
  }

  /**
   * Celebrate final victory
   */
  celebrateVictory() {
    console.log('\n');
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║                                                            ║');
    console.log('║              🏆  GAME COMPLETE!  🏆                        ║');
    console.log('║                                                            ║');
    console.log('║         THE ENDER DRAGON HAS BEEN DEFEATED!                ║');
    console.log('║                                                            ║');
    console.log('║     The bot achieved fully autonomous survival and         ║');
    console.log('║     conquered Minecraft from start to finish!              ║');
    console.log('║                                                            ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
    
    const brain = this.memory.getBrain();
    const playTime = this.calculateTotalPlaytime();
    const deaths = brain.survival.deathCount;
    
    console.log(`🎮 Final Stats:`);
    console.log(`   ⏱️  Total Playtime: ${playTime}`);
    console.log(`   💀 Deaths: ${deaths}`);
    console.log(`   💎 Diamonds Collected: ${brain.progress.diamonds}`);
    console.log(`   🎓 Skills Mastered: ${this.countTrainedSkills()}/18`);
    console.log(`   ✅ Milestones: 18/18\n`);
  }

  /**
   * Calculate total playtime
   */
  calculateTotalPlaytime() {
    const brain = this.memory.getBrain();
    const created = new Date(brain.metadata.created);
    const now = new Date();
    const minutes = Math.floor((now - created) / 1000 / 60);
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  }

  /**
   * Count trained skills
   */
  countTrainedSkills() {
    const brain = this.memory.getBrain();
    const skills = brain.reinforcementLearning.skills;
    return Object.values(skills).filter(s => s.attempts > 0).length;
  }

  /**
   * Get next milestone to pursue
   */
  getNextMilestone() {
    const brain = this.memory.getBrain();
    const milestones = brain.progress.milestones;
    
    // Find first incomplete milestone with satisfied requirements
    for (const [id, def] of Object.entries(this.milestoneDefinitions)) {
      if (milestones[id]) continue; // Already complete
      
      // Check requirements
      if (def.requires) {
        const canPursue = def.requires.every(reqId => milestones[reqId]);
        if (!canPursue) continue;
      }
      
      return {
        id,
        ...def
      };
    }
    
    return null; // All milestones complete!
  }

  /**
   * Get milestone progress
   */
  getProgress() {
    const brain = this.memory.getBrain();
    const milestones = brain.progress.milestones;
    
    const total = Object.keys(this.milestoneDefinitions).length;
    const completed = Object.values(milestones).filter(v => v === true).length;
    const percentage = ((completed / total) * 100).toFixed(1);
    
    return {
      completed,
      total,
      percentage: percentage + '%',
      remaining: total - completed
    };
  }

  /**
   * Get milestones by phase
   */
  getMilestonesByPhase() {
    const brain = this.memory.getBrain();
    const milestones = brain.progress.milestones;
    
    const phases = {
      early: [],
      wooden: [],
      stone: [],
      iron: [],
      diamond: [],
      nether: [],
      end: [],
      victory: []
    };
    
    for (const [id, def] of Object.entries(this.milestoneDefinitions)) {
      const status = milestones[id] ? '✅' : '⬜';
      phases[def.phase].push({
        id,
        name: def.name,
        status,
        completed: milestones[id]
      });
    }
    
    return phases;
  }

  /**
   * Print milestone progress
   */
  printProgress() {
    const progress = this.getProgress();
    const phases = this.getMilestonesByPhase();
    const next = this.getNextMilestone();
    
    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║               🎯 MILESTONE PROGRESS                        ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
    
    console.log(`📊 Overall: ${progress.completed}/${progress.total} (${progress.percentage})\n`);
    
    if (next) {
      console.log(`🎯 Next Milestone: ${next.name}`);
      console.log(`   ${next.description}\n`);
    } else {
      console.log(`🏆 ALL MILESTONES COMPLETE!\n`);
    }
    
    // Print by phase
    for (const [phase, items] of Object.entries(phases)) {
      if (items.length === 0) continue;
      
      const emoji = this.getMilestoneEmoji(phase);
      const completed = items.filter(i => i.completed).length;
      
      console.log(`${emoji} ${phase.toUpperCase()} (${completed}/${items.length})`);
      items.forEach(item => {
        console.log(`   ${item.status} ${item.name}`);
      });
      console.log('');
    }
  }

  /**
   * Check and auto-complete milestones based on progress
   */
  checkAndUpdateMilestones() {
    const brain = this.memory.getBrain();
    
    // Auto-detect tool milestones
    const currentTool = brain.progress.currentTool;
    
    if (currentTool.includes('wooden') && !brain.progress.milestones.wooden_tools_crafted) {
      this.completeMilestone('wooden_tools_crafted');
    }
    
    if (currentTool.includes('stone') && !brain.progress.milestones.stone_tools_crafted) {
      this.completeMilestone('stone_tools_crafted');
    }
    
    if (currentTool.includes('iron') && !brain.progress.milestones.iron_tools_crafted) {
      this.completeMilestone('iron_tools_crafted');
    }
    
    if (currentTool.includes('diamond') && !brain.progress.milestones.diamond_pickaxe_obtained) {
      this.completeMilestone('diamond_pickaxe_obtained');
    }
    
    // Auto-detect diamond armor
    if (brain.progress.diamonds >= 32 && !brain.progress.milestones.diamond_armor_complete) {
      // Check if armor pieces exist in inventory
      const inv = brain.inventory.current;
      const hasAllArmor = inv.diamond_helmet && inv.diamond_chestplate && 
                          inv.diamond_leggings && inv.diamond_boots;
      
      if (hasAllArmor) {
        this.completeMilestone('diamond_armor_complete');
      }
    }
  }
}
