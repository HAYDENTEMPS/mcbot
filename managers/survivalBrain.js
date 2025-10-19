/**
 * SURVIVAL BRAIN - Goal-Oriented AI System with Persistent Memory
 * 
 * This module gives the bot intelligence to:
 * - Set long-term goals (get diamond armor)
 * - Remember everything across restarts
 * - Learn and improve from experience
 * - Plan resource gathering with dependencies
 * - Progress through tool tiers intelligently
 */

import minecraftData from 'minecraft-data';
import { BrainMemory } from './brainMemory.js';
import { TaskManager } from './taskManager.js';
import { LearningSystem } from './learningSystem.js';
import { BaseManager } from './baseManager.js';
import { LightingManager } from './lightingManager.js';
import { StorageManager } from './storageManager.js';
import { AnalyticsManager } from './analyticsManager.js';
import { MilestoneTracker } from './milestoneTracker.js';

export class SurvivalBrain {
  constructor(bot) {
    this.bot = bot;
    this.mcData = minecraftData(bot.version);
    
    // Initialize persistent memory systems
    this.memory = new BrainMemory(bot.username);
    this.tasks = null; // Will be set after brain loads
    this.learning = null; // Will be set after brain loads
    this.baseManager = null; // Will be set after brain loads
    this.lightingManager = null; // Will be set after brain loads
    this.storageManager = null; // Will be set after brain loads
    this.analytics = null; // Will be set after brain loads
    this.milestones = null; // Will be set after brain loads
    
    // Tool progression
    this.toolTiers = ['wooden', 'stone', 'iron', 'diamond'];
    
    // Reference to bot's crafting system (injected later)
    this.crafting = null;
    
    console.log('🧠 Survival Brain with persistent memory initialized!');
  }

  /**
   * Initialize the brain - load from disk or create new
   */
  async initialize() {
    try {
      // Load brain from disk
      await this.memory.loadBrain();
      
      // Initialize all systems
      this.tasks = new TaskManager(this.memory);
      this.learning = new LearningSystem(this.memory);
      this.baseManager = new BaseManager(this.bot, this.memory);
      this.lightingManager = new LightingManager(this.bot, this.memory);
      this.storageManager = new StorageManager(this.bot, this.memory);
      this.analytics = new AnalyticsManager(this.memory);
      this.milestones = new MilestoneTracker(this.memory);
      
      // Start auto-save
      this.memory.startAutoSave(5000); // Every 5 seconds
      
      console.log('✅ Brain systems online!');
      console.log(`   📊 ${this.tasks.getStats().completed} tasks completed`);
      console.log(`   🎓 ${this.learning.getStats().trainedSkills}/${this.learning.skills.length} skills trained`);
      console.log(`   💎 ${this.memory.getProgress().diamonds} diamonds collected`);
      console.log(`   🏠 Base: ${this.baseManager.getBaseStatus().exists ? 'Established' : 'Not built'}`);
      console.log(`   💡 ${this.lightingManager.getLightingStats().torchesPlaced} torches placed`);
      console.log(`   📦 ${this.storageManager.getStorageStats().totalChests} chests available`);
      
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize brain:', error.message);
      return false;
    }
  }

  /**
   * Set crafting system reference
   */
  setCraftingSystem(crafting) {
    this.crafting = crafting;
  }

  /**
   * Main decision loop - called every few seconds
   * Read → Think → Act → Learn → Write cycle
   */
  async think() {
    try {
      // 1. READ: Update current state from bot
      await this.updateState();
      
      // 2. Check and update milestones
      if (this.milestones) {
        this.milestones.checkAndUpdateMilestones();
      }
      
      // 3. THINK: Decide what to do based on priorities
      const decision = await this.makeDecision();
      
      // 4. PREPARE: Check if we have tools/items needed for this goal
      const preparedDecision = this.prepareForGoal(decision);
      
      // 5. Return decision for execution (ACT & LEARN happen during execution)
      return preparedDecision;
      
    } catch (error) {
      console.error('❌ Brain think error:', error.message);
      return { goal: 'wait', reason: 'error in thinking process' };
    }
  }

