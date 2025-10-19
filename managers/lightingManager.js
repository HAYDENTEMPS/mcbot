// lightingManager.js - Lighting and Mob Prevention System

export class LightingManager {
  constructor(bot, brainMemory) {
    this.bot = bot;
    this.memory = brainMemory;
    this.optimalTorchSpacing = 12; // Torches every 12 blocks for full coverage
    this.safeLightLevel = 8; // Mobs spawn at light level < 8
  }

  /**
   * Get light level at a position
   */
  getLightLevel(position) {
    const block = this.bot.blockAt(position);
    return block ? block.light : 0;
  }

  /**
   * Check if a position is safe from mob spawns
   */
  isSafeFromMobs(position) {
    return this.getLightLevel(position) >= this.safeLightLevel;
  }

  /**
   * Scan area for dark spots
   */
  scanForDarkSpots(center, radius = 20) {
    const darkSpots = [];
    
    console.log(`🔍 Scanning ${radius * 2}x${radius * 2} area for dark spots...`);
    
    for (let x = center.x - radius; x <= center.x + radius; x += 4) {
      for (let z = center.z - radius; z <= center.z + radius; z += 4) {
        for (let y = center.y - 2; y <= center.y + 2; y++) {
          const pos = { x, y, z };
          const block = this.bot.blockAt(pos);
          
          if (!block || block.name === 'air') continue;
          
          const lightLevel = this.getLightLevel(pos);
          
          if (lightLevel < this.safeLightLevel) {
            darkSpots.push({
              position: pos,
              lightLevel,
              priority: this.safeLightLevel - lightLevel // Lower light = higher priority
            });
          }
        }
      }
    }
    
    // Sort by priority (darkest spots first)
    darkSpots.sort((a, b) => b.priority - a.priority);
    
    console.log(`   Found ${darkSpots.length} dark spots`);
    return darkSpots;
  }

  /**
   * Calculate optimal torch positions for an area
   */
  calculateTorchPositions(center, radius = 20) {
    const torchPositions = [];
    
    // Place torches in a grid pattern
    for (let x = center.x - radius; x <= center.x + radius; x += this.optimalTorchSpacing) {
      for (let z = center.z - radius; z <= center.z + radius; z += this.optimalTorchSpacing) {
        // Find ground level
        let groundY = center.y;
        for (let y = center.y + 5; y >= center.y - 5; y--) {
          const block = this.bot.blockAt({ x, y, z });
          if (block && block.name !== 'air') {
            groundY = y + 1;
            break;
          }
        }
        
        torchPositions.push({ x, y: groundY, z });
      }
    }
    
    console.log(`📊 Calculated ${torchPositions.length} optimal torch positions`);
    return torchPositions;
  }

  /**
   * Place a torch at a position
   */
  async placeTorch(position) {
    // Check if bot has torches
    const torch = this.bot.inventory.items().find(item => 
      item.name === 'torch' || item.name === 'soul_torch'
    );
    
    if (!torch) {
      console.log('⚠️ No torches in inventory');
      return false;
    }
    
    try {
      console.log(`💡 Placing torch at (${position.x}, ${position.y}, ${position.z})...`);
      
      // Find block to place torch on
      const groundBlock = this.bot.blockAt({ 
        x: position.x, 
        y: position.y - 1, 
        z: position.z 
      });
      
      if (!groundBlock || groundBlock.name === 'air') {
        console.log('   ⚠️ No solid block to place torch on');
        return false;
      }
      
      // Equip torch
      await this.bot.equip(torch, 'hand');
      
      // Place torch
      await this.bot.placeBlock(groundBlock, { x: 0, y: 1, z: 0 });
      
      // Record torch placement
      const brain = this.memory.getBrain();
      brain.lighting.torches.push({
        position,
        placedAt: new Date().toISOString()
      });
      
      console.log('   ✅ Torch placed!');
      return true;
      
    } catch (error) {
      console.error(`   ❌ Failed to place torch: ${error.message}`);
      return false;
    }
  }

