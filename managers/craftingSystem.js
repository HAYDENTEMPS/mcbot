/**
 * CRAFTING SYSTEM
 * Handles all crafting operations including:
 * - Recipe lookups
 * - Crafting table usage
 * - Furnace operations
 * - Tool crafting
 * - Dependency resolution
 */

import minecraftData from 'minecraft-data';

export class CraftingSystem {
  constructor(bot) {
    this.bot = bot;
    this.mcData = minecraftData(bot.version);
    this.craftingTable = null;
    this.furnace = null;
  }

  /**
   * Craft an item by name
   */
  async craftItem(itemName, count = 1) {
    console.log(`🔨 Attempting to craft ${count}x ${itemName}`);

    try {
      // Handle planks specially - use oak_planks as default
      let actualItemName = itemName;
      if (itemName === 'planks') {
        actualItemName = 'oak_planks';
      } else if (itemName === 'log') {
        actualItemName = 'oak_log';
      }
      
      const recipe = this.getRecipe(itemName);
      
      if (!recipe) {
        console.log(`❌ No recipe found for ${itemName}`);
        return false;
      }

      // Check if we need a crafting table
      if (recipe.requiresTable && !this.hasNearbyTable()) {
        console.log('   📋 Need crafting table first');
        const hasTable = await this.getCraftingTable();
        if (!hasTable) {
          return false;
        }
      }

      // Check if we have materials
      if (!this.hasMaterials(recipe)) {
        console.log(`   ❌ Missing materials for ${itemName}`);
        return false;
      }

      // Find crafting table if needed
      if (recipe.requiresTable) {
        const table = this.findNearbyTable();
        if (!table) {
          console.log('   ❌ No crafting table nearby');
          return false;
        }
        this.craftingTable = table;
      }

      // Perform crafting
      const item = this.mcData.itemsByName[actualItemName];
      
      if (!item) {
        console.log(`   ❌ Item "${actualItemName}" not found in game data`);
        console.log(`   📝 Available items: ${Object.keys(this.mcData.itemsByName).filter(n => n.includes(itemName.split('_')[0])).join(', ')}`);
        return false;
      }
      
      const craftingRecipe = this.bot.recipesFor(item.id, null, 1, this.craftingTable)[0];

      if (!craftingRecipe) {
        console.log(`   ❌ Cannot craft ${actualItemName} with current setup`);
        return false;
      }

      await this.bot.craft(craftingRecipe, count, this.craftingTable);
      console.log(`   ✅ Crafted ${count}x ${actualItemName}`);
      return true;

    } catch (error) {
      console.error(`   ❌ Crafting failed: ${error.message}`);
      console.error(`   📚 Stack:`, error.stack);
      return false;
    }
  }

  /**
   * Smelt an item in a furnace
   */
  async smeltItem(inputItem, count = 1) {
    console.log(`🔥 Attempting to smelt ${count}x ${inputItem}`);

    const smeltingRecipes = {
      'iron_ore': 'iron_ingot',
      'gold_ore': 'gold_ingot',
      'cobblestone': 'stone',
      'raw_beef': 'cooked_beef',
      'raw_porkchop': 'cooked_porkchop',
      'raw_chicken': 'cooked_chicken',
      'raw_mutton': 'cooked_mutton',
      'potato': 'baked_potato',
      'sand': 'glass'
    };

    const output = smeltingRecipes[inputItem];
    
    if (!output) {
      console.log(`   ❌ ${inputItem} cannot be smelted`);
      return false;
    }

    // Check if we have a furnace
    if (!this.hasNearbyFurnace()) {
      console.log('   🔥 Need furnace first');
      const hasFurnace = await this.getFurnace();
      if (!hasFurnace) {
        return false;
      }
    }

    // TODO: Implement furnace interaction
    // This requires placing items in furnace and waiting
    console.log(`   ℹ️ Smelting ${inputItem} → ${output} (not yet implemented)`);
    
    return false;
  }

