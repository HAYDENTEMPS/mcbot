export function onHealth(bot) {
  if (bot.health <= 10 && bot.health > 0) {
    console.log(`⚠️  Low health: ${bot.health}/20`);
  }
}
