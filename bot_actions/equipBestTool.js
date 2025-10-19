/**
 * Equip the best available tool for a specific task type
 */
export async function equipBestTool(bot, taskType) {
  const inv = bot.inventory.items();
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
    default:
      return null;
  }
  
  for (const toolName of priorities) {
    const tool = inv.find(item => item.name === toolName);
    if (tool) {
      try {
        await bot.equip(tool, 'hand');
        console.log(`🔧 Equipped ${toolName}`);
        return tool;
      } catch (error) {
        console.log(`⚠️  Could not equip ${toolName}`);
      }
    }
  }
  
  return null; // No suitable tool found
}