  /**
   * Get recipe for an item
   */
  getRecipe(itemName) {
    const recipes = {
      // Tools
      'wooden_pickaxe': {
        materials: { 'planks': 3, 'stick': 2 },
        requiresTable: true
      },
      'wooden_axe': {
        materials: { 'planks': 3, 'stick': 2 },
        requiresTable: true
      },
      'wooden_sword': {
        materials: { 'planks': 2, 'stick': 1 },
        requiresTable: true
      },
      'stone_pickaxe': {
        materials: { 'cobblestone': 3, 'stick': 2 },
        requiresTable: true
      },
      'stone_axe': {
        materials: { 'cobblestone': 3, 'stick': 2 },
        requiresTable: true
      },
      'stone_sword': {
        materials: { 'cobblestone': 2, 'stick': 1 },
        requiresTable: true
      },
      'iron_pickaxe': {
        materials: { 'iron_ingot': 3, 'stick': 2 },
        requiresTable: true
      },
      'iron_axe': {
        materials: { 'iron_ingot': 3, 'stick': 2 },
        requiresTable: true
      },
      'iron_sword': {
        materials: { 'iron_ingot': 2, 'stick': 1 },
        requiresTable: true
      },
      'diamond_pickaxe': {
        materials: { 'diamond': 3, 'stick': 2 },
        requiresTable: true
      },
      'diamond_axe': {
        materials: { 'diamond': 3, 'stick': 2 },
        requiresTable: true
      },
      'diamond_sword': {
        materials: { 'diamond': 2, 'stick': 1 },
        requiresTable: true
      },

      // Armor
      'diamond_helmet': {
        materials: { 'diamond': 5 },
        requiresTable: true
      },
      'diamond_chestplate': {
        materials: { 'diamond': 8 },
        requiresTable: true
      },
      'diamond_leggings': {
        materials: { 'diamond': 7 },
        requiresTable: true
      },
      'diamond_boots': {
        materials: { 'diamond': 4 },
        requiresTable: true
      },

      // Basic items
      'crafting_table': {
        materials: { 'planks': 4 },
        requiresTable: false
      },
      'stick': {
        materials: { 'planks': 2 },
        requiresTable: false
      },
      'planks': {
        materials: { 'log': 1 },
        requiresTable: false
      },
      'furnace': {
        materials: { 'cobblestone': 8 },
        requiresTable: true
      },
      'bed': {
        materials: { 'wool': 3, 'planks': 3 },
        requiresTable: true
      },
      'chest': {
        materials: { 'planks': 8 },
        requiresTable: true
      },
      'torch': {
        materials: { 'coal': 1, 'stick': 1 },
        requiresTable: false
      }
    };

    return recipes[itemName] || null;
  }

  /**
   * Check if we have all materials for a recipe
   */
  hasMaterials(recipe) {
    for (const [material, count] of Object.entries(recipe.materials)) {
      const hasCount = this.countItem(material);
      if (hasCount < count) {
        console.log(`   ⚠️ Need ${count}x ${material}, have ${hasCount}`);
        return false;
      }
    }
    return true;
  }

  /**
   * Get materials needed for an item
   */
  getMissingMaterials(itemName) {
    const recipe = this.getRecipe(itemName);
    if (!recipe) return [];

    const missing = [];
    
    for (const [material, count] of Object.entries(recipe.materials)) {
      const hasCount = this.countItem(material);
      if (hasCount < count) {
        missing.push({
          item: material,
          needed: count,
          have: hasCount,
          missing: count - hasCount
        });
      }
    }

    return missing;
  }

  /**
   * Get or create a crafting table
   */
  async getCraftingTable() {
    // Check if we have one in inventory
    if (this.hasItem('crafting_table')) {
      console.log('   ✅ Have crafting table in inventory');
      return await this.placeCraftingTable();
    }

    // Try to craft one
    console.log('   📋 Crafting a crafting table...');
    
    // Need 4 planks
    if (this.countItem('planks') < 4) {
      // Need to make planks from logs
      if (this.countItem('log') > 0 || this.countItem('oak_log') > 0) {
        await this.craftItem('planks', 4);
      } else {
        console.log('   ❌ Need wood to make crafting table');
        return false;
      }
    }

    const success = await this.craftItem('crafting_table', 1);
    
    if (success) {
      return await this.placeCraftingTable();
    }

    return false;
  }

  /**
   * Place a crafting table
   */
  async placeCraftingTable() {
    try {
      const tableItem = this.bot.inventory.items().find(item => 
        item.name === 'crafting_table'
      );

      if (!tableItem) {
        console.log('   ❌ No crafting table in inventory');
        return false;
      }

      console.log('   📦 Placing crafting table...');
      
      // Stop all movement first
      this.bot.clearControlStates();
      this.bot.pathfinder.setGoal(null);
      
      // Wait a moment for movement to stop
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Find a spot to place it - right next to the bot
      const pos = this.bot.entity.position.floored();
      const placePos = pos.offset(1, 0, 0);
      
      // Check if there's a solid block below
      const below = this.bot.blockAt(placePos.offset(0, -1, 0));
      
      if (!below || below.name === 'air') {
        console.log('   ❌ No solid block to place on');
        return false;
      }
      
      // Equip the crafting table
      await this.bot.equip(tableItem, 'hand');
      
      // Wait a moment after equipping
      await new Promise(resolve => setTimeout(resolve, 200));
      
      // Place it on top of the block below
      const faceVector = new below.position.constructor(0, 1, 0);
      await this.bot.placeBlock(below, faceVector);
      
      // Wait for placement
      await new Promise(resolve => setTimeout(resolve, 300));
      
      this.craftingTable = this.bot.blockAt(placePos);
      
      if (this.craftingTable && this.craftingTable.name === 'crafting_table') {
        console.log('   ✅ Placed crafting table');
        return true;
      } else {
        console.log('   ⚠️  Crafting table placement unclear');
        return false;
      }

    } catch (error) {
      console.error('   ❌ Failed to place crafting table:', error.message);
      return false;
    }
  }