  /**
   * Update brain state from current bot status
   */
  async updateState() {
    const brain = this.memory.getBrain();
    
    // Update survival stats
    brain.survival.health = this.bot.health;
    brain.survival.food = this.bot.food;
    brain.survival.xp = this.bot.experience.points;
    
    // Update position
    if (this.bot.entity) {
      brain.environment.lastPosition = {
        x: Math.floor(this.bot.entity.position.x),
        y: Math.floor(this.bot.entity.position.y),
        z: Math.floor(this.bot.entity.position.z),
        dimension: this.bot.game.dimension
      };
    }
    
    // Update inventory
    const inv = this.bot.inventory.items();
    brain.inventory.current = {};
    brain.inventory.usedSlots = inv.length;
    
    for (const item of inv) {
      const name = item.name;
      brain.inventory.current[name] = (brain.inventory.current[name] || 0) + item.count;
    }
    
    // Update food stock
    const foodItems = inv.filter(item => 
      item.name.includes('beef') || 
      item.name.includes('pork') || 
      item.name.includes('chicken') ||
      item.name.includes('mutton') ||
      item.name.includes('bread') ||
      item.name.includes('apple')
    );
    brain.survival.foodStock = foodItems.reduce((sum, item) => sum + item.count, 0);
    
    // Update current tool tier
    const tools = inv.filter(item => 
      item.name.includes('pickaxe') || 
      item.name.includes('axe') || 
      item.name.includes('sword')
    );
    
    for (const tier of ['diamond', 'iron', 'stone', 'wooden']) {
      if (tools.some(t => t.name.includes(tier))) {
        brain.progress.currentTool = tier + '_pickaxe';
        break;
      }
    }
    
    // Update diamond count
    const diamonds = inv.find(item => item.name === 'diamond');
    brain.progress.diamonds = diamonds ? diamonds.count : 0;
    
    // Check milestones
    if (brain.environment.baseCoordinates && !brain.progress.milestones.shelter_built) {
      brain.progress.milestones.shelter_built = true;
      console.log('🏠 Milestone: Shelter built!');
    }
    
    if (brain.progress.currentTool.includes('iron') && !brain.progress.milestones.iron_tools_crafted) {
      brain.progress.milestones.iron_tools_crafted = true;
      console.log('⚙️ Milestone: Iron tools crafted!');
    }
    
    if (brain.progress.diamonds >= 3 && !brain.progress.milestones.diamond_pickaxe_obtained) {
      brain.progress.milestones.diamond_pickaxe_obtained = true;
      console.log('💎 Milestone: Diamond pickaxe obtained!');
    }
  }

  /**
   * Check if bot has a weapon for hunting
   */
  hasWeapon() {
    const inv = this.bot.inventory.items();
    return inv.some(item => 
      item.name.includes('sword') || 
      item.name.includes('axe')
    );
  }

  /**
   * Check if bot has a specific tool type
   */
  hasTool(toolType) {
    const inv = this.bot.inventory.items();
    return inv.some(item => item.name.includes(toolType));
  }

  /**
   * Get best available tool for a task type
   */
  getBestTool(taskType) {
    const inv = this.bot.inventory.items();
    let priorities = [];
    
    switch(taskType) {
      case 'combat':
        priorities = ['diamond_sword', 'iron_sword', 'stone_sword', 'wooden_sword', 'diamond_axe', 'iron_axe', 'stone_axe', 'wooden_axe'];
        break;
      case 'mining':
        priorities = ['diamond_pickaxe', 'iron_pickaxe', 'stone_pickaxe', 'wooden_pickaxe'];
        break;
      case 'chopping':
        priorities = ['diamond_axe', 'iron_axe', 'stone_axe', 'wooden_axe'];
        break;
    }
    
    for (const toolName of priorities) {
      const tool = inv.find(item => item.name === toolName);
      if (tool) return tool;
    }
    
    return null;
  }

