import minecraftData from 'minecraft-data';
import pathfinderPlugin from 'mineflayer-pathfinder';
import { exploreWorld } from './exploreWorld.js';

const { Movements, goals } = pathfinderPlugin;

export async function gatherResource(bot, brain, resourceName, botState) {
  console.log(`📦 Gathering ${resourceName}...`);
  
  // Reset state
  botState.isMining = false;
  botState.isExploring = false;
  bot.pathfinder.setGoal(null);
  bot.clearControlStates();
  
  const actionId = brain.learning.startAction('gathering_logs', {
    health: bot.health,
    hunger: bot.food
  });
  
  try {
    // IMPORTANT: Handle special cases where item names differ from block names
    let searchBlockNames = [resourceName];
    let searchDescription = resourceName;
    
    // If looking for logs (items), search for wood blocks (the actual blocks in world)
    if (resourceName.includes('log')) {
      const woodType = resourceName.split('_')[0];
      searchBlockNames = [
        `${woodType}_wood`, `${woodType}_log`,
        'oak_wood', 'oak_log', 'spruce_wood', 'spruce_log',
        'birch_wood', 'birch_log', 'dark_oak_wood', 'dark_oak_log',
        'acacia_wood', 'acacia_log', 'jungle_wood', 'jungle_log'
      ];
      searchDescription = 'tree blocks (any wood type)';
      console.log(`   🌳 Looking for ${searchDescription}...`);
    } else if (resourceName === 'stone' || resourceName === 'cobblestone') {
      searchBlockNames = ['stone', 'andesite', 'diorite', 'granite'];
      searchDescription = 'stone blocks';
      console.log(`   ⛰️  Looking for ${searchDescription} to get cobblestone...`);
    } else if (resourceName.includes('ore')) {
      searchBlockNames = [resourceName];
      searchDescription = resourceName;
      console.log(`   ⛏️  Looking for ${searchDescription}...`);
    } else {
      console.log(`   🔍 Looking for ${resourceName}...`);
    }
    
    // Check if chunks are loaded
    const botPos = bot.entity.position;
    const chunkX = Math.floor(botPos.x / 16);
    const chunkZ = Math.floor(botPos.z / 16);
    
    let chunksLoaded = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const column = bot.world.getColumn(chunkX + dx, chunkZ + dz);
        if (column) chunksLoaded++;
      }
    }
    
    if (chunksLoaded < 5) {
      console.log(`   ⏳ Chunks still loading (${chunksLoaded}/9), waiting...`);
      brain.learning.endAction(actionId, false, { reason: 'chunks_loading' });
      await new Promise(resolve => setTimeout(resolve, 2000));
      return false;
    }
    
    // PRIMARY SEARCH: Try findBlock first
    console.log(`   🔍 PRIMARY SEARCH: Scanning 64 blocks for ${searchDescription}...`);
    let blockPos = bot.findBlock({
      matching: (block) => {
        if (!block) return false;
        const name = block.name;
        
        if (resourceName.includes('log')) {
          return name.includes('_wood') || name.includes('_log');
        }
        if (resourceName === 'stone' || resourceName === 'cobblestone') {
          return searchBlockNames.includes(name);
        }
        if (resourceName.includes('ore')) {
          return name === resourceName;
        }
        return searchBlockNames.some(searchName => 
          name === searchName || name.includes(searchName.split('_')[0])
        );
      },
      maxDistance: 64,
      count: 1
    });
    
    // ALTERNATIVE SEARCH: If nothing found, try findBlocks (plural)
    if (!blockPos) {
      console.log(`   🔍 ALTERNATIVE SEARCH: Using findBlocks method...`);
      
      let matchingFunction;
      if (resourceName.includes('log')) {
        matchingFunction = (block) => block && (block.name.includes('_wood') || block.name.includes('_log'));
      } else if (resourceName === 'stone' || resourceName === 'cobblestone') {
        matchingFunction = (block) => block && searchBlockNames.includes(block.name);
      } else if (resourceName.includes('ore')) {
        matchingFunction = (block) => block && block.name === resourceName;
      } else {
        matchingFunction = (block) => block && searchBlockNames.some(searchName => 
          block.name === searchName || block.name.includes(searchName.split('_')[0])
        );
      }
      
      const blocks = bot.findBlocks({
        matching: matchingFunction,
        maxDistance: 64,
        count: 10
      });
      
      if (blocks && blocks.length > 0) {
        console.log(`   ✅ ALTERNATIVE SEARCH SUCCESS: Found ${blocks.length} blocks!`);
        blockPos = blocks[0];
        const altBlock = bot.blockAt(blockPos);
        if (altBlock && altBlock.name !== 'air') {
          console.log(`   🎯 Using ${altBlock.name} at (${blockPos.x}, ${blockPos.y}, ${blockPos.z})`);
        } else {
          console.log(`   ⚠️ Block at position is ${altBlock ? altBlock.name : 'null'}, skipping...`);
          blockPos = null;
        }
      } else {
        console.log(`   ❌ Alternative search found nothing`);
      }
    } else {
      console.log(`   ✅ PRIMARY SEARCH SUCCESS!`);
    }
    
    // DIAGNOSTIC OUTPUT if still nothing found
    if (!blockPos) {
      console.log(`\n   ═══ DIAGNOSTIC REPORT ═══`);
      console.log(`   🔍 No ${searchDescription} found within 64 blocks`);
      console.log(`   📍 Bot position: (${Math.floor(botPos.x)}, ${Math.floor(botPos.y)}, ${Math.floor(botPos.z)})`);
      
      if (resourceName === 'stone' || resourceName === 'cobblestone') {
        console.log(`   🎯 Searching for: ${searchBlockNames.join(', ')}`);
      }
      
      const nearbyBlocks = bot.findBlocks({
        matching: (block) => block && block.name !== 'air',
        maxDistance: 16,
        count: 20
      });
      
      if (nearbyBlocks.length > 0) {
        const blockTypes = new Set();
        const blockDetails = [];
        nearbyBlocks.forEach(pos => {
          const block = bot.blockAt(pos);
          if (block) {
            blockTypes.add(block.name);
            if (blockDetails.length < 5) {
              const dist = botPos.distanceTo(pos);
              blockDetails.push(`${block.name} at (${pos.x},${pos.y},${pos.z}) dist:${dist.toFixed(1)}`);
            }
          }
        });
        
        const blockList = Array.from(blockTypes).join(', ');
        console.log(`   👀 Nearby blocks: ${blockList}`);
        console.log(`   📏 Sample locations:`);
        blockDetails.forEach(detail => console.log(`      ${detail}`));
        
        if (resourceName.includes('log')) {
          const hasWood = blockList.includes('wood') || blockList.includes('log');
          console.log(`   ${hasWood ? '🐛 BUG: Wood IS nearby!' : '✅ No wood nearby, need to explore'}`);
        } else if (resourceName === 'stone' || resourceName === 'cobblestone') {
          const hasStone = searchBlockNames.some(name => blockList.includes(name));
          if (hasStone) {
            console.log(`   🐛 BUG: Stone IS nearby! Types: ${Array.from(blockTypes).filter(n => searchBlockNames.includes(n)).join(', ')}`);
          } else {
            console.log(`   ✅ No stone nearby, need to explore`);
          }
        }
      } else {
        console.log(`   ⚠️  No blocks found - chunks not loaded properly`);
      }
      console.log(`   ═══════════════════════════\n`);
      
      brain.learning.endAction(actionId, false, { reason: 'not_found' });
      botState.isExploring = true;
      exploreWorld(bot, botState, brain);
      return false;
    }
    
    // SUCCESS! We found a block, now mine it
    const targetBlock = bot.blockAt(blockPos);
    
    if (!targetBlock || targetBlock.name === 'air') {
      console.log(`   ❌ Block became invalid: ${targetBlock ? targetBlock.name : 'null'}`);
      brain.learning.endAction(actionId, false, { reason: 'block_invalid' });
      botState.isExploring = true;
      exploreWorld(bot, botState, brain);
      return false;
    }
    
    console.log(`   ✅ Target confirmed: ${targetBlock.name} at (${blockPos.x}, ${blockPos.y}, ${blockPos.z})`);
    
    const distance = bot.entity.position.distanceTo(blockPos);
    console.log(`   📏 Distance: ${distance.toFixed(1)} blocks`);
    
    if (distance > 4.5) {
      console.log(`   🚶 Moving closer...`);
      try {
        const mcData = minecraftData(bot.version);
        const defaultMove = new Movements(bot, mcData);
        bot.pathfinder.setMovements(defaultMove);
        botState.isMining = true;
        await bot.pathfinder.goto(new goals.GoalNear(blockPos.x, blockPos.y, blockPos.z, 2));
      } catch (pathError) {
        console.log(`   ⚠️  Pathfinding issue, trying anyway...`);
      }
    }
    
    console.log(`   ⛏️  Mining ${targetBlock.name}...`);
    bot.clearControlStates();
    botState.isMining = true;
    
    await bot.dig(targetBlock);
    
    botState.isMining = false;
    console.log(`   ✅ SUCCESS! Mined ${targetBlock.name}!`);
    brain.learning.endAction(actionId, true, { resourcesGained: 1 });
    
    await new Promise(resolve => setTimeout(resolve, 500));
    return true;
    
  } catch (error) {
    botState.isMining = false;
    console.error(`   ❌ Error: ${error.message}`);
    brain.learning.endAction(actionId, false, { reason: error.message });
    
    if (!botState.isExploring) {
      botState.isExploring = true;
      exploreWorld(bot, botState, brain);
    }
    return false;
  }
}
