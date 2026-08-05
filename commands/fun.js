const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

const EIGHTBALL_RESPONSES = [
  'It is certain.', 'Without a doubt.', 'Yes, definitely.', 'You may rely on it.',
  'As I see it, yes.', 'Most likely.', 'Outlook good.', 'Signs point to yes.',
  'Reply hazy, try again.', 'Ask again later.', 'Better not tell you now.', 'Cannot predict now.',
  "Don't count on it.", 'My reply is no.', 'My sources say no.', 'Outlook not so good.', 'Very doubtful.'
];

module.exports = [
  {
    data: new SlashCommandBuilder()
      .setName('roll')
      .setDescription('Roll a random dice')
      .addIntegerOption(o => o.setName('sides').setDescription('Max number (default 6)')),
    async execute(interaction) {
      const sides = interaction.options.getInteger('sides') || 6;
      const result = Math.floor(Math.random() * sides) + 1;
      await interaction.reply(`🎲 You rolled a **${result}** (out of ${sides}).`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('8ball')
      .setDescription('Ask the magic 8ball a question')
      .addStringOption(o => o.setName('question').setDescription('Your question').setRequired(true)),
    async execute(interaction, ctx) {
      const question = interaction.options.getString('question');
      const result = ctx.inspectMessage(question);
      if (result.violated) {
        return interaction.reply({ content: `❌ That question would violate AutoMod (${result.reason}).`, ephemeral: true });
      }
      const answer = EIGHTBALL_RESPONSES[Math.floor(Math.random() * EIGHTBALL_RESPONSES.length)];
      const embed = new EmbedBuilder().setTitle('🎱 Magic 8-Ball').addFields(
        { name: 'Question', value: question },
        { name: 'Answer', value: answer }
      ).setColor('#6366f1');
      await interaction.reply({ embeds: [embed] });
    }
  },
  {
    data: new SlashCommandBuilder().setName('coinflip').setDescription('Flip a coin (Heads/Tails)'),
    async execute(interaction) {
      const result = Math.random() < 0.5 ? 'Heads' : 'Tails';
      await interaction.reply(`🪙 The coin landed on **${result}**!`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('rps')
      .setDescription('Play Rock, Paper, Scissors')
      .addStringOption(o => o.setName('choice').setDescription('Rock, Paper, or Scissors').setRequired(true)
        .addChoices({ name: 'Rock', value: 'rock' }, { name: 'Paper', value: 'paper' }, { name: 'Scissors', value: 'scissors' })),
    async execute(interaction) {
      const options = ['rock', 'paper', 'scissors'];
      const userChoice = interaction.options.getString('choice').toLowerCase();
      const botChoice = options[Math.floor(Math.random() * options.length)];

      let outcome;
      if (userChoice === botChoice) outcome = "It's a tie!";
      else if (
        (userChoice === 'rock' && botChoice === 'scissors') ||
        (userChoice === 'paper' && botChoice === 'rock') ||
        (userChoice === 'scissors' && botChoice === 'paper')
      ) outcome = 'You win! 🎉';
      else outcome = 'I win! 🤖';

      await interaction.reply(`You chose **${userChoice}**, I chose **${botChoice}**. ${outcome}`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('avatar')
      .setDescription('Display user avatar')
      .addUserOption(o => o.setName('user').setDescription('User')),
    async execute(interaction) {
      const user = interaction.options.getUser('user') || interaction.user;
      const embed = new EmbedBuilder().setTitle(`${user.tag}'s Avatar`).setImage(user.displayAvatarURL({ size: 512 })).setColor('#6366f1');
      await interaction.reply({ embeds: [embed] });
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('userinfo')
      .setDescription('Display user details')
      .addUserOption(o => o.setName('user').setDescription('User')),
    async execute(interaction) {
      const user = interaction.options.getUser('user') || interaction.user;
      const member = await interaction.guild.members.fetch(user.id).catch(() => null);
      const embed = new EmbedBuilder()
        .setTitle(`${user.tag}`)
        .setThumbnail(user.displayAvatarURL())
        .addFields(
          { name: 'User ID', value: user.id, inline: true },
          { name: 'Account Created', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:D>`, inline: true },
          { name: 'Joined Server', value: member ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:D>` : 'N/A', inline: true },
          { name: 'Roles', value: member ? member.roles.cache.filter(r => r.id !== interaction.guild.id).map(r => r.name).join(', ') || 'None' : 'N/A' }
        )
        .setColor('#6366f1');
      await interaction.reply({ embeds: [embed] });
    }
  },
  {
    data: new SlashCommandBuilder().setName('serverinfo').setDescription('Display Apex Roleplay server stats'),
    async execute(interaction) {
      const guild = interaction.guild;
      const embed = new EmbedBuilder()
        .setTitle(guild.name)
        .setThumbnail(guild.iconURL())
        .addFields(
          { name: 'Members', value: `${guild.memberCount}`, inline: true },
          { name: 'Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`, inline: true },
          { name: 'Owner', value: `<@${guild.ownerId}>`, inline: true },
          { name: 'Roles', value: `${guild.roles.cache.size}`, inline: true },
          { name: 'Channels', value: `${guild.channels.cache.size}`, inline: true }
        )
        .setColor('#6366f1');
      await interaction.reply({ embeds: [embed] });
    }
  },
  {
    data: new SlashCommandBuilder().setName('meme').setDescription('Fetch a random meme'),
    async execute(interaction) {
      await interaction.deferReply();
      try {
        const res = await fetch('https://meme-api.com/gimme');
        const data = await res.json();
        if (!data.url) throw new Error('No meme returned.');
        const embed = new EmbedBuilder().setTitle(data.title || 'Random Meme').setImage(data.url).setColor('#6366f1');
        await interaction.editReply({ embeds: [embed] });
      } catch (err) {
        await interaction.editReply('❌ Could not fetch a meme right now, try again later.');
      }
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('say')
      .setDescription('Make bot repeat message')
      .addStringOption(o => o.setName('message').setDescription('Message text').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(interaction, ctx) {
      const message = interaction.options.getString('message');

      // The bot posting this is never scanned by the normal AutoMod message
      // check (bot-authored messages are skipped) — so without checking it
      // here, /say would be a wide-open way to post anything, filter-free.
      const result = ctx.inspectMessage(message);
      if (result.violated) {
        ctx.addAuditLog('SAY_BLOCKED', `${interaction.user.tag} tried to /say something AutoMod would have blocked (${result.reason})`);
        return interaction.reply({ content: `❌ That message would violate AutoMod (${result.reason}) — not sending it.`, ephemeral: true });
      }

      await interaction.reply({ content: '✅ Sent.', ephemeral: true });
      await interaction.channel.send(message);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('rate')
      .setDescription('Rate something out of 10')
      .addStringOption(o => o.setName('thing').setDescription('Thing to rate').setRequired(true)),
    async execute(interaction, ctx) {
      const thing = interaction.options.getString('thing');
      const result = ctx.inspectMessage(thing);
      if (result.violated) {
        return interaction.reply({ content: `❌ That would violate AutoMod (${result.reason}).`, ephemeral: true });
      }
      const rating = Math.floor(Math.random() * 11);
      await interaction.reply(`I'd rate **${thing}** a **${rating}/10**.`);
    }
  },
  {
    data: new SlashCommandBuilder().setName('ping').setDescription('Check bot ping latency'),
    async execute(interaction) {
      const sent = await interaction.reply({ content: '🏓 Pinging...', fetchReply: true });
      const latency = sent.createdTimestamp - interaction.createdTimestamp;
      await interaction.editReply(`🏓 Pong! Latency: **${latency}ms** | API: **${Math.round(interaction.client.ws.ping)}ms**`);
    }
  },
  {
    data: new SlashCommandBuilder().setName('roll-rp').setDescription('Roll D20 for Roleplay skill checks'),
    async execute(interaction) {
      const result = Math.floor(Math.random() * 20) + 1;
      await interaction.reply(`🎲 **${interaction.user.username}** rolled a D20 skill check: **${result}/20**`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('hug')
      .setDescription('Send a hug to someone')
      .addUserOption(o => o.setName('user').setDescription('User').setRequired(true)),
    async execute(interaction) {
      const user = interaction.options.getUser('user');
      await interaction.reply(`🤗 **${interaction.user.username}** hugs **${user.username}**!`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('slap')
      .setDescription('Playfully slap someone')
      .addUserOption(o => o.setName('user').setDescription('User').setRequired(true)),
    async execute(interaction) {
      const user = interaction.options.getUser('user');
      await interaction.reply(`👋 **${interaction.user.username}** slaps **${user.username}**!`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('pat')
      .setDescription('Pat someone on the head')
      .addUserOption(o => o.setName('user').setDescription('User').setRequired(true)),
    async execute(interaction) {
      const user = interaction.options.getUser('user');
      await interaction.reply(`✋ **${interaction.user.username}** pats **${user.username}** on the head!`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('poll')
      .setDescription('Create a quick yes/no poll')
      .addStringOption(o => o.setName('topic').setDescription('Poll Topic').setRequired(true)),
    async execute(interaction, ctx) {
      const topic = interaction.options.getString('topic');
      const result = ctx.inspectMessage(topic);
      if (result.violated) {
        return interaction.reply({ content: `❌ That poll topic would violate AutoMod (${result.reason}).`, ephemeral: true });
      }
      const embed = new EmbedBuilder().setTitle('📊 Poll').setDescription(topic).setColor('#6366f1').setFooter({ text: `Started by ${interaction.user.tag}` });
      await interaction.reply({ embeds: [embed] });
      const msg = await interaction.fetchReply();
      await msg.react('✅');
      await msg.react('❌');
    }
  },
];