  /**
   * Prepare for a goal - check if we have necessary tools/items
   * Returns a prerequisite goal if preparation needed, or the original goal if ready
   */
  prepareForGoal(goal) {
    const brain = this.memory.getBrain();
    const inv = brain.inventory.current;
    
    switch(goal.goal) {
      case 'craft_item':
        // Special handling for crafting - check if we have basic materials
        if (goal.item) {
          // Check if we need wood for wooden tools
          if (goal.item.includes('wooden_')) {
            const hasWood = inv['oak_log'] || inv['spruce_log'] || inv['birch_log'] || 
                           inv['oak_planks'] || inv['spruce_planks'] || inv['birch_planks'];
            if (!hasWood) {
              console.log('🌳 Need wood first to craft ' + goal.item);
              return {
                goal: 'gather_resource',
                resource: 'oak_log',
                reason: 'need wood to craft ' + goal.item
              };
            }
          }
          
          // Check if we need stone for stone tools
          if (goal.item.includes('stone_')) {
            const hasCobble = inv['cobblestone'] || 0;
            if (hasCobble < 3) {
              console.log('⛰️  Need stone blocks to get cobblestone for ' + goal.item);
              return {
                goal: 'gather_resource',
                resource: 'stone',
                reason: 'need to mine stone to get cobblestone for ' + goal.item
              };
            }
          }
          
          // Check if we need iron for iron tools
          if (goal.item.includes('iron_')) {
            const hasIron = inv['iron_ingot'] || 0;
            if (hasIron < 3) {
              console.log('⚒️  Need iron first to craft ' + goal.item);
              return {
                goal: 'mine_iron',
                reason: 'need iron to craft ' + goal.item
              };
            }
          }
        }
        break;
        
      case 'hunt_food':
        if (!this.hasWeapon()) {
          console.log('⚔️  Need weapon for hunting efficiently');
          
          // Check if we have wood to craft weapon
          const hasWood = inv['oak_log'] || inv['spruce_log'] || inv['birch_log'] || 
                         inv['oak_planks'] || inv['spruce_planks'] || inv['birch_planks'];
          
          if (!hasWood) {
            return {
              goal: 'gather_resource',
              resource: 'oak_log',
              reason: 'need wood to craft weapon'
            };
          }
          
          return { 
            goal: 'craft_item', 
            item: 'wooden_sword', 
            reason: 'need weapon before hunting' 
          };
        }
        break;
        
      case 'mine_stone':
      case 'gather_resource':
        if (goal.resource === 'stone' || goal.resource === 'cobblestone') {
          if (!this.hasTool('pickaxe')) {
            console.log('⛏️  Need pickaxe for mining stone');
            
            // Check if we have wood to craft pickaxe
            const hasWood = inv['oak_log'] || inv['spruce_log'] || inv['birch_log'] || 
                           inv['oak_planks'] || inv['spruce_planks'] || inv['birch_planks'];
            
            if (!hasWood) {
              return {
                goal: 'gather_resource',
                resource: 'oak_log',
                reason: 'need wood to craft pickaxe'
              };
            }
            
            return { 
              goal: 'craft_item', 
              item: 'wooden_pickaxe', 
              reason: 'need pickaxe before mining stone' 
            };
          }
        }
        break;
        
      case 'mine_iron':
        if (!this.hasTool('stone_pickaxe') && !this.hasTool('iron_pickaxe') && !this.hasTool('diamond_pickaxe')) {
          console.log('⛏️  Need stone pickaxe or better for iron');
          
          // Check if we have cobblestone to craft stone pickaxe
          const hasCobble = inv['cobblestone'] || 0;
          
          if (hasCobble < 3) {
            return {
              goal: 'gather_resource',
              resource: 'stone',
              reason: 'need to mine stone to get cobblestone for stone pickaxe'
            };
          }
          
          return { 
            goal: 'craft_item', 
            item: 'stone_pickaxe', 
            reason: 'need stone pickaxe before mining iron' 
          };
        }
        break;
        
      case 'mine_diamonds':
        if (!this.hasTool('iron_pickaxe') && !this.hasTool('diamond_pickaxe')) {
          console.log('⛏️  Need iron pickaxe or better for diamonds');
          
          // Check if we have iron to craft iron pickaxe
          const hasIron = inv['iron_ingot'] || 0;
          
          if (hasIron < 3) {
            return {
              goal: 'mine_iron',
              reason: 'need iron to craft iron pickaxe'
            };
          }
          
          return { 
            goal: 'craft_item', 
            item: 'iron_pickaxe', 
            reason: 'need iron pickaxe before mining diamonds' 
          };
        }
        break;
    }
    
    // Goal is ready to execute
    return goal;
  }

