const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

// Only this Discord user ID can run /addmoney and /ecoconfig, regardless of
// their server roles/permissions — hard-coded owner check, not a role check.
const ECONOMY_OWNER_ID = '1341132123159007414'; // Golddoggo9866

// Protection items — buying one adds "shield charges" to your account. Each
// charge automatically blocks one incoming /rob or /steal attempt against
// you, consumed one at a time. Prices can be overridden live via /ecoconfig;
// these are just the defaults.
const SHOP_ITEMS = [
  { id: 'padlock', name: '🔒 Padlock', charges: 1, defaultPrice: 500 },
  { id: 'firewall-lite', name: '🧱 Firewall Lite', charges: 2, defaultPrice: 1200 },
  { id: 'antivirus', name: '🛡️ Antivirus', charges: 3, defaultPrice: 2200 },
  { id: 'vpn', name: '🌐 VPN', charges: 4, defaultPrice: 3500 },
  { id: '2fa-token', name: '🔑 2FA Token', charges: 5, defaultPrice: 5000 },
  { id: 'encrypted-wallet', name: '💼 Encrypted Wallet', charges: 7, defaultPrice: 8000 },
  { id: 'biometric-lock', name: '🧬 Biometric Lock', charges: 9, defaultPrice: 12000 },
  { id: 'security-guard', name: '💂 Security Guard', charges: 12, defaultPrice: 18000 },
  { id: 'bunker-vault', name: '🏦 Bunker Vault', charges: 16, defaultPrice: 27000 },
  { id: 'fort-knox', name: '🏰 Fort Knox Protocol', charges: 25, defaultPrice: 45000 },
];

function getItemPrice(item, ctx) {
  const override = ctx.botState.economy.shopPrices && ctx.botState.economy.shopPrices[item.id];
  return typeof override === 'number' ? override : item.defaultPrice;
}

const WORK_JOBS = [
  { text: "You brute-forced a vending machine's payment terminal for", min: 30, max: 120 },
  { text: "You wrote a script that mines abandoned Robux accounts and earned", min: 40, max: 140 },
  { text: "You freelanced fixing someone's broken Lua script for", min: 50, max: 150 },
  { text: "You ran Discord bot support and got tipped", min: 20, max: 90 },
  { text: "You flipped limited items on the marketplace for a profit of", min: 60, max: 160 },
  { text: "You debugged a haunted ServerScript at 3am for", min: 45, max: 130 },
  { text: "You set up someone's webhook integration and got paid", min: 35, max: 110 },
  { text: "You found a bug bounty in a sketchy Roblox game and earned", min: 70, max: 170 },
];

const ROB_SUCCESS_FLAVOR = [
  "You deployed a wallet exploit and drained",
  "You brute-forced their vault password and made off with",
  "You slipped a keylogger into their DMs and skimmed",
  "You ran a phishing link past them and siphoned",
  "You exploited a race condition in their bank and grabbed",
  "You socially engineered their support ticket and walked away with",
];

const ROB_FAIL_FLAVOR = [
  "Your exploit got flagged and traced back to you — you paid a fine of",
  "Their firewall caught your script mid-execution — you got fined",
  "The heist got reported and you had to pay hush money:",
  "You tripped an alarm and had to bribe your way out for",
  "Your hack attempt bounced off 2FA — cost you",
];

// The 4 decoy buttons shown in /steal — one is randomly picked as the
// "correct" exploit to click. This is what makes /steal require an actual
// action instead of resolving instantly like /rob does.
const STEAL_BUTTON_LABELS = [
  'Deploy SQL Injection', 'Bypass Firewall', 'Crack the Password',
  'Spoof the Session Token', 'Brute-force the Vault', 'Exploit the API Key'
];

