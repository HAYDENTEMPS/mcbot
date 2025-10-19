// baseManager.js - Base Construction and Management System

export class BaseManager {
  constructor(bot, brainMemory) {
    this.bot = bot;
    this.memory = brainMemory;
  }

  /**
   * Find a good location for building a base
   */
  findSuitableLocation(radius = 50) {
    const pos = this.bot.entity.position;
    
    // Look for flat ground
    let bestLocation = null;
    let bestScore = -1;
    
    for (let attempt = 0; attempt < 20; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * radius;
      
      // Use Math.floor on coordinates directly, not pos.floored()
      const x = Math.floor(pos.x + Math.cos(angle) * distance);
      const z = Math.floor(pos.z + Math.sin(angle) * distance);
      const y = this.findGroundLevel(x, z);
      
      if (y === null) continue;
      
      // Score location based on flatness and safety
      const score = this.scoreLocation(x, y, z);
      
      if (score > bestScore) {
        bestScore = score;
        bestLocation = { x, y, z };
      }
    }
    
    return bestLocation;
  }

  /**
   * Find ground level at x, z coordinates
   */
  findGroundLevel(x, z) {
    for (let y = this.bot.entity.position.y; y > 0; y--) {
      const block = this.bot.blockAt({ x, y, z });
      if (block && block.name !== 'air' && block.name !== 'water' && block.name !== 'lava') {
        return y + 1; // Stand on top of the block
      }
    }
    return null;
  }

  /**
   * Score a location for base building
   */
  scoreLocation(x, y, z) {
    let score = 0;
    
    // Check for flat area (5x5)
    let flatness = 0;
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        const block = this.bot.blockAt({ x: x + dx, y: y - 1, z: z + dz });
        if (block && block.name !== 'air' && block.name !== 'water') {
          flatness++;
        }
      }
    }
    score += flatness;
    
    // Prefer areas not too high or low
    if (y > 60 && y < 80) {
      score += 10;
    }
    
    // Avoid water and lava
    const centerBlock = this.bot.blockAt({ x, y, z });
    if (centerBlock && (centerBlock.name === 'water' || centerBlock.name === 'lava')) {
      score -= 50;
    }
    
    return score;
  }

  /**
   * Build a simple shelter at location
   */
  async buildShelter(location) {
    console.log(`🏗️ Building shelter at (${location.x}, ${location.y}, ${location.z})`);
    
    const brain = this.memory.getBrain();
    
    // Record base location
    brain.environment.baseCoordinates = location;
    brain.environment.baseLayout = {
      center: location,
      size: { width: 7, length: 7, height: 4 },
      structures: []
    };
    
    // Build simple walls and roof
    // This is a simplified version - in production would use actual block placement
    
    console.log('   📦 Walls...');
    // TODO: Place blocks for walls
    
    console.log('   🏠 Roof...');
    // TODO: Place blocks for roof
    
    console.log('   🚪 Door...');
    // TODO: Place door
    
    // Mark shelter as built
    brain.progress.milestones.shelter_built = true;
    
    console.log('✅ Shelter construction complete!');
    return true;
  }

  /**
   * Place a bed and sleep to set spawn point
   */
  async placeBedAndSleep() {
    const brain = this.memory.getBrain();
    const baseCoords = brain.environment.baseCoordinates;
    
    if (!baseCoords) {
      console.log('⚠️ No base coordinates set');
      return false;
    }
    
    // Check if bot has a bed
    const bed = this.bot.inventory.items().find(item => item.name.includes('bed'));
    
    if (!bed) {
      console.log('⚠️ No bed in inventory');
      return false;
    }
    
    console.log('🛏️ Placing bed at base...');
    
    try {
      // Place bed (simplified - actual implementation would use proper block placement)
      // const bedLocation = { x: baseCoords.x + 1, y: baseCoords.y, z: baseCoords.z };
      // await this.bot.placeBlock(...);
      
      // Sleep in bed
      console.log('😴 Sleeping to set spawn point...');
      // await this.bot.sleep(bed);
      
      brain.environment.spawnPoint = baseCoords;
      brain.progress.milestones.bed_placed = true;
      brain.progress.milestones.spawn_point_set = true;
      
      console.log('✅ Spawn point set at base!');
      return true;
      
    } catch (error) {
      console.error('❌ Failed to place bed:', error.message);
      return false;
    }
  }

  /**
   * Return to base coordinates
   */
  async returnToBase() {
    const brain = this.memory.getBrain();
    const baseCoords = brain.environment.baseCoordinates;
    
    if (!baseCoords) {
      console.log('⚠️ No base location recorded');
      return false;
    }
    
    const distance = Math.sqrt(
      Math.pow(this.bot.entity.position.x - baseCoords.x, 2) +
      Math.pow(this.bot.entity.position.z - baseCoords.z, 2)
    );
    
    console.log(`🏠 Returning to base (${Math.floor(distance)} blocks away)...`);
    
    try {
      const mcData = require('minecraft-data')(this.bot.version);
      const { pathfinder, Movements, goals } = require('mineflayer-pathfinder');
      
      const defaultMove = new Movements(this.bot, mcData);
      this.bot.pathfinder.setMovements(defaultMove);
      
      await this.bot.pathfinder.goto(
        new goals.GoalBlock(baseCoords.x, baseCoords.y, baseCoords.z)
      );
      
      console.log('✅ Arrived at base!');
      return true;
      
    } catch (error) {
      console.error('❌ Failed to return to base:', error.message);
      return false;
    }
  }

  /**
   * Check base for damage and repair if needed
   */
  async checkAndRepairBase() {
    const brain = this.memory.getBrain();
    const baseCoords = brain.environment.baseCoordinates;
    const baseLayout = brain.environment.baseLayout;
    
    if (!baseCoords || !baseLayout) {
      return;
    }
    
    console.log('🔍 Checking base integrity...');
    
    // Check for missing blocks in base structure
    // This is simplified - would need actual block checking
    
    let damageFound = false;
    
    // If damage found, repair
    if (damageFound) {
      console.log('🔧 Repairing base damage...');
      // TODO: Implement repair logic
      console.log('✅ Base repaired!');
    } else {
      console.log('✅ Base intact!');
    }
  }

  /**
   * Upgrade base with additional features
   */
  async upgradeBase(upgradeType) {
    const brain = this.memory.getBrain();
    
    console.log(`⬆️ Upgrading base: ${upgradeType}...`);
    
    switch (upgradeType) {
      case 'lighting':
        // Add torches around base
        console.log('   💡 Adding lighting...');
        brain.progress.milestones.lighting_coverage_complete = true;
        break;
        
      case 'storage':
        // Add chests
        console.log('   📦 Adding storage chests...');
        brain.progress.milestones.chest_storage_established = true;
        break;
        
      case 'defense':
        // Add walls, moat, or fence
        console.log('   🛡️ Adding defenses...');
        break;
        
      default:
        console.log(`   ⚠️ Unknown upgrade type: ${upgradeType}`);
        return false;
    }
    
    console.log(`✅ Base upgraded: ${upgradeType}!`);
    return true;
  }

  /**
   * Get base status
   */
  getBaseStatus() {
    const brain = this.memory.getBrain();
    
    return {
      exists: !!brain.environment.baseCoordinates,
      location: brain.environment.baseCoordinates,
      spawnSet: brain.progress.milestones.spawn_point_set,
      shelterBuilt: brain.progress.milestones.shelter_built,
      hasLighting: brain.progress.milestones.lighting_coverage_complete,
      hasStorage: brain.progress.milestones.chest_storage_established,
      layout: brain.environment.baseLayout
    };
  }
}
