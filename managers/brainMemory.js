// brainMemory.js - Persistent Memory System for Minecraft Bot
// This file manages the bot's persistent brain.json file

import fs from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

export class BrainMemory {
  constructor(botName = 'AIBot') {
    this.botName = botName;
    this.brainPath = path.join(process.cwd(), 'brain.json');
    this.backupPath = path.join(process.cwd(), 'brain_backups');
    this.brain = null;
    this.autoSaveInterval = null;
    this.version = '1.0.0';
    
    // Default brain structure
    this.defaultBrain = {
      metadata: {
        version: this.version,
        botName: this.botName,
        created: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
        totalPlaytime: 0,
        worldName: null
      },
      
      goals: {
        main: 'diamond_gear',
        current: null,
        subGoals: [],
        history: [],
        strategy: null
      },
      
      tasks: {
        queue: [],
        inProgress: null,
        completed: [],
        failed: [],
        nextTaskId: 1
      },
      
      progress: {
        milestones: {
          shelter_built: false,
          bed_placed: false,
          spawn_point_set: false,
          chest_storage_established: false,
          lighting_coverage_complete: false,
          wooden_tools_crafted: false,
          stone_tools_crafted: false,
          iron_tools_crafted: false,
          diamond_pickaxe_obtained: false,
          diamond_sword_crafted: false,
          diamond_armor_complete: false,
          nether_entered: false,
          blaze_rods_collected: false,
          ender_pearls_collected: false,
          eyes_of_ender_crafted: false,
          stronghold_located: false,
          end_portal_activated: false,
          ender_dragon_defeated: false
        },
        percentages: {
          wooden_age: 0,
          stone_age: 0,
          iron_age: 0,
          diamond_age: 0,
          nether_age: 0,
          end_age: 0
        },
        diamonds: 0,
        currentTool: 'hand',
        currentArmor: []
      },
      
      environment: {
        baseCoordinates: null,
        baseLayout: {},
        spawnPoint: null,
        knownLocations: [],
        knownDangerZones: [],
        exploredChunks: [],
        lastPosition: null
      },
      
      inventory: {
        current: {},
        capacity: 36,
        usedSlots: 0,
        lastUpdated: null
      },
      
      chests: {
        index: [],
        totalChests: 0,
        totalCapacity: 0,
        usedCapacity: 0
      },
      
      lighting: {
        torches: [],
        coverage: [],
        darkSpots: [],
        safeRadius: 0,
        lastScan: null
      },
      
      survival: {
        health: 20,
        food: 20,
        armor: 0,
        xp: 0,
        foodStock: 0,
        lastDeath: null,
        deathCount: 0,
        survivalTime: 0
      },
      
      reinforcementLearning: {
        skills: {},
        globalStats: {
          totalActions: 0,
          totalSuccesses: 0,
          totalFailures: 0,
          averageSuccessRate: 0
        }
      },
      
      sessions: {
        current: {
          startTime: new Date().toISOString(),
          endTime: null,
          duration: 0,
          achievements: []
        },
        history: []
      }
    };
  }

  // ========================================
  // CORE FILE OPERATIONS
  // ========================================

  /**
   * Load brain from disk or create new one
   */
  async loadBrain() {
    try {
      if (existsSync(this.brainPath)) {
        const data = await fs.readFile(this.brainPath, 'utf8');
        this.brain = JSON.parse(data);
        
        // Update last loaded timestamp
        this.brain.metadata.lastUpdated = new Date().toISOString();
        
        console.log('🧠 Brain loaded successfully from disk');
        console.log(`   📊 Diamonds: ${this.brain.progress.diamonds}`);
        console.log(`   🔧 Current Tool: ${this.brain.progress.currentTool}`);
        console.log(`   🎯 Main Goal: ${this.brain.goals.main}`);
        
        return this.brain;
      } else {
        console.log('🧠 No existing brain found, creating new brain...');
        this.brain = { ...this.defaultBrain };
        await this.saveBrain();
        return this.brain;
      }
    } catch (error) {
      console.error('❌ Error loading brain:', error.message);
      console.log('🔄 Attempting to restore from backup...');
      
      const restored = await this.restoreFromBackup();
      if (restored) {
        return this.brain;
      } else {
        console.log('⚠️ No backup available, creating fresh brain...');
        this.brain = { ...this.defaultBrain };
        await this.saveBrain();
        return this.brain;
      }
    }
  }

