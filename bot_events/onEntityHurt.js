import { tryToEat } from '../bot_actions/tryToEat.js';

export function onEntityHurt(bot, entity) {
  if (entity === bot.entity) {
    console.log(`💔 Bot took damage! Health: ${bot.health}/20`);
    
    if (bot.health < 15 && bot.food < 20) {
      tryToEat(bot);
    }
  }
}