  /**
   * Find nearby crafting table
   */
  findNearbyTable() {
    try {
      const blocks = this.bot.findBlocks({
        matching: (block) => block.name === 'crafting_table',
        maxDistance: 16,
        count: 1
      });

      if (blocks.length > 0) {
        return this.bot.blockAt(blocks[0]);
      }
    } catch (error) {
      // Not found
    }

    return null;
  }

  /**
   * Check if crafting table is nearby
   */
  hasNearbyTable() {
    return this.findNearbyTable() !== null;
  }

  /**
   * Find nearby furnace
   */
  findNearbyFurnace() {
    try {
      const blocks = this.bot.findBlocks({
        matching: (block) => block.name === 'furnace',
        maxDistance: 16,
        count: 1
      });

      if (blocks.length > 0) {
        return this.bot.blockAt(blocks[0]);
      }
    } catch (error) {
      // Not found
    }

    return null;
  }

  /**
   * Check if furnace is nearby
   */
  hasNearbyFurnace() {
    return this.findNearbyFurnace() !== null;
  }

  /**
   * Get or create a furnace
   */
  async getFurnace() {
    // Check if we have one in inventory
    if (this.hasItem('furnace')) {
      console.log('   ✅ Have furnace in inventory');
      return await this.placeFurnace();
    }

    // Try to craft one (needs 8 cobblestone)
    console.log('   🔥 Crafting a furnace...');
    
    if (this.countItem('cobblestone') < 8) {
      console.log('   ❌ Need 8 cobblestone to make furnace');
      return false;
    }

    const success = await this.craftItem('furnace', 1);
    
    if (success) {
      return await this.placeFurnace();
    }

    return false;
  }

  /**
   * Place a furnace
   */
  async placeFurnace() {
    try {
      const furnaceItem = this.bot.inventory.items().find(item => 
        item.name === 'furnace'
      );

      if (!furnaceItem) {
        return false;
      }

      const pos = this.bot.entity.position;
      const placePos = pos.offset(1, 0, 1);
      const block = this.bot.blockAt(placePos);

      if (block && block.name === 'air') {
        const below = this.bot.blockAt(placePos.offset(0, -1, 0));
        
        if (below && below.name !== 'air') {
          await this.bot.equip(furnaceItem, 'hand');
          const faceVector = new below.constructor(0, 1, 0);
          await this.bot.placeBlock(below, faceVector);
          
          this.furnace = this.bot.blockAt(placePos);
          console.log('   ✅ Placed furnace');
          return true;
        }
      }

      return false;

    } catch (error) {
      console.error('   ❌ Failed to place furnace:', error.message);
      return false;
    }
  }

  /**
   * Helper: Count items
   */
  countItem(itemName) {
    return this.bot.inventory.items()
      .filter(item => {
        // Handle variations like oak_log, birch_log, etc.
        if (itemName === 'log') {
          return item.name.includes('log');
        }
        if (itemName === 'planks') {
          return item.name.includes('planks');
        }
        return item.name === itemName || item.name.includes(itemName);
      })
      .reduce((sum, item) => sum + item.count, 0);
  }

  /**
   * Helper: Check if we have an item
   */
  hasItem(itemName) {
    return this.bot.inventory.items().some(item => {
      if (itemName === 'log') {
        return item.name.includes('log');
      }
      if (itemName === 'planks') {
        return item.name.includes('planks');
      }
      return item.name === itemName || item.name.includes(itemName);
    });
  }

  /**
   * Get crafting dependencies (what you need to craft this)
   */
  getDependencies(itemName) {
    const deps = [];
    const recipe = this.getRecipe(itemName);
    
    if (!recipe) {
      return deps;
    }

    // Add materials
    for (const material of Object.keys(recipe.materials)) {
      deps.push(material);
      
      // Recursively get dependencies of materials
      const subDeps = this.getDependencies(material);
      deps.push(...subDeps);
    }

    // Add crafting table if needed
    if (recipe.requiresTable && !this.hasNearbyTable()) {
      deps.push('crafting_table');
    }

    return [...new Set(deps)]; // Remove duplicates
  }

  /**
   * Get full crafting plan for an item
   */
  getCraftingPlan(itemName) {
    const plan = [];
    const recipe = this.getRecipe(itemName);
    
    if (!recipe) {
      return plan;
    }

    // Step 1: Get crafting table if needed
    if (recipe.requiresTable && !this.hasNearbyTable() && !this.hasItem('crafting_table')) {
      plan.push({
        step: 'craft',
        item: 'crafting_table',
        materials: { planks: 4 }
      });
    }

    // Step 2: Get materials
    for (const [material, count] of Object.entries(recipe.materials)) {
      const have = this.countItem(material);
      const need = count - have;
      
      if (need > 0) {
        // Check if material needs crafting
        const materialRecipe = this.getRecipe(material);
        if (materialRecipe) {
          plan.push({
            step: 'craft',
            item: material,
            count: need
          });
        } else {
          plan.push({
            step: 'gather',
            item: material,
            count: need
          });
        }
      }
    }

    // Step 3: Craft the item
    plan.push({
      step: 'craft',
      item: itemName,
      count: 1
    });

    return plan;
  }
}
