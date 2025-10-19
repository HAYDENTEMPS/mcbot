# 🤖 Minecraft AI Bot with Intelligent Survival Brain

A Node.js Minecraft bot powered by AI (Claude, GPT, or Grok) with an **intelligent goal-oriented survival system** that can autonomously progress from nothing to full diamond gear.

## 🎯 Features

### 🧠 Intelligent Survival Brain
- **Long-term Goal Planning**: Works towards full diamond weapons and armor
- **Crafting Intelligence**: Knows all recipes and dependencies
- **Tool Progression**: Automatically upgrades from wood → stone → iron → diamond
- **Resource Management**: Smart gathering and inventory management
- **Food Supply**: Maintains 20+ food items for sustained survival
- **Shelter Building**: Constructs shelter and crafts beds

### 🤖 AI-Powered Actions
- **Multi-AI Provider Support**: Switch between OpenAI, Anthropic (Claude), or xAI (Grok)
- **Natural Conversation**: Interact with the bot using `@bot <message>` in chat
- **Autonomous Survival**: Bot explores, gathers, crafts, and fights independently
- **Safe Execution**: Built-in timeouts and error handling
- **Easy Configuration**: All settings managed through `.env` file

### ⛏️ Autonomous Capabilities
- Explores the world continuously
- Gathers resources intelligently (wood, stone, iron, diamonds)
- Crafts tools, weapons, and armor automatically
- Fights hostile mobs for survival
- Manages food supply and health
- Builds shelters and crafts beds
- Knows which tools can mine which blocks
- Progresses through tool tiers systematically

## 🚀 Quick Start

### 1. Prerequisites