  /**
   * Save brain to disk with error handling
   */
  async saveBrain() {
    try {
      if (!this.brain) {
        console.warn('⚠️ No brain data to save');
        return false;
      }

      // Update metadata
      this.brain.metadata.lastUpdated = new Date().toISOString();
      
      // Create backup before saving
      await this.createBackup();
      
      // Save to disk
      const data = JSON.stringify(this.brain, null, 2);
      await fs.writeFile(this.brainPath, data, 'utf8');
      
      return true;
    } catch (error) {
      console.error('❌ Error saving brain:', error.message);
      return false;
    }
  }

  /**
   * Update specific section of brain
   */
  async updateBrain(section, data) {
    try {
      if (!this.brain) {
        await this.loadBrain();
      }

      if (this.brain[section]) {
        this.brain[section] = { ...this.brain[section], ...data };
        // Don't save immediately, wait for auto-save interval
        return true;
      } else {
        console.warn(`⚠️ Brain section "${section}" not found`);
        return false;
      }
    } catch (error) {
      console.error(`❌ Error updating brain section "${section}":`, error.message);
      return false;
    }
  }

  /**
   * Start auto-save interval
   */
  startAutoSave(intervalMs = 5000) {
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
    }

    this.autoSaveInterval = setInterval(async () => {
      await this.saveBrain();
    }, intervalMs);

    console.log(`💾 Auto-save enabled (every ${intervalMs / 1000}s)`);
  }

  /**
   * Stop auto-save interval
   */
  stopAutoSave() {
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = null;
      console.log('💾 Auto-save disabled');
    }
  }

  // ========================================
  // BACKUP SYSTEM
  // ========================================

  /**
   * Create backup of current brain
   */
  async createBackup() {
    try {
      // Ensure backup directory exists
      if (!existsSync(this.backupPath)) {
        await fs.mkdir(this.backupPath, { recursive: true });
      }

      // Create backup with timestamp
      const timestamp = new Date().toISOString().replace(/:/g, '-').split('.')[0];
      const backupFile = path.join(this.backupPath, `brain_${timestamp}.json`);
      
      const data = JSON.stringify(this.brain, null, 2);
      await fs.writeFile(backupFile, data, 'utf8');

      // Keep only last 3 backups
      await this.cleanOldBackups(3);
      
      return true;
    } catch (error) {
      console.error('❌ Error creating backup:', error.message);
      return false;
    }
  }

  /**
   * Restore from most recent backup
   */
  async restoreFromBackup() {
    try {
      if (!existsSync(this.backupPath)) {
        return false;
      }

      const files = await fs.readdir(this.backupPath);
      const backups = files
        .filter(f => f.startsWith('brain_') && f.endsWith('.json'))
        .sort()
        .reverse();

      if (backups.length === 0) {
        return false;
      }

      const latestBackup = path.join(this.backupPath, backups[0]);
      const data = await fs.readFile(latestBackup, 'utf8');
      this.brain = JSON.parse(data);

      console.log(`✅ Restored brain from backup: ${backups[0]}`);
      await this.saveBrain();
      
      return true;
    } catch (error) {
      console.error('❌ Error restoring from backup:', error.message);
      return false;
    }
  }

  /**
   * Clean old backups, keeping only the most recent N
   */
  async cleanOldBackups(keepCount = 3) {
    try {
      if (!existsSync(this.backupPath)) {
        return;
      }

      const files = await fs.readdir(this.backupPath);
      const backups = files
        .filter(f => f.startsWith('brain_') && f.endsWith('.json'))
        .sort()
        .reverse();

      // Delete old backups
      for (let i = keepCount; i < backups.length; i++) {
        const oldBackup = path.join(this.backupPath, backups[i]);
        await fs.unlink(oldBackup);
      }
    } catch (error) {
      console.error('❌ Error cleaning old backups:', error.message);
    }
  }

  // ========================================
  // GETTERS
  // ========================================

  getBrain() {
    return this.brain;
  }

  getSection(sectionName) {
    return this.brain ? this.brain[sectionName] : null;
  }

  getGoals() {
    return this.brain?.goals || null;
  }

  getTasks() {
    return this.brain?.tasks || null;
  }

  getProgress() {
    return this.brain?.progress || null;
  }

  getEnvironment() {
    return this.brain?.environment || null;
  }

  getInventory() {
    return this.brain?.inventory || null;
  }

  getChests() {
    return this.brain?.chests || null;
  }

  getLighting() {
    return this.brain?.lighting || null;
  }

  getSurvival() {
    return this.brain?.survival || null;
  }

  getLearning() {
    return this.brain?.reinforcementLearning || null;
  }

  // ========================================
  // CLEANUP
  // ========================================

  /**
   * Cleanup before shutdown
   */
  async shutdown() {
    console.log('🧠 Saving brain before shutdown...');
    this.stopAutoSave();
    await this.saveBrain();
    console.log('✅ Brain saved successfully');
  }
}