module.exports = [
  {
    data: new SlashCommandBuilder()
      .setName('balance')
      .setDescription('Check your (or someone else\'s) coin balance')
      .addUserOption(o => o.setName('user').setDescription('User to check')),
    async execute(interaction, ctx) {
      if (!ctx.botState.economy.enabled) return interaction.reply({ content: '❌ Economy is currently disabled.', ephemeral: true });
      const target = interaction.options.getUser('user') || interaction.user;
      const balance = ctx.getBalance(target.id);
      const currency = ctx.botState.economy.currencyName;
      const embed = new EmbedBuilder()
        .setTitle(`💰 ${target.username}'s Balance`)
        .setDescription(`**${balance.toLocaleString()}** ${currency}`)
        .setColor('#10b981');
      await interaction.reply({ embeds: [embed] });
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('daily')
      .setDescription('Claim your daily coin reward'),
    async execute(interaction, ctx) {
      if (!ctx.botState.economy.enabled) return interaction.reply({ content: '❌ Economy is currently disabled.', ephemeral: true });
      const userId = interaction.user.id;
      const cooldown = ctx.getCooldown(userId, 'daily');
      const currency = ctx.botState.economy.currencyName;

      if (Date.now() < cooldown) {
        const hours = Math.ceil((cooldown - Date.now()) / (60 * 60 * 1000));
        return interaction.reply({ content: `⏳ Already claimed! Come back in about ${hours}h.`, ephemeral: true });
      }

      const reward = ctx.botState.economy.dailyReward;
      ctx.addBalance(userId, reward);
      ctx.setCooldown(userId, 'daily', 24 * 60 * 60 * 1000);

      await interaction.reply(`✅ Claimed your daily reward of **${reward}** ${currency}! New balance: **${ctx.getBalance(userId)}**.`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('work')
      .setDescription('Do a quick job to earn some coins'),
    async execute(interaction, ctx) {
      if (!ctx.botState.economy.enabled) return interaction.reply({ content: '❌ Economy is currently disabled.', ephemeral: true });
      const userId = interaction.user.id;
      const cooldown = ctx.getCooldown(userId, 'work');
      const currency = ctx.botState.economy.currencyName;

      if (Date.now() < cooldown) {
        const mins = Math.ceil((cooldown - Date.now()) / (60 * 1000));
        return interaction.reply({ content: `⏳ You're still on cooldown from your last job — try again in ${mins}m.`, ephemeral: true });
      }

      const job = WORK_JOBS[Math.floor(Math.random() * WORK_JOBS.length)];
      const earnings = Math.floor(Math.random() * (job.max - job.min + 1)) + job.min;
      ctx.addBalance(userId, earnings);
      ctx.setCooldown(userId, 'work', 30 * 60 * 1000);

      await interaction.reply(`💼 ${job.text} **${earnings}** ${currency}! New balance: **${ctx.getBalance(userId)}**.`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('rob')
      .setDescription('Attempt to hack and steal coins from another player')
      .addUserOption(o => o.setName('target').setDescription('Who to rob').setRequired(true)),
    async execute(interaction, ctx) {
      if (!ctx.botState.economy.enabled) return interaction.reply({ content: '❌ Economy is currently disabled.', ephemeral: true });
      const robber = interaction.user;
      const target = interaction.options.getUser('target');
      const currency = ctx.botState.economy.currencyName;

      if (target.id === robber.id) return interaction.reply({ content: "❌ You can't rob yourself.", ephemeral: true });
      if (target.bot) return interaction.reply({ content: "❌ You can't rob a bot.", ephemeral: true });

      const cooldown = ctx.getCooldown(robber.id, 'rob');
      if (Date.now() < cooldown) {
        const mins = Math.ceil((cooldown - Date.now()) / (60 * 1000));
        return interaction.reply({ content: `⏳ Lay low for a bit — try again in ${mins}m.`, ephemeral: true });
      }

      const targetBalance = ctx.getBalance(target.id);
      if (targetBalance < 50) {
        return interaction.reply({ content: `❌ ${target.username} is too broke to be worth robbing (needs at least 50 ${currency}).`, ephemeral: true });
      }

      ctx.setCooldown(robber.id, 'rob', 60 * 60 * 1000);

      if (ctx.useShieldCharge(target.id)) {
        const embed = new EmbedBuilder()
          .setTitle('🛡️ Attempt Blocked')
          .setDescription(`**${target.username}**'s protection blocked your hack attempt! (1 shield charge used)`)
          .setColor('#3b82f6');
        return interaction.reply({ embeds: [embed] });
      }

      const success = Math.random() < 0.45; // 45% success chance

      if (success) {
        const pct = 0.10 + Math.random() * 0.25; // steal 10-35%
        const amount = Math.min(Math.round(targetBalance * pct), 500);
        ctx.addBalance(target.id, -amount);
        ctx.addBalance(robber.id, amount);

        const flavor = ROB_SUCCESS_FLAVOR[Math.floor(Math.random() * ROB_SUCCESS_FLAVOR.length)];
        const embed = new EmbedBuilder()
          .setTitle('💻 Heist Successful')
          .setDescription(`${flavor} **${amount}** ${currency} from **${target.username}**!`)
          .setColor('#10b981')
          .setFooter({ text: `${robber.username}'s new balance: ${ctx.getBalance(robber.id)}` });
        await interaction.reply({ embeds: [embed] });
      } else {
        const fine = Math.floor(Math.random() * 60) + 20;
        ctx.addBalance(robber.id, -fine);

        const flavor = ROB_FAIL_FLAVOR[Math.floor(Math.random() * ROB_FAIL_FLAVOR.length)];
        const embed = new EmbedBuilder()
          .setTitle('🚨 Heist Failed')
          .setDescription(`${flavor} **${fine}** ${currency}.`)
          .setColor('#ef4444')
          .setFooter({ text: `${robber.username}'s new balance: ${ctx.getBalance(robber.id)}` });
        await interaction.reply({ embeds: [embed] });
      }
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('leaderboard')
      .setDescription('See the richest players on the server'),
    async execute(interaction, ctx) {
      if (!ctx.botState.economy.enabled) return interaction.reply({ content: '❌ Economy is currently disabled.', ephemeral: true });

      const balances = ctx.getAllBalances();
      const sorted = Object.entries(balances)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

      if (sorted.length === 0) {
        return interaction.reply({ content: 'Nobody has any coins yet — be the first with `/work` or `/daily`!', ephemeral: true });
      }

      await interaction.deferReply();
      const lines = [];
      let rank = 1;
      for (const [userId, balance] of sorted) {
        const member = await interaction.guild.members.fetch(userId).catch(() => null);
        const name = member ? member.user.username : `User ${userId}`;
        lines.push(`**${rank}.** ${name} — ${balance.toLocaleString()} ${ctx.botState.economy.currencyName}`);
        rank++;
      }

      const embed = new EmbedBuilder()
        .setTitle('🏆 Richest Players')
        .setDescription(lines.join('\n'))
        .setColor('#f59e0b');
      await interaction.editReply({ embeds: [embed] });
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('addmoney')
      .setDescription('[Restricted] Add coins to a user\'s balance')
      .addUserOption(o => o.setName('user').setDescription('User to give coins to').setRequired(true))
      .addIntegerOption(o => o.setName('amount').setDescription('Amount to add').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(interaction, ctx) {
      if (interaction.user.id !== ECONOMY_OWNER_ID) {
        return interaction.reply({ content: '❌ This command is restricted.', ephemeral: true });
      }
      if (!ctx.botState.economy.enabled) return interaction.reply({ content: '❌ Economy is currently disabled.', ephemeral: true });

      const target = interaction.options.getUser('user');
      const amount = interaction.options.getInteger('amount');
      const currency = ctx.botState.economy.currencyName;

      ctx.addBalance(target.id, amount);
      ctx.addAuditLog('ECONOMY_ADMIN_ADD', `${interaction.user.tag} added ${amount} ${currency} to ${target.tag}`);

      await interaction.reply(`✅ Added **${amount.toLocaleString()}** ${currency} to **${target.tag}**. New balance: **${ctx.getBalance(target.id).toLocaleString()}**.`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('shop')
      .setDescription('Browse protection items you can buy to guard your coins'),
    async execute(interaction, ctx) {
      if (!ctx.botState.economy.enabled) return interaction.reply({ content: '❌ Economy is currently disabled.', ephemeral: true });
      const currency = ctx.botState.economy.currencyName;

      const lines = SHOP_ITEMS.map(item =>
        `${item.name} — **${getItemPrice(item, ctx).toLocaleString()}** ${currency} (blocks ${item.charges} steal attempt${item.charges > 1 ? 's' : ''})`
      );

      const embed = new EmbedBuilder()
        .setTitle('🛒 Protection Shop')
        .setDescription(`Buy items to guard your balance — each blocks a set number of \`/rob\` or \`/steal\` attempts against you.\n\n${lines.join('\n')}\n\nUse \`/buy\` to purchase.`)
        .setColor('#3b82f6')
        .setFooter({ text: `You currently have ${ctx.getShields(interaction.user.id)} active shield charge(s).` });
      await interaction.reply({ embeds: [embed] });
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('buy')
      .setDescription('Buy a protection item from the shop')
      .addStringOption(o => {
        o.setName('item').setDescription('Which item to buy').setRequired(true);
        SHOP_ITEMS.forEach(item => o.addChoices({ name: item.name.replace(/^\S+\s/, ''), value: item.id }));
        return o;
      })
      .addIntegerOption(o => o.setName('quantity').setDescription('How many to buy (default 1)')),
    async execute(interaction, ctx) {
      if (!ctx.botState.economy.enabled) return interaction.reply({ content: '❌ Economy is currently disabled.', ephemeral: true });
      const itemId = interaction.options.getString('item');
      const quantity = Math.max(1, interaction.options.getInteger('quantity') || 1);
      const item = SHOP_ITEMS.find(i => i.id === itemId);
      if (!item) return interaction.reply({ content: '❌ Unknown item.', ephemeral: true });

      const currency = ctx.botState.economy.currencyName;
      const totalPrice = getItemPrice(item, ctx) * quantity;
      const balance = ctx.getBalance(interaction.user.id);

      if (balance < totalPrice) {
        return interaction.reply({ content: `❌ Not enough ${currency} — you need **${totalPrice.toLocaleString()}** but only have **${balance.toLocaleString()}**.`, ephemeral: true });
      }

      ctx.addBalance(interaction.user.id, -totalPrice);
      ctx.addShields(interaction.user.id, item.charges * quantity);
      ctx.addAuditLog('ECONOMY_PURCHASE', `${interaction.user.tag} bought ${quantity}x ${item.name} for ${totalPrice} ${currency}`);

      await interaction.reply(`✅ Bought **${quantity}x ${item.name}** for **${totalPrice.toLocaleString()}** ${currency}. You now have **${ctx.getShields(interaction.user.id)}** shield charge(s).`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('steal')
      .setDescription('Actively hack a target to steal their coins — you have to complete the exploit yourself')
      .addUserOption(o => o.setName('target').setDescription('Who to steal from').setRequired(true)),
    async execute(interaction, ctx) {
      if (!ctx.botState.economy.enabled) return interaction.reply({ content: '❌ Economy is currently disabled.', ephemeral: true });
      const thief = interaction.user;
      const target = interaction.options.getUser('target');
      const currency = ctx.botState.economy.currencyName;

      if (target.id === thief.id) return interaction.reply({ content: "❌ You can't steal from yourself.", ephemeral: true });
      if (target.bot) return interaction.reply({ content: "❌ You can't steal from a bot.", ephemeral: true });

      const cooldown = ctx.getCooldown(thief.id, 'steal');
      if (Date.now() < cooldown) {
        const mins = Math.ceil((cooldown - Date.now()) / (60 * 1000));
        return interaction.reply({ content: `⏳ Lay low for a bit — try again in ${mins}m.`, ephemeral: true });
      }

      const targetBalance = ctx.getBalance(target.id);
      if (targetBalance < 50) {
        return interaction.reply({ content: `❌ ${target.username} is too broke to be worth stealing from (needs at least 50 ${currency}).`, ephemeral: true });
      }

      if (ctx.useShieldCharge(target.id)) {
        const embed = new EmbedBuilder()
          .setTitle('🛡️ Attempt Blocked')
          .setDescription(`**${target.username}**'s protection blocked your hack attempt before you even got started! (1 shield charge used)`)
          .setColor('#3b82f6');
        return interaction.reply({ embeds: [embed] });
      }

      // Build the mini-game: 4 buttons, one is the "correct" exploit.
      const shuffled = [...STEAL_BUTTON_LABELS].sort(() => Math.random() - 0.5).slice(0, 4);
      const correctIndex = Math.floor(Math.random() * shuffled.length);

      const row = new ActionRowBuilder().addComponents(
        shuffled.map((label, i) =>
          new ButtonBuilder().setCustomId(`steal_${i}`).setLabel(label).setStyle(ButtonStyle.Primary)
        )
      );

      const promptEmbed = new EmbedBuilder()
        .setTitle('💻 Hacking in progress...')
        .setDescription(`Pick the right exploit to breach **${target.username}**'s wallet. You have 10 seconds!`)
        .setColor('#f59e0b');

      const msg = await interaction.reply({ embeds: [promptEmbed], components: [row], fetchReply: true });

      const collector = msg.createMessageComponentCollector({
        filter: i => i.user.id === thief.id,
        time: 10000,
        max: 1
      });

      collector.on('collect', async (buttonInteraction) => {
        const clickedIndex = parseInt(buttonInteraction.customId.split('_')[1], 10);
        const success = clickedIndex === correctIndex;
        ctx.setCooldown(thief.id, 'steal', 45 * 60 * 1000); // only applies once they actually play

        const disabledRow = new ActionRowBuilder().addComponents(
          shuffled.map((label, i) =>
            new ButtonBuilder()
              .setCustomId(`steal_${i}`)
              .setLabel(i === correctIndex ? `✅ ${label}` : label)
              .setStyle(i === correctIndex ? ButtonStyle.Success : ButtonStyle.Secondary)
              .setDisabled(true)
          )
        );

        if (success) {
          const pct = 0.10 + Math.random() * 0.25;
          const amount = Math.min(Math.round(targetBalance * pct), 500);
          ctx.addBalance(target.id, -amount);
          ctx.addBalance(thief.id, amount);

          const resultEmbed = new EmbedBuilder()
            .setTitle('💰 Exploit Successful!')
            .setDescription(`You picked the right move and stole **${amount}** ${currency} from **${target.username}**!`)
            .setColor('#10b981')
            .setFooter({ text: `${thief.username}'s new balance: ${ctx.getBalance(thief.id)}` });
          await buttonInteraction.update({ embeds: [resultEmbed], components: [disabledRow] });
        } else {
          const fine = Math.floor(Math.random() * 60) + 20;
          ctx.addBalance(thief.id, -fine);

          const resultEmbed = new EmbedBuilder()
            .setTitle('🚨 Exploit Failed')
            .setDescription(`Wrong move — you tripped their security and paid a fine of **${fine}** ${currency}.`)
            .setColor('#ef4444')
            .setFooter({ text: `${thief.username}'s new balance: ${ctx.getBalance(thief.id)}` });
          await buttonInteraction.update({ embeds: [resultEmbed], components: [disabledRow] });
        }
      });

      collector.on('end', async (collected) => {
        if (collected.size === 0) {
          const fine = Math.floor(Math.random() * 60) + 20;
          ctx.addBalance(thief.id, -fine);

          const timeoutEmbed = new EmbedBuilder()
            .setTitle('⌛ Too Slow')
            .setDescription(`You hesitated and the connection dropped — fined **${fine}** ${currency}.`)
            .setColor('#ef4444')
            .setFooter({ text: `${thief.username}'s new balance: ${ctx.getBalance(thief.id)}` });
          await interaction.editReply({ embeds: [timeoutEmbed], components: [] }).catch(() => {});
        }
      });
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('ecoconfig')
      .setDescription('[Restricted] Set the price of a shop item')
      .addStringOption(o => {
        o.setName('item').setDescription('Which item to reprice').setRequired(true);
        SHOP_ITEMS.forEach(item => o.addChoices({ name: item.name.replace(/^\S+\s/, ''), value: item.id }));
        return o;
      })
      .addIntegerOption(o => o.setName('price').setDescription('New price').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(interaction, ctx) {
      if (interaction.user.id !== ECONOMY_OWNER_ID) {
        return interaction.reply({ content: '❌ This command is restricted.', ephemeral: true });
      }
      const itemId = interaction.options.getString('item');
      const price = interaction.options.getInteger('price');
      const item = SHOP_ITEMS.find(i => i.id === itemId);
      if (!item) return interaction.reply({ content: '❌ Unknown item.', ephemeral: true });
      if (price < 0) return interaction.reply({ content: '❌ Price cannot be negative.', ephemeral: true });

      if (!ctx.botState.economy.shopPrices) ctx.botState.economy.shopPrices = {};
      ctx.botState.economy.shopPrices[itemId] = price;
      ctx.addAuditLog('ECONOMY_CONFIG', `${interaction.user.tag} set ${item.name} price to ${price}`);

      await interaction.reply(`✅ **${item.name}** is now **${price.toLocaleString()}** ${ctx.botState.economy.currencyName}.`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('inventory')
      .setDescription('Check how many protection shield charges you have'),
    async execute(interaction, ctx) {
      if (!ctx.botState.economy.enabled) return interaction.reply({ content: '❌ Economy is currently disabled.', ephemeral: true });
      const shields = ctx.getShields(interaction.user.id);
      const embed = new EmbedBuilder()
        .setTitle(`🎒 ${interaction.user.username}'s Inventory`)
        .setDescription(`🛡️ **${shields}** shield charge${shields === 1 ? '' : 's'} — each blocks one incoming \`/rob\` or \`/steal\` attempt.`)
        .setColor('#3b82f6');
      await interaction.reply({ embeds: [embed] });
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('transfer')
      .setDescription('Send coins to another player, no hacking required')
      .addUserOption(o => o.setName('user').setDescription('Who to send coins to').setRequired(true))
      .addIntegerOption(o => o.setName('amount').setDescription('How many coins to send').setRequired(true)),
    async execute(interaction, ctx) {
      if (!ctx.botState.economy.enabled) return interaction.reply({ content: '❌ Economy is currently disabled.', ephemeral: true });
      const sender = interaction.user;
      const recipient = interaction.options.getUser('user');
      const amount = interaction.options.getInteger('amount');
      const currency = ctx.botState.economy.currencyName;

      if (recipient.id === sender.id) return interaction.reply({ content: "❌ You can't send coins to yourself.", ephemeral: true });
      if (recipient.bot) return interaction.reply({ content: "❌ You can't send coins to a bot.", ephemeral: true });
      if (amount <= 0) return interaction.reply({ content: '❌ Amount must be positive.', ephemeral: true });

      const senderBalance = ctx.getBalance(sender.id);
      if (senderBalance < amount) {
        return interaction.reply({ content: `❌ You only have **${senderBalance.toLocaleString()}** ${currency}.`, ephemeral: true });
      }

      ctx.addBalance(sender.id, -amount);
      ctx.addBalance(recipient.id, amount);
      ctx.addAuditLog('ECONOMY_TRANSFER', `${sender.tag} sent ${amount} ${currency} to ${recipient.tag}`);

      await interaction.reply(`✅ Sent **${amount.toLocaleString()}** ${currency} to **${recipient.username}**.`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('crime')
      .setDescription('Pull off a riskier job for bigger money — higher payout, real chance of getting caught'),
    async execute(interaction, ctx) {
      if (!ctx.botState.economy.enabled) return interaction.reply({ content: '❌ Economy is currently disabled.', ephemeral: true });
      const userId = interaction.user.id;
      const cooldown = ctx.getCooldown(userId, 'crime');
      const currency = ctx.botState.economy.currencyName;

      if (Date.now() < cooldown) {
        const mins = Math.ceil((cooldown - Date.now()) / (60 * 1000));
        return interaction.reply({ content: `⏳ Keep a low profile — try again in ${mins}m.`, ephemeral: true });
      }

      ctx.setCooldown(userId, 'crime', 40 * 60 * 1000);

      const success = Math.random() < 0.65; // 65% success — riskier than /work but better payout
      if (success) {
        const earnings = Math.floor(Math.random() * 200) + 100; // 100-300
        ctx.addBalance(userId, earnings);
        await interaction.reply(`💰 The job went off without a hitch — you pulled in **${earnings}** ${currency}!`);
      } else {
        const fine = Math.floor(Math.random() * 120) + 50; // 50-170
        ctx.addBalance(userId, -fine);
        await interaction.reply(`🚔 You got caught red-handed — paid **${fine}** ${currency} in fines.`);
      }
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('coinflip')
      .setDescription('Bet coins on a coin flip — double or nothing')
      .addIntegerOption(o => o.setName('amount').setDescription('How many coins to bet').setRequired(true)),
    async execute(interaction, ctx) {
      if (!ctx.botState.economy.enabled) return interaction.reply({ content: '❌ Economy is currently disabled.', ephemeral: true });
      const userId = interaction.user.id;
      const amount = interaction.options.getInteger('amount');
      const currency = ctx.botState.economy.currencyName;

      if (amount <= 0) return interaction.reply({ content: '❌ Bet must be positive.', ephemeral: true });
      const balance = ctx.getBalance(userId);
      if (balance < amount) {
        return interaction.reply({ content: `❌ You only have **${balance.toLocaleString()}** ${currency}.`, ephemeral: true });
      }

      const win = Math.random() < 0.5;
      if (win) {
        ctx.addBalance(userId, amount);
        await interaction.reply(`🪙 **Heads!** You won — +**${amount.toLocaleString()}** ${currency}. New balance: **${ctx.getBalance(userId).toLocaleString()}**.`);
      } else {
        ctx.addBalance(userId, -amount);
        await interaction.reply(`🪙 **Tails.** You lost — -**${amount.toLocaleString()}** ${currency}. New balance: **${ctx.getBalance(userId).toLocaleString()}**.`);
      }
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('cooldowns')
      .setDescription('Check your remaining cooldowns for work, daily, crime, rob, and steal'),
    async execute(interaction, ctx) {
      const userId = interaction.user.id;
      const types = ['work', 'daily', 'crime', 'rob', 'steal'];
      const lines = types.map(type => {
        const cd = ctx.getCooldown(userId, type);
        const remaining = cd - Date.now();
        const status = remaining > 0 ? `⏳ ${Math.ceil(remaining / (60 * 1000))}m left` : '✅ Ready';
        return `**/${type}** — ${status}`;
      });
      const embed = new EmbedBuilder()
        .setTitle('⏱️ Your Cooldowns')
        .setDescription(lines.join('\n'))
        .setColor('#3b82f6');
      await interaction.reply({ embeds: [embed], ephemeral: true });
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('resetcooldown')
      .setDescription('[Restricted] Clear a user\'s economy cooldown')
      .addUserOption(o => o.setName('user').setDescription('User to reset').setRequired(true))
      .addStringOption(o => o.setName('type').setDescription('Which cooldown to clear').setRequired(true)
        .addChoices(
          { name: 'Work', value: 'work' },
          { name: 'Daily', value: 'daily' },
          { name: 'Crime', value: 'crime' },
          { name: 'Rob', value: 'rob' },
          { name: 'Steal', value: 'steal' },
          { name: 'All', value: 'all' }
        ))
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(interaction, ctx) {
      if (interaction.user.id !== ECONOMY_OWNER_ID) {
        return interaction.reply({ content: '❌ This command is restricted.', ephemeral: true });
      }
      const target = interaction.options.getUser('user');
      const type = interaction.options.getString('type');

      if (type === 'all') {
        ['work', 'daily', 'crime', 'rob', 'steal'].forEach(t => ctx.clearCooldown(target.id, t));
      } else {
        ctx.clearCooldown(target.id, type);
      }

      ctx.addAuditLog('ECONOMY_COOLDOWN_RESET', `${interaction.user.tag} cleared ${target.tag}'s ${type} cooldown`);
      await interaction.reply(`✅ Cleared **${target.username}**'s ${type === 'all' ? 'cooldowns' : `\`${type}\` cooldown`}.`);
    }
  },
];