- **Node.js** 16+ ([Download](https://nodejs.org/))
- **Minecraft Java Edition** server (1.16+)
- **API Key** for your chosen AI provider:
  - [OpenAI API Key](https://platform.openai.com/api-keys)
  - [Anthropic API Key](https://console.anthropic.com/)
  - [xAI API Key](https://x.ai/)

### 2. Installation

```bash
# Navigate to project directory
cd C:\Apps\minecraftbot

# Install dependencies
npm install
```

### 3. Configuration

Copy the example environment file and add your credentials:

```bash
# Windows
copy .env.example .env

# macOS/Linux
cp .env.example .env
```

Edit `.env` and configure:

```env
# Minecraft Server
MINECRAFT_HOST=localhost
MINECRAFT_PORT=25565
MINECRAFT_USERNAME=AIBot
MINECRAFT_VERSION=1.20.1

# AI Provider (choose one)
AI_PROVIDER=anthropic
AI_MODEL=claude-3-5-sonnet-20241022

# Add your API key
ANTHROPIC_API_KEY=sk-ant-your-key-here

# Survival Mode (enabled by default)
SURVIVAL_MODE=true
```

### 4. Run the Bot

```bash
npm start
```

## 🎮 Usage

### Autonomous Behavior

Once connected, the bot will **automatically**:

1. ✅ Gather wood and craft basic tools
2. ✅ Build a crafting table
3. ✅ Craft wooden pickaxe
4. ✅ Mine stone and upgrade to stone tools
5. ✅ Find and mine iron ore
6. ✅ Build a furnace and smelt iron
7. ✅ Craft iron tools
8. ✅ Maintain food supply (hunt animals)
9. ✅ Descend to Y < 16 for diamonds
10. ✅ Mine 24 diamonds total
11. ✅ Craft full diamond gear (sword, pickaxe, axe, armor)
12. ✅ **GOAL COMPLETE!** 🎉

### Chat Commands

Interact with the bot using chat:

```
@bot status               - See progress (diamonds, tools, food, goal)
@bot progress             - Same as status
@bot what do you need     - Current task
@bot craft wooden_pickaxe - Manually craft items
@bot hello                - Greet the bot
@bot what can you see?    - List nearby entities
@bot stop exploring       - Pause autonomous behavior
@bot start exploring      - Resume autonomous behavior
@bot attack               - Fight nearest mob
@bot eat                  - Eat food from inventory
```

### Console Output

The bot provides detailed status updates:

```
🧠 Survival Brain initialized!
🎯 Main Goal: Get full diamond weapons and armor
🧠 Starting intelligent survival system...

🧠 New goal: gather_resource (oak_log)
📦 Gathering oak_log...
✅ Found oak_log
⛏️ Mining oak_log...
✅ Mined oak_log

🔨 Crafting wooden_pickaxe...
   📋 3 step plan
   ✅ Crafted 4x stick
   ✅ Crafted wooden_pickaxe

📊 Status: 0 diamonds | Tool: wooden_pickaxe | Food: 15 | Goal: gather_resource
```

## 🧠 Intelligent Brain System

### Goal Hierarchy

The bot makes decisions based on priority:

1. **🚨 CRITICAL** (Health < 10 or Food < 10)
   - Immediately eats food
   - Stops all other activities

2. **⚠️ HIGH** (Food stock < 20 items)
   - Hunts animals for food
   - Ensures 30 minutes of food supply

3. **🌙 MEDIUM** (Night time, no shelter)
   - Builds shelter
   - Crafts bed for respawn point

4. **🎯 NORMAL** (Working towards main goal)
   - Progresses towards diamond gear
   - Plans and executes sub-goals

### Crafting Intelligence

The bot understands crafting dependencies:

```
Want: Diamond Pickaxe
  ├─ Need: 3 Diamonds + 2 Sticks
  ├─ Need: Iron Pickaxe (to mine diamonds)
  │   ├─ Need: 3 Iron Ingots + 2 Sticks
  │   ├─ Need: Iron Ore (mined)
  │   └─ Need: Furnace (to smelt)
  ├─ Need: Stone Pickaxe (to mine iron)
  │   ├─ Need: 3 Cobblestone + 2 Sticks
  │   └─ Need: Wooden Pickaxe (to mine stone)
  └─ Need: Wooden Pickaxe
      ├─ Need: 3 Planks + 2 Sticks
      └─ Need: Wood (gathered)
```

The bot automatically works backwards from the goal!

### Tool Progression Awareness

The bot knows which tools can mine which blocks:

| Block | Required Tool |
|-------|--------------|
| Wood, Dirt | Hand or any tool |
| Stone, Coal | Wooden Pickaxe or better |
| Iron Ore | Stone Pickaxe or better |
| Diamond Ore | Iron Pickaxe or better |
| Obsidian | Diamond Pickaxe |

It won't waste time trying to mine iron with a wooden pickaxe!

## ⚙️ AI Provider Configuration

### OpenAI (GPT)

```env
AI_PROVIDER=openai
AI_MODEL=gpt-4o-mini
OPENAI_API_KEY=sk-...
```

**Recommended Models:**
- `gpt-4o-mini` - Fast and cost-effective
- `gpt-4o` - Most capable
- `gpt-3.5-turbo` - Budget option

### Anthropic (Claude)

```env
AI_PROVIDER=anthropic
AI_MODEL=claude-3-5-sonnet-20241022
ANTHROPIC_API_KEY=sk-ant-...
```

**Recommended Models:**
- `claude-3-5-sonnet-20241022` - Best balance (recommended)
- `claude-3-sonnet-20240229` - Good quality
- `claude-3-haiku-20240307` - Fastest

### xAI (Grok)

```env
AI_PROVIDER=xai
AI_MODEL=grok-2-1212
XAI_API_KEY=xai-...
```

**Available Models:**
- `grok-2-1212` - Latest version
- `grok-beta` - Beta version

## 🛠️ Supported Actions

The bot can perform these actions autonomously:

| Action | Description | Example |
|--------|-------------|---------|
| `say` | Send a message in chat | `@bot say hello everyone` |
| `move` | Move in a direction (1-5 seconds) | `@bot move forward` |
| `dig` | Mine a block | `@bot dig below` |
| `stop` | Stop all movement | `@bot stop` |
| `attack` | Fight nearest hostile mob | `@bot attack` |
| `eat` | Consume food from inventory | `@bot eat` |
| `gather` | Mine nearby resources | `@bot gather resources` |
| `explore` | Start exploring | `@bot explore` |
| `craft` | Craft specific item | `@bot craft iron_pickaxe` |

## 📁 Project Structure

```
/minecraftbot
├── .env                  # Your configuration (do not commit!)
├── .env.example          # Example configuration
├── package.json          # Dependencies
├── bot.js               # Main bot logic with survival brain
├── survivalBrain.js     # Intelligent goal planning system
├── craftingSystem.js    # Crafting knowledge and recipes
├── aiClient.js          # AI provider abstraction
├── test-ai.js           # Test AI without Minecraft
└── [Documentation files]
```

## 📚 Documentation

- **README.md** - This file (main documentation)
- **QUICKSTART.md** - 5-minute setup guide
- **PROJECT_STATUS.md** - Complete project overview
- **AUTONOMOUS.md** - Autonomous survival features
- **SURVIVAL_BRAIN_GUIDE.md** - Brain system integration guide
- **QUICK_IMPLEMENTATION.md** - Code integration snippets
- **SYSTEM_OVERVIEW.md** - Complete system explanation
- **TROUBLESHOOTING.md** - Common issues and solutions
- **PERSONALITIES.md** - Bot personality customization
- **SUMMARY.md** - Quick project summary
- **INDEX.md** - Documentation index

## 🎯 Example Bot Behavior

### First 5 Minutes (Wooden Age)
```
🧠 New goal: gather_resource (oak_log)
📦 Gathering oak_log...
⛏️ Mining oak_log...
✅ Mined oak_log x5

🧠 New goal: craft_item (crafting_table)
🔨 Crafting crafting_table...
✅ Crafted crafting_table
✅ Placed crafting_table

🧠 New goal: craft_item (wooden_pickaxe)
✅ Crafted wooden_pickaxe
```

### After 15 Minutes (Stone Age)
```
🧠 New goal: gather_resource (cobblestone)
⛏️ Mining stone...
✅ Mined cobblestone x30

🧠 New goal: craft_item (stone_pickaxe)
✅ Crafted stone_pickaxe

📊 Status: 0 diamonds | Tool: stone_pickaxe | Food: 18
```

### After 30 Minutes (Iron Age)
```
🧠 New goal: gather_resource (iron_ore)
⛏️ Mining iron_ore...
✅ Mined iron_ore x5

🧠 New goal: craft_item (furnace)
✅ Crafted furnace

🧠 Smelting iron...
✅ Got iron_ingot x5

🧠 New goal: craft_item (iron_pickaxe)
✅ Crafted iron_pickaxe

📊 Status: 0 diamonds | Tool: iron_pickaxe | Food: 20 | Goal: mine_diamonds
```

### After 60 Minutes (Diamond Age)
```
💎 Brain-guided diamond mining...
   📍 At Y=12, searching...
   ✨ Diamond ore found!
⛏️ Mining diamond_ore...
✅ Mined diamond x2

📊 Status: 24 diamonds | Tool: iron_pickaxe | Food: 16 | Goal: craft_item

🧠 New goal: craft_item (diamond_sword)
✅ Crafted diamond_sword

🧠 New goal: craft_item (diamond_pickaxe)
✅ Crafted diamond_pickaxe

🎉 GOAL COMPLETE: Full diamond gear obtained!
```

## 🐛 Troubleshooting

### Bot won't connect to server

- Verify `MINECRAFT_HOST` and `MINECRAFT_PORT` in `.env`
- Check that the server is online and allows bot connections
- Try updating `MINECRAFT_VERSION` to match your server

### AI not responding

- Check your API key is correct in `.env`
- Verify `AI_PROVIDER` matches your API key (e.g., `anthropic` needs `ANTHROPIC_API_KEY`)
- Check console for error messages

### Bot crashes or freezes

- Review console logs for errors
- Ensure your Minecraft server version is compatible
- Try: `@bot stop exploring` then `@bot start exploring`

### Bot won't craft items

- Check it has materials: `@bot status`
- Try manual craft: `@bot craft wooden_pickaxe`
- Check console for error messages
- Make sure it has a crafting table nearby

### Bot just explores without progressing

- Check what it needs: `@bot what do you need`
- Give it starting materials: `/give AIBot oak_log 10`
- Check console for brain decision logs

## 🔒 Security Notes

- **Never commit `.env`** - It contains your API keys!
- Keep API keys private and rotate them regularly
- Monitor API usage to avoid unexpected costs
- Use `.gitignore` to exclude `.env` from version control

## 🚀 Advanced Features

### Speed Up Testing

Give the bot a head start:

```
/give AIBot oak_log 32
/give AIBot cooked_beef 64
/give AIBot iron_sword 1
```

Skip to diamond mining:

```
/give AIBot iron_pickaxe 1
/give AIBot torch 64
/tp AIBot ~ 12 ~
```

### Customize the Goal

Edit `survivalBrain.js` to change the main goal:

```javascript
this.mainGoal = 'diamond_gear';  // Current goal

// Change to:
this.mainGoal = 'build_castle';
this.mainGoal = 'collect_emeralds';
this.mainGoal = 'defeat_dragon';
```

### Adjust Food Management

In `survivalBrain.js`:

```javascript
this.minFoodStock = 20;        // Minimum food items to keep
this.foodMinutesNeeded = 30;   // Keep 30 minutes worth
```

### Add New Recipes

In `craftingSystem.js`, add to the recipes object:

```javascript
'golden_apple': {
  materials: { 'gold_ingot': 8, 'apple': 1 },
  requiresTable: true
}
```

## 📝 License

MIT License - Feel free to modify and use this project!

## 🤝 Contributing

Contributions welcome! Feel free to:
- Add new goals and behaviors
- Support more crafting recipes
- Improve pathfinding and combat
- Add building capabilities
- Create custom personalities

## 🔗 Resources

- [Mineflayer Documentation](https://github.com/PrismarineJS/mineflayer)
- [Mineflayer Pathfinder](https://github.com/PrismarineJS/mineflayer-pathfinder)
- [OpenAI API Docs](https://platform.openai.com/docs)
- [Anthropic API Docs](https://docs.anthropic.com)
- [xAI API Docs](https://docs.x.ai)

## ✨ What Makes This Special

This isn't just a bot that responds to commands - it's an **intelligent agent** that:

- 🎯 **Sets its own goals** and works towards them
- 🧠 **Plans ahead** by understanding dependencies
- 🔨 **Knows how to craft** everything it needs
- ⛏️ **Understands tool requirements** for mining
- 📦 **Manages resources** intelligently
- 🏗️ **Builds shelter** when needed
- 🍖 **Maintains food supply** automatically
- 💎 **Progresses systematically** from wood to diamonds

**It's truly autonomous survival!** 🤖⚔️💎

---

Made with ☕ and 🤖 by the Minecraft AI community

**Current Version:** 2.0 - Intelligent Survival Brain Edition