  /**
   * Make decision based on priorities and learning
   */
  async makeDecision() {
    const brain = this.memory.getBrain();
    const survival = brain.survival;
    const progress = brain.progress;
    
    // PRIORITY 1: CRITICAL SURVIVAL (Health/Food emergency)
    if (survival.health < 10 || survival.food < 10) {
      if (survival.foodStock > 0) {
        return { goal: 'emergency_eat', reason: 'critical health/hunger' };
      } else {
        return { goal: 'hunt_food', reason: 'critical hunger, no food' };
      }
    }
    
    // PRIORITY 2: INVENTORY FULL (must offload)
    if (this.needsInventoryManagement()) {
      return { goal: 'manage_inventory', reason: 'inventory full, need to store items' };
    }
    
    // PRIORITY 3: MAINTAIN FOOD STOCK
    if (survival.foodStock < 20) {
      return { goal: 'hunt_food', reason: 'restock food supply' };
    }
    
    // PRIORITY 4: BUILD SHELTER (if night and no shelter)
    const timeOfDay = this.bot.time.timeOfDay;
    const isNight = timeOfDay > 13000 && timeOfDay < 23000;
    
    if (isNight && !brain.progress.milestones.shelter_built) {
      return { goal: 'build_shelter', reason: 'night time, need shelter' };
    }
    
    // PRIORITY 5: SETUP SPAWN POINT (if shelter built but no spawn)
    if (brain.progress.milestones.shelter_built && !brain.progress.milestones.spawn_point_set) {
      return { goal: 'setup_spawn', reason: 'need to set spawn point' };
    }
    
    // PRIORITY 6: LIGHT UP BASE (if shelter built but not lit)
    if (this.needsLighting()) {
      return { goal: 'light_base', reason: 'base needs lighting for safety' };
    }
    
    // PRIORITY 7: WORK ON TASKS
    const nextTask = this.tasks.getNextTask();
    if (nextTask) {
      return {
        goal: 'execute_task',
        task: nextTask,
        reason: `working on task: ${nextTask.description}`
      };
    }
    
    // PRIORITY 8: PROGRESS TOWARDS MAIN GOAL
    return await this.progressTowardsMainGoal();
  }

  /**
   * Progress towards diamond gear goal
   */
  async progressTowardsMainGoal() {
    const brain = this.memory.getBrain();
    const progress = brain.progress;
    
    // Goal: Get full diamond gear (32 diamonds needed)
    const diamondsNeeded = 32; // sword(2) + pick(3) + axe(3) + helmet(5) + chest(8) + legs(7) + boots(4)
    
    if (progress.diamonds >= diamondsNeeded) {
      // Check what diamond gear we're missing
      const inv = brain.inventory.current;
      
      if (!inv['diamond_sword']) {
        return this.createCraftingGoal('diamond_sword');
      }
      if (!inv['diamond_pickaxe']) {
        return this.createCraftingGoal('diamond_pickaxe');
      }
      if (!inv['diamond_axe']) {
        return this.createCraftingGoal('diamond_axe');
      }
      if (!inv['diamond_helmet']) {
        return this.createCraftingGoal('diamond_helmet');
      }
      if (!inv['diamond_chestplate']) {
        return this.createCraftingGoal('diamond_chestplate');
      }
      if (!inv['diamond_leggings']) {
        return this.createCraftingGoal('diamond_leggings');
      }
      if (!inv['diamond_boots']) {
        return this.createCraftingGoal('diamond_boots');
      }
      
      // All diamond gear complete!
      console.log('🎉 GOAL COMPLETE: Full diamond gear obtained!');
      brain.progress.milestones.diamond_armor_complete = true;
      return { goal: 'victory', reason: 'main goal achieved!' };
    }
    
    // Need more diamonds - check if we have iron pickaxe
    const currentTool = progress.currentTool;
    
    if (!currentTool.includes('iron')) {
      // Need to progress through tool tiers
      return this.progressToolTier();
    }
    
    // We have iron pickaxe, go mine diamonds!
    return { goal: 'mine_diamonds', reason: `need ${diamondsNeeded - progress.diamonds} more diamonds` };
  }

  /**
   * Progress through tool tiers
   */
  async progressToolTier() {
    const brain = this.memory.getBrain();
    const inv = brain.inventory.current;
    const currentTool = brain.progress.currentTool;
    
    // Determine what tier we need next
    if (!currentTool.includes('wooden') && !currentTool.includes('stone') && 
        !currentTool.includes('iron') && !currentTool.includes('diamond')) {
      // Need wooden tools first
      if (!inv['crafting_table']) {
        return this.createCraftingGoal('crafting_table');
      }
      return this.createCraftingGoal('wooden_pickaxe');
    }
    
    if (currentTool.includes('wooden')) {
      // Progress to stone
      return this.createCraftingGoal('stone_pickaxe');
    }
    
    if (currentTool.includes('stone')) {
      // Progress to iron
      // Need to find and smelt iron ore
      if (!inv['furnace']) {
        return this.createCraftingGoal('furnace');
      }
      
      if (!inv['iron_ingot'] || inv['iron_ingot'] < 3) {
        return { goal: 'gather_resource', resource: 'iron_ore', reason: 'need iron for tools' };
      }
      
      return this.createCraftingGoal('iron_pickaxe');
    }
    
    // Already have iron+, shouldn't reach here
    return { goal: 'explore', reason: 'tool tier check fallthrough' };
  }

