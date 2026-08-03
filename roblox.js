const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = [
  {
    data: new SlashCommandBuilder()
      .setName('remoteban')
      .setDescription('Bans a player from the Roblox game remotely')
      .addStringOption(option =>
        option.setName('username')
          .setDescription('The Roblox username to ban')
          .setRequired(true))
      .addStringOption(option =>
        option.setName('reason')
          .setDescription('Reason for the ban')
          .setRequired(false))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(interaction, ctx) {
      const username = interaction.options.getString('username');
      const reason = interaction.options.getString('reason') || 'Banned via Discord command.';

      await interaction.deferReply();

      try {
        await ctx.publishToRoblox('ban', username, reason);
        ctx.addAuditLog('ROBLOX_BAN', `${interaction.user.tag} banned "${username}" via /remoteban — ${reason}`);
        await interaction.editReply(`✅ Ban published for **${username}** — this takes effect the next time they're in a live, published game (does not work while the game is only running in Studio).\nReason: ${reason}`);
      } catch (err) {
        await interaction.editReply(`❌ Failed to publish ban: ${err.message}`);
      }
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('remoteunban')
      .setDescription('Removes a ban from the Roblox game remotely')
      .addStringOption(option =>
        option.setName('username')
          .setDescription('The Roblox username or UserId to unban')
          .setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(interaction, ctx) {
      const username = interaction.options.getString('username');

      await interaction.deferReply();

      try {
        await ctx.publishToRoblox('unban', username, null);
        ctx.addAuditLog('ROBLOX_UNBAN', `${interaction.user.tag} unbanned "${username}" via /remoteunban`);
        await interaction.editReply(`✅ Unban published for **${username}** — takes effect the next time they try to join a live, published game.`);
      } catch (err) {
        await interaction.editReply(`❌ Failed to publish unban: ${err.message}`);
      }
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('remotekick')
      .setDescription('Kicks a player from the Roblox game remotely')
      .addStringOption(option =>
        option.setName('username')
          .setDescription('The Roblox username to kick')
          .setRequired(true))
      .addStringOption(option =>
        option.setName('reason')
          .setDescription('Reason for the kick')
          .setRequired(false))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(interaction, ctx) {
      const username = interaction.options.getString('username');
      const reason = interaction.options.getString('reason') || 'No reason specified.';

      await interaction.deferReply();

      try {
        await ctx.publishToRoblox('kick', username, reason);
        ctx.addAuditLog('ROBLOX_KICK', `${interaction.user.tag} kicked "${username}" via /remotekick — ${reason}`);
        await interaction.editReply(`✅ Kick published for **${username}** — only takes effect if they are currently in a live, published game.\nReason: ${reason}`);
      } catch (err) {
        await interaction.editReply(`❌ Failed to publish kick: ${err.message}`);
      }
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('remotemute')
      .setDescription('Mutes a player in the Roblox game remotely')
      .addStringOption(option =>
        option.setName('username')
          .setDescription('The Roblox username to mute')
          .setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(interaction, ctx) {
      const username = interaction.options.getString('username');

      await interaction.deferReply();

      try {
        await ctx.publishToRoblox('mute', username, null);
        ctx.addAuditLog('ROBLOX_MUTE', `${interaction.user.tag} muted "${username}" via /remotemute`);
        await interaction.editReply(`🔇 Mute published for **${username}**.`);
      } catch (err) {
        await interaction.editReply(`❌ Failed to publish mute: ${err.message}`);
      }
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('remoteunmute')
      .setDescription('Unmutes a player in the Roblox game remotely')
      .addStringOption(option =>
        option.setName('username')
          .setDescription('The Roblox username to unmute')
          .setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(interaction, ctx) {
      const username = interaction.options.getString('username');

      await interaction.deferReply();

      try {
        await ctx.publishToRoblox('unmute', username, null);
        ctx.addAuditLog('ROBLOX_UNMUTE', `${interaction.user.tag} unmuted "${username}" via /remoteunmute`);
        await interaction.editReply(`🔊 Unmute published for **${username}**.`);
      } catch (err) {
        await interaction.editReply(`❌ Failed to publish unmute: ${err.message}`);
      }
    }
  },

  {
    data: new SlashCommandBuilder()
      .setName('remoteannounce')
      .setDescription('Sends a banner announcement to everyone in the live Roblox game')
      .addStringOption(option =>
        option.setName('message')
          .setDescription('Announcement text')
          .setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(interaction, ctx) {
      const message = interaction.options.getString('message');

      await interaction.deferReply();

      try {
        await ctx.publishToRoblox('announce', null, message);
        ctx.addAuditLog('ROBLOX_ANNOUNCE', `${interaction.user.tag} announced via /remoteannounce: "${message}"`);
        await interaction.editReply(`📢 Announcement published to the live game:\n> ${message}`);
      } catch (err) {
        await interaction.editReply(`❌ Failed to publish announcement: ${err.message}`);
      }
    }
  }
];