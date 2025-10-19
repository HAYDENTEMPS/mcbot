// storageManager.js - Chest and Inventory Storage System

export class StorageManager {
  constructor(bot, brainMemory) {
    this.bot = bot;
    this.memory = brainMemory;
    this.chestCapacity = 27; // Standard chest size
  }

  /**
   * Categorize an item
   */
  categorizeItem(itemName) {
    // Weapons
    if (itemName.includes('sword') || itemName.includes('bow') || itemName.includes('trident')) {
      return 'weapons';
    }
    
    // Tools
    if (itemName.includes('pickaxe') || itemName.includes('axe') || 
        itemName.includes('shovel') || itemName.includes('hoe')) {
      return 'tools';
    }
    
    // Armor
    if (itemName.includes('helmet') || itemName.includes('chestplate') || 
        itemName.includes('leggings') || itemName.includes('boots')) {
      return 'armor';
    }
    
    // Food
    if (itemName.includes('beef') || itemName.includes('pork') || itemName.includes('chicken') ||
        itemName.includes('mutton') || itemName.includes('bread') || itemName.includes('apple') ||
        itemName.includes('carrot') || itemName.includes('potato') || itemName.includes('fish')) {
      return 'food';
    }
    
    // Ores and ingots
    if (itemName.includes('ore') || itemName.includes('ingot') || itemName.includes('diamond') ||
        itemName.includes('emerald') || itemName.includes('coal') || itemName.includes('gold')) {
      return 'ores';
    }
    
    // Building materials
    if (itemName.includes('stone') || itemName.includes('cobblestone') || itemName.includes('planks') ||
        itemName.includes('log') || itemName.includes('wood') || itemName.includes('dirt') ||
        itemName.includes('sand') || itemName.includes('gravel')) {
      return 'materials';
    }
    
    // Misc
    return 'misc';
  }

  /**
   * Place a new chest
   */
  async placeChest(position, category = 'misc') {
    // Check if bot has a chest
    const chest = this.bot.inventory.items().find(item => 
      item.name === 'chest' || item.name === 'trapped_chest'
    );
    
    if (!chest) {
      console.log('⚠️ No chest in inventory');
      return false;
    }
    
    try {
      console.log(`📦 Placing ${category} chest at (${position.x}, ${position.y}, ${position.z})...`);
      
      // Find block to place chest on
      const groundBlock = this.bot.blockAt({
        x: position.x,
        y: position.y - 1,
        z: position.z
      });
      
      if (!groundBlock || groundBlock.name === 'air') {
        console.log('   ⚠️ No solid block to place chest on');
        return false;
      }
      
      // Equip chest
      await this.bot.equip(chest, 'hand');
      
      // Place chest
      await this.bot.placeBlock(groundBlock, { x: 0, y: 1, z: 0 });
      
      // Add to chest index
      const brain = this.memory.getBrain();
      const chestId = `chest_${brain.chests.totalChests + 1}`;
      
      brain.chests.index.push({
        id: chestId,
        position,
        category,
        capacity: this.chestCapacity,
        used: 0,
        contents: {},
        placedAt: new Date().toISOString()
      });
      
      brain.chests.totalChests++;
      brain.chests.totalCapacity += this.chestCapacity;
      
      if (brain.chests.totalChests === 1) {
        brain.progress.milestones.chest_storage_established = true;
      }
      
      console.log(`   ✅ Chest placed! (ID: ${chestId}, Category: ${category})`);
      return true;
      
    } catch (error) {
      console.error(`   ❌ Failed to place chest: ${error.message}`);
      return false;
    }
  }

  /**
   * Find chest by category
   */
  findChestByCategory(category) {
    const brain = this.memory.getBrain();
    
    // Find chest with matching category and available space
    const availableChest = brain.chests.index.find(chest => 
      chest.category === category && chest.used < chest.capacity
    );
    
    if (availableChest) {
      return availableChest;
    }
    
    // No available chest, look for any chest with space
    const anyChest = brain.chests.index.find(chest => 
      chest.used < chest.capacity
    );
    
    return anyChest;
  }

  /**
   * Find chest containing an item
   */
  findChestWithItem(itemName) {
    const brain = this.memory.getBrain();
    
    for (const chest of brain.chests.index) {
      if (chest.contents[itemName] && chest.contents[itemName] > 0) {
        return chest;
      }
    }
    
    return null;
  }

