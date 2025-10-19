// onDeath.js - Bot death event handler

export async function onDeath(bot, brain) {
  console.log('💀 Bot died!');
  
  if (brain) {
    await brain.onDeath();
  }
  
  // Bot will respawn automatically
}