  /**
   * Create a crafting goal with task chain
   */
  createCraftingGoal(itemName) {
    return {
      goal: 'craft_item',
      item: itemName,
      reason: `need ${itemName} for progression`
    };
  }

  /**
   * Check if bot can mine a specific block type
   */
  canMineBlock(blockName) {
    const brain = this.memory.getBrain();
    const currentTool = brain.progress.currentTool;
    
    const requirements = {
      'stone': 'wooden_pickaxe',
      'cobblestone': 'wooden_pickaxe',
      'coal_ore': 'wooden_pickaxe',
      'iron_ore': 'stone_pickaxe',
      'gold_ore': 'iron_pickaxe',
      'diamond_ore': 'iron_pickaxe',
      'obsidian': 'diamond_pickaxe',
      'emerald_ore': 'iron_pickaxe'
    };
    
    const requiredTool = requirements[blockName];
    if (!requiredTool) return true; // No special tool needed
    
    const toolTiers = ['wooden_pickaxe', 'stone_pickaxe', 'iron_pickaxe', 'diamond_pickaxe'];
    const currentTierIndex = toolTiers.indexOf(currentTool);
    const requiredTierIndex = toolTiers.indexOf(requiredTool);
    
    return currentTierIndex >= requiredTierIndex;
  }

  /**
   * Record that base has been built
   */
  recordBase(location) {
    const brain = this.memory.getBrain();
    brain.environment.baseCoordinates = location;
    brain.progress.milestones.shelter_built = true;
    console.log(`🏠 Base recorded at (${location.x}, ${location.y}, ${location.z})`);
  }

  /**
   * Record that spawn point has been set
   */
  recordSpawnPoint(location) {
    const brain = this.memory.getBrain();
    brain.environment.spawnPoint = location;
    brain.progress.milestones.spawn_point_set = true;
    console.log(`⭐ Spawn point set at (${location.x}, ${location.y}, ${location.z})`);
  }

  /**
   * Handle bot death - for learning
   */
  async onDeath() {
    const brain = this.memory.getBrain();
    const lastPos = brain.environment.lastPosition;
    
    // Record death for learning
    this.learning.recordDeath(
      'unknown', // cause will be determined by bot event
      lastPos,
      { ...brain.inventory.current },
      {
        health: brain.survival.health,
        food: brain.survival.food,
        tool: brain.progress.currentTool
      }
    );
    
    console.log('💀 Death recorded in brain memory');
    await this.memory.saveBrain();
  }

  /**
   * Get current status for reporting
   */
  getStatus() {
    const brain = this.memory.getBrain();
    const taskStats = this.tasks.getStats();
    const learningStats = this.learning.getStats();
    
    return {
      progress: {
        diamonds: brain.progress.diamonds,
        currentTool: brain.progress.currentTool,
        foodStock: brain.survival.foodStock,
        health: brain.survival.health,
        deathCount: brain.survival.deathCount
      },
      tasks: {
        inProgress: taskStats.inProgress,
        queued: taskStats.queued,
        completed: taskStats.completed
      },
      learning: {
        totalActions: learningStats.totalActions,
        successRate: learningStats.averageSuccessRate,
        trainedSkills: learningStats.trainedSkills
      },
      milestones: brain.progress.milestones,
      location: brain.environment.lastPosition,
      baseLocation: brain.environment.baseCoordinates
    };
  }

  /**
   * Check if inventory management needed
   */
  needsInventoryManagement() {
    return this.storageManager && this.storageManager.isInventoryFull();
  }

  /**
   * Manage full inventory
   */
  async manageInventory() {
    if (!this.storageManager) return false;
    
    console.log('🎒 Inventory management triggered...');
    
    // Return to base if far away
    if (this.baseManager) {
      const baseStatus = this.baseManager.getBaseStatus();
      if (baseStatus.exists) {
        await this.baseManager.returnToBase();
      }
    }
    
    // Offload to chests
    await this.storageManager.smartInventoryManagement();
    
    return true;
  }