  /**
   * Deposit item into appropriate chest
   */
  async depositItem(itemName, quantity) {
    const category = this.categorizeItem(itemName);
    const chest = this.findChestByCategory(category);
    
    if (!chest) {
      console.log(`⚠️ No chest available for ${category}`);
      
      // Need to place new chest
      const brain = this.memory.getBrain();
      const baseCoords = brain.environment.baseCoordinates;
      
      if (!baseCoords) {
        console.log('⚠️ No base coordinates');
        return false;
      }
      
      // Place new chest near base
      const newChestPos = {
        x: baseCoords.x + brain.chests.totalChests + 2,
        y: baseCoords.y,
        z: baseCoords.z
      };
      
      await this.placeChest(newChestPos, category);
      return this.depositItem(itemName, quantity); // Retry
    }
    
    console.log(`📥 Depositing ${quantity}x ${itemName} into ${chest.id}...`);
    
    try {
      // Navigate to chest
      const mcData = require('minecraft-data')(this.bot.version);
      const { pathfinder, Movements, goals } = require('mineflayer-pathfinder');
      
      const defaultMove = new Movements(this.bot, mcData);
      this.bot.pathfinder.setMovements(defaultMove);
      
      await this.bot.pathfinder.goto(
        new goals.GoalBlock(chest.position.x, chest.position.y, chest.position.z)
      );
      
      // Open chest
      const chestBlock = this.bot.blockAt(chest.position);
      const chestWindow = await this.bot.openContainer(chestBlock);
      
      // Find item in inventory
      const item = this.bot.inventory.items().find(i => i.name === itemName);
      
      if (!item) {
        console.log(`   ⚠️ ${itemName} not in inventory`);
        chestWindow.close();
        return false;
      }
      
      // Deposit items
      const amountToDeposit = Math.min(quantity, item.count);
      await chestWindow.deposit(item.type, null, amountToDeposit);
      
      // Update chest contents in brain
      chest.contents[itemName] = (chest.contents[itemName] || 0) + amountToDeposit;
      chest.used = Object.values(chest.contents).reduce((sum, count) => sum + count, 0);
      
      const brain = this.memory.getBrain();
      brain.chests.usedCapacity = brain.chests.index.reduce((sum, c) => sum + c.used, 0);
      
      chestWindow.close();
      
      console.log(`   ✅ Deposited ${amountToDeposit}x ${itemName}`);
      return true;
      
    } catch (error) {
      console.error(`   ❌ Failed to deposit: ${error.message}`);
      return false;
    }
  }

  /**
   * Withdraw item from chest
   */
  async withdrawItem(itemName, quantity) {
    const chest = this.findChestWithItem(itemName);
    
    if (!chest) {
      console.log(`⚠️ ${itemName} not found in any chest`);
      return false;
    }
    
    console.log(`📤 Withdrawing ${quantity}x ${itemName} from ${chest.id}...`);
    
    try {
      // Navigate to chest
      const mcData = require('minecraft-data')(this.bot.version);
      const { pathfinder, Movements, goals } = require('mineflayer-pathfinder');
      
      const defaultMove = new Movements(this.bot, mcData);
      this.bot.pathfinder.setMovements(defaultMove);
      
      await this.bot.pathfinder.goto(
        new goals.GoalBlock(chest.position.x, chest.position.y, chest.position.z)
      );
      
      // Open chest
      const chestBlock = this.bot.blockAt(chest.position);
      const chestWindow = await this.bot.openContainer(chestBlock);
      
      // Find item in chest
      const item = chestWindow.containerItems().find(i => i.name === itemName);
      
      if (!item) {
        console.log(`   ⚠️ ${itemName} not in chest`);
        chestWindow.close();
        return false;
      }
      
      // Withdraw items
      const amountToWithdraw = Math.min(quantity, item.count);
      await chestWindow.withdraw(item.type, null, amountToWithdraw);
      
      // Update chest contents in brain
      chest.contents[itemName] = (chest.contents[itemName] || 0) - amountToWithdraw;
      if (chest.contents[itemName] <= 0) {
        delete chest.contents[itemName];
      }
      chest.used = Object.values(chest.contents).reduce((sum, count) => sum + count, 0);
      
      const brain = this.memory.getBrain();
      brain.chests.usedCapacity = brain.chests.index.reduce((sum, c) => sum + c.used, 0);
      
      chestWindow.close();
      
      console.log(`   ✅ Withdrew ${amountToWithdraw}x ${itemName}`);
      return true;
      
    } catch (error) {
      console.error(`   ❌ Failed to withdraw: ${error.message}`);
      return false;
    }
  }