  /**
   * Light up base area
   */
  async lightUpBase(radius = 20) {
    const brain = this.memory.getBrain();
    const baseCoords = brain.environment.baseCoordinates;
    
    if (!baseCoords) {
      console.log('⚠️ No base coordinates set');
      return false;
    }
    
    console.log(`💡 Lighting up base area (${radius * 2}x${radius * 2})...`);
    
    // Calculate torch positions
    const torchPositions = this.calculateTorchPositions(baseCoords, radius);
    
    // Check which positions still need torches
    const existingTorches = brain.lighting.torches.map(t => t.position);
    const neededPositions = torchPositions.filter(pos => {
      return !existingTorches.some(existing => 
        existing.x === pos.x && existing.y === pos.y && existing.z === pos.z
      );
    });
    
    if (neededPositions.length === 0) {
      console.log('✅ Base already fully lit!');
      brain.progress.milestones.lighting_coverage_complete = true;
      return true;
    }
    
    console.log(`   Need to place ${neededPositions.length} torches`);
    
    // Place torches at needed positions
    let placed = 0;
    for (const pos of neededPositions) {
      const success = await this.placeTorch(pos);
      if (success) {
        placed++;
        
        // Don't place all at once, save progress
        if (placed >= 5) {
          console.log(`   Placed ${placed} torches, continuing next cycle...`);
          break;
        }
      }
    }
    
    // Update lighting coverage
    brain.lighting.coverage.push({
      center: baseCoords,
      radius,
      completedAt: new Date().toISOString()
    });
    
    brain.lighting.safeRadius = radius;
    brain.lighting.lastScan = new Date().toISOString();
    
    if (placed > 0 && neededPositions.length - placed === 0) {
      brain.progress.milestones.lighting_coverage_complete = true;
      console.log('✅ Base lighting complete!');
    }
    
    return true;
  }

  /**
   * Scan and light dark spots around base
   */
  async scanAndLightDarkSpots() {
    const brain = this.memory.getBrain();
    const baseCoords = brain.environment.baseCoordinates;
    
    if (!baseCoords) {
      return false;
    }
    
    console.log('🔍 Scanning for dark spots...');
    
    const darkSpots = this.scanForDarkSpots(baseCoords, 20);
    
    if (darkSpots.length === 0) {
      console.log('✅ No dark spots found!');
      return true;
    }
    
    // Store dark spots in brain
    brain.lighting.darkSpots = darkSpots.slice(0, 10); // Keep top 10
    
    console.log(`⚠️ Found ${darkSpots.length} dark spots`);
    
    // Try to light the darkest spots
    for (let i = 0; i < Math.min(5, darkSpots.length); i++) {
      const spot = darkSpots[i];
      console.log(`   Lighting spot ${i + 1}/${Math.min(5, darkSpots.length)} (light level: ${spot.lightLevel})...`);
      await this.placeTorch(spot.position);
    }
    
    return true;
  }

  /**
   * Create perimeter lighting around base
   */
  async createPerimeterLighting(radius = 25) {
    const brain = this.memory.getBrain();
    const baseCoords = brain.environment.baseCoordinates;
    
    if (!baseCoords) {
      console.log('⚠️ No base coordinates set');
      return false;
    }
    
    console.log(`🔆 Creating perimeter lighting (${radius} block radius)...`);
    
    // Place torches around perimeter in a circle
    const torchesNeeded = Math.ceil((2 * Math.PI * radius) / this.optimalTorchSpacing);
    
    for (let i = 0; i < torchesNeeded; i++) {
      const angle = (i / torchesNeeded) * Math.PI * 2;
      const x = Math.floor(baseCoords.x + Math.cos(angle) * radius);
      const z = Math.floor(baseCoords.z + Math.sin(angle) * radius);
      
      // Find ground level
      let y = baseCoords.y;
      for (let checkY = baseCoords.y + 5; checkY >= baseCoords.y - 5; checkY--) {
        const block = this.bot.blockAt({ x, y: checkY, z });
        if (block && block.name !== 'air') {
          y = checkY + 1;
          break;
        }
      }
      
      await this.placeTorch({ x, y, z });
      
      // Limit per cycle
      if (i >= 10) {
        console.log(`   Placed ${i + 1} perimeter torches, continuing next cycle...`);
        break;
      }
    }
    
    console.log('✅ Perimeter lighting placed!');
    return true;
  }

  /**
   * Check if torch crafting is needed
   */
  needsTorches() {
    const torchCount = this.bot.inventory.count(
      this.bot.registry.itemsByName.torch?.id
    ) || 0;
    
    return torchCount < 10;
  }

  /**
   * Get lighting statistics
   */
  getLightingStats() {
    const brain = this.memory.getBrain();
    
    return {
      torchesPlaced: brain.lighting.torches.length,
      darkSpotsKnown: brain.lighting.darkSpots.length,
      safeRadius: brain.lighting.safeRadius,
      coverageAreas: brain.lighting.coverage.length,
      lastScan: brain.lighting.lastScan,
      lightingComplete: brain.progress.milestones.lighting_coverage_complete
    };
  }

  /**
   * Maintain lighting (periodic check and repair)
   */
  async maintainLighting() {
    console.log('🔧 Maintaining base lighting...');
    
    // Scan for new dark spots
    await this.scanAndLightDarkSpots();
    
    // Check if torches need replacing (destroyed by mobs, etc.)
    // This would require checking if torches still exist
    
    console.log('✅ Lighting maintenance complete!');
  }
}