  /**
   * Check if base needs lighting
   */
  needsLighting() {
    const brain = this.memory.getBrain();
    return brain.progress.milestones.shelter_built && 
           !brain.progress.milestones.lighting_coverage_complete;
  }

  /**
   * Light up the base
   */
  async lightUpBase() {
    if (!this.lightingManager) return false;
    
    const brain = this.memory.getBrain();
    const baseCoords = brain.environment.baseCoordinates;
    
    if (!baseCoords) {
      return false;
    }
    
    console.log('💡 Lighting up base...');
    await this.lightingManager.lightUpBase(20);
    
    return true;
  }

  /**
   * Build shelter if needed - with intelligent material gathering
   */
  async buildShelter() {
    if (!this.baseManager) return false;
    
    const brain = this.memory.getBrain();
    
    if (brain.progress.milestones.shelter_built) {
      return true; // Already built
    }
    
    console.log('🏠 Assessing shelter requirements...');
    
    // Check if we have building materials
    const inv = brain.inventory.current;
    const blocksNeeded = 50;
    
    // Count building blocks (cobblestone, planks, dirt)
    const cobblestone = inv['cobblestone'] || 0;
    const oakPlanks = inv['oak_planks'] || 0;
    const sprucePlanks = inv['spruce_planks'] || 0;
    const birchPlanks = inv['birch_planks'] || 0;
    const planks = oakPlanks + sprucePlanks + birchPlanks;
    const dirt = inv['dirt'] || 0;
    const totalBlocks = cobblestone + planks + dirt;
    
    console.log(`   📦 Current blocks: ${cobblestone} cobble, ${planks} planks, ${dirt} dirt (${totalBlocks} total)`);
    
    if (totalBlocks < blocksNeeded) {
      const needed = blocksNeeded - totalBlocks;
      console.log(`   ⚠️  Need ${needed} more building blocks!`);
      
      // Priority: Get cobblestone (most durable for shelter)
      if (cobblestone < 30) {
        console.log(`   ⛏️  Need to mine stone to get ${30 - cobblestone} more cobblestone`);
        // Return a new goal instead of executing directly
        // This will be caught by executeGoal and handled there
        return { 
          needsPrerequisite: true,
          prerequisiteGoal: {
            goal: 'gather_resource', 
            resource: 'stone',
            reason: `need ${30 - cobblestone} more cobblestone for shelter` 
          }
        };
      }
      
      // Fallback: Get wood for planks
      const logsNeeded = Math.ceil((blocksNeeded - totalBlocks) / 4); // 1 log = 4 planks
      console.log(`   🌳 Need to gather ${logsNeeded} logs for planks`);
      return { 
        needsPrerequisite: true,
        prerequisiteGoal: {
          goal: 'gather_resource', 
          resource: 'oak_log',
          reason: `need wood to make ${logsNeeded * 4} planks for shelter` 
        }
      };
    }
    
    console.log(`   ✅ Have ${totalBlocks} blocks, ready to build!`);
    console.log('🏗️  Building shelter...');
    
    // Find suitable location
    const location = this.baseManager.findSuitableLocation(50);
    
    if (!location) {
      console.log('⚠️  No suitable location found nearby');
      return false;
    }
    
    // Build shelter at location
    await this.baseManager.buildShelter(location, { 
      cobblestone,
      planks,
      dirt 
    });
    
    // Record base
    this.recordBase(location);
    
    return true;
  }

  /**
   * Setup spawn point with bed
   */
  async setupSpawnPoint() {
    if (!this.baseManager) return false;
    
    const brain = this.memory.getBrain();
    
    if (brain.progress.milestones.spawn_point_set) {
      return true; // Already set
    }
    
    console.log('⭐ Setting up spawn point...');
    await this.baseManager.placeBedAndSleep();
    
    return true;
  }

  /**
   * Get comprehensive status including all managers
   */
  getComprehensiveStatus() {
    const baseStatus = this.getStatus();
    
    return {
      ...baseStatus,
      base: this.baseManager ? this.baseManager.getBaseStatus() : null,
      lighting: this.lightingManager ? this.lightingManager.getLightingStats() : null,
      storage: this.storageManager ? this.storageManager.getStorageStats() : null
    };
  }

  /**
   * Cleanup before shutdown
   */
  async shutdown() {
    await this.memory.shutdown();
  }
}