  /**
   * Offload inventory to chests
   */
  async offloadInventory() {
    console.log('📦 Offloading inventory to storage...');
    
    const items = this.bot.inventory.items();
    const brain = this.memory.getBrain();
    
    // Don't store essential items
    const essentialItems = ['diamond_pickaxe', 'iron_pickaxe', 'diamond_sword', 'torch'];
    
    let deposited = 0;
    
    for (const item of items) {
      // Skip essential items
      if (essentialItems.includes(item.name)) {
        continue;
      }
      
      // Deposit non-essential items
      const success = await this.depositItem(item.name, item.count);
      if (success) {
        deposited++;
      }
    }
    
    console.log(`✅ Offloaded ${deposited} item types to storage`);
    return deposited > 0;
  }

  /**
   * Check if inventory is full
   */
  isInventoryFull() {
    const inv = this.bot.inventory.items();
    return inv.length >= 36; // 36 inventory slots
  }

  /**
   * Get value/priority of an item
   */
  getItemPriority(itemName) {
    // High priority (keep in inventory)
    if (itemName.includes('diamond') && !itemName.includes('ore')) return 100;
    if (itemName.includes('pickaxe') || itemName.includes('sword')) return 90;
    if (itemName === 'torch') return 85;
    if (itemName.includes('food') || itemName.includes('beef') || itemName.includes('pork')) return 80;
    
    // Medium priority (can store)
    if (itemName.includes('iron')) return 50;
    if (itemName.includes('ore')) return 60;
    if (itemName.includes('coal')) return 40;
    
    // Low priority (store or discard)
    if (itemName.includes('cobblestone') || itemName.includes('dirt')) return 10;
    
    return 20; // Default
  }

  /**
   * Smart inventory management - decide what to keep/store
   */
  async smartInventoryManagement() {
    if (!this.isInventoryFull()) {
      return; // Inventory not full, no need to manage
    }
    
    console.log('🎒 Inventory full! Smart management activating...');
    
    const items = this.bot.inventory.items();
    const brain = this.memory.getBrain();
    
    // Sort items by priority (lowest first)
    const sortedItems = items
      .map(item => ({
        ...item,
        priority: this.getItemPriority(item.name)
      }))
      .sort((a, b) => a.priority - b.priority);
    
    // Store lowest priority items until inventory has space
    for (const item of sortedItems) {
      if (this.bot.inventory.items().length < 32) {
        break; // Leave 4 slots free
      }
      
      console.log(`   Storing low-priority: ${item.name} (priority: ${item.priority})`);
      await this.depositItem(item.name, item.count);
    }
    
    console.log('✅ Inventory management complete!');
  }

  /**
   * Get storage statistics
   */
  getStorageStats() {
    const brain = this.memory.getBrain();
    
    const categoryCount = {};
    for (const chest of brain.chests.index) {
      categoryCount[chest.category] = (categoryCount[chest.category] || 0) + 1;
    }
    
    return {
      totalChests: brain.chests.totalChests,
      totalCapacity: brain.chests.totalCapacity,
      usedCapacity: brain.chests.usedCapacity,
      freeCapacity: brain.chests.totalCapacity - brain.chests.usedCapacity,
      utilizationPercent: brain.chests.totalCapacity > 0 
        ? ((brain.chests.usedCapacity / brain.chests.totalCapacity) * 100).toFixed(1)
        : 0,
      chestsByCategory: categoryCount
    };
  }

  /**
   * List all stored items
   */
  listStoredItems() {
    const brain = this.memory.getBrain();
    const allItems = {};
    
    for (const chest of brain.chests.index) {
      for (const [itemName, count] of Object.entries(chest.contents)) {
        allItems[itemName] = (allItems[itemName] || 0) + count;
      }
    }
    
    return allItems;
  }
}
