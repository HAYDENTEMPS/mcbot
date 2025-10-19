import { tryToEat } from './tryToEat.js';
import { gatherResource } from './gatherResource.js';
import { exploreWorld } from './exploreWorld.js';
import { getNearestHostileMob, attackEntity } from './attackEntity.js';

export async function executeAction(bot, action, username, botState, brain, crafting) {
  console.log(`🎮 Executing action: ${action.action}`, action.params);

  try {
    switch (action.action) {
      case 'say':
        executeSay(bot, action.params);
        break;
      
      case 'move':
        executeMove(bot, action.params, botState);
        break;
      
      case 'dig':
        await executeDig(bot, action.params);
        break;
      
      case 'attack':
        await executeAttack(bot, botState, brain);
        break;
      
      case 'eat':
        await tryToEat(bot, botState, brain);
        break;
      
      case 'gather':
        await gatherResource(bot, brain, 'oak_log', botState);
        break;
      
      case 'explore':
        botState.isExploring = true;
        exploreWorld(bot, botState, brain);
        break;
      
      case 'stop':
        executeStop(bot, botState);
        break;
      
      default:
        console.warn(`⚠️  Unknown action: ${action.action}`);
        bot.chat(`I don't know how to do: ${action.action}`);
    }
  } catch (error) {
    console.error(`❌ Error executing ${action.action}:`, error.message);
    bot.chat(`Oops: ${error.message}`);
  }
}

function executeSay(bot, params) {
  if (!params.text) return;
  const text = String(params.text).substring(0, 256);
  bot.chat(text);
  console.log(`💬 Bot said: ${text}`);
}

function executeMove(bot, params, botState) {
  const { direction, duration } = params;
  if (!direction) return;

  const moveDuration = Math.min(Math.max(duration || 2, 1), 5) * 1000;
  executeStop(bot, botState);

  switch (direction.toLowerCase()) {
    case 'forward':
      bot.setControlState('forward', true);
      break;
    case 'back':
    case 'backward':
      bot.setControlState('back', true);
      break;
    case 'left':
      bot.setControlState('left', true);
      break;
    case 'right':
      bot.setControlState('right', true);
      break;
    default:
      return;
  }

  botState.isMoving = true;
  console.log(`🏃 Moving ${direction} for ${moveDuration}ms`);

  botState.movementTimeout = setTimeout(() => {
    executeStop(bot, botState);
  }, moveDuration);
}

async function executeDig(bot, params) {
  const { target } = params;
  let block;
  
  if (target === 'below') {
    block = bot.blockAt(bot.entity.position.offset(0, -1, 0));
  } else if (target === 'front') {
    const frontPos = bot.entity.position.offset(
      Math.floor(Math.cos(bot.entity.yaw) * 2),
      0,
      Math.floor(Math.sin(bot.entity.yaw) * 2)
    );
    block = bot.blockAt(frontPos);
  }

  if (!block || block.name === 'air') {
    bot.chat('No block to dig there');
    return;
  }

  console.log(`⛏️  Digging ${block.name}...`);
  await bot.dig(block);
  console.log(`✅ Dug ${block.name}`);
}

async function executeAttack(bot, botState, brain) {
  const mob = getNearestHostileMob(bot);
  
  if (!mob) {
    bot.chat('No hostile mobs nearby');
    return;
  }
  
  await attackEntity(bot, mob, botState, brain);
}

function executeStop(bot, botState) {
  bot.clearControlStates();
  bot.pathfinder.setGoal(null);
  botState.isExploring = false;
  
  if (botState.movementTimeout) {
    clearTimeout(botState.movementTimeout);
    botState.movementTimeout = null;
  }
  
  if (botState.isMoving) {
    console.log('🛑 Stopped movement');
    botState.isMoving = false;
  }
}
