const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');

module.exports = [
  // ---------------- Kick / Ban / Unban ----------------
  {
    data: new SlashCommandBuilder()
      .setName('kick')
      .setDescription('Kick a member')
      .addUserOption(o => o.setName('target').setDescription('Target user').setRequired(true))
      .addStringOption(o => o.setName('reason').setDescription('Reason'))
      .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),
    async execute(interaction, ctx) {
      const target = interaction.options.getUser('target');
      const reason = interaction.options.getString('reason') || 'No reason provided.';
      const member = await interaction.guild.members.fetch(target.id).catch(() => null);
      if (!member) return interaction.reply({ content: '❌ Member not found in this server.', ephemeral: true });
      if (!member.kickable) return interaction.reply({ content: '❌ I cannot kick this member (role hierarchy).', ephemeral: true });

      let dmSent = false;
      try {
        const embed = new EmbedBuilder()
          .setTitle('🥾 You Were Kicked')
          .setDescription(`You were kicked from **${interaction.guild.name}**.`)
          .addFields({ name: 'Reason', value: reason })
          .setColor('#f59e0b')
          .setTimestamp();
        await member.send({ embeds: [embed] });
        dmSent = true;
      } catch (e) { /* DMs closed */ }

      await member.kick(reason).catch(() => {});
      ctx.addAuditLog('KICK', `${interaction.user.tag} kicked ${target.tag} — ${reason}`);
      await interaction.reply(`🥾 Kicked **${target.tag}** — ${reason}${dmSent ? '' : ' ⚠️ (DM failed — user has DMs closed)'}`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('ban')
      .setDescription('Ban a member')
      .addUserOption(o => o.setName('target').setDescription('Target user').setRequired(true))
      .addStringOption(o => o.setName('reason').setDescription('Reason'))
      .addBooleanOption(o => o.setName('visible').setDescription('Show this to everyone in the channel? Default: yes'))
      .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
    async execute(interaction, ctx) {
      const target = interaction.options.getUser('target');
      const reason = interaction.options.getString('reason') || 'No reason provided.';
      const visible = interaction.options.getBoolean('visible');
      const ephemeral = visible === false; // defaults to visible (public) unless explicitly set to false
      const member = await interaction.guild.members.fetch(target.id).catch(() => null);
      if (member && !member.bannable) return interaction.reply({ content: '❌ I cannot ban this member (role hierarchy).', ephemeral: true });

      const record = ctx.addModerationAction({ type: 'ban', platform: 'discord', target: target.id, targetLabel: target.tag, reason, issuedBy: interaction.user.tag });
      const appealUrl = ctx.getCaseAppealUrl(record.id);

      // DM before the ban — can't reach them by DM after they're removed.
      let dmSent = false;
      if (member) {
        try {
          const embed = new EmbedBuilder()
            .setTitle('🔨 You Were Banned')
            .setDescription(`You were banned from **${interaction.guild.name}**.`)
            .addFields({ name: 'Reason', value: reason })
            .setColor('#ef4444')
            .setTimestamp();
          if (appealUrl) embed.addFields({ name: 'Appeal This Ban', value: appealUrl });
          await member.send({ embeds: [embed] });
          dmSent = true;
        } catch (e) { /* DMs closed */ }
      }

      await interaction.guild.members.ban(target.id, { reason }).catch(() => {});
      ctx.addAuditLog('BAN', `${interaction.user.tag} banned ${target.tag} — ${reason}`);
      await interaction.reply({ content: `🔨 Banned **${target.tag}** — ${reason}${dmSent ? '' : ' ⚠️ (DM failed — user has DMs closed)'}`, ephemeral });
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('unban')
      .setDescription('Unban a user by ID')
      .addStringOption(o => o.setName('userid').setDescription('Target User ID').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
    async execute(interaction, ctx) {
      const userId = interaction.options.getString('userid');
      try {
        await interaction.guild.members.unban(userId);
        ctx.addAuditLog('UNBAN', `${interaction.user.tag} unbanned ID ${userId}`);
        await interaction.reply(`✅ Unbanned user ID **${userId}**.`);
      } catch (err) {
        await interaction.reply({ content: `❌ Failed to unban: ${err.message}`, ephemeral: true });
      }
    }
  },

  // ---------------- Timeouts ----------------
  {
    data: new SlashCommandBuilder()
      .setName('timeout')
      .setDescription('Timeout/Mute a user in minutes')
      .addUserOption(o => o.setName('target').setDescription('Target user').setRequired(true))
      .addIntegerOption(o => o.setName('minutes').setDescription('Minutes to mute').setRequired(true))
      .addStringOption(o => o.setName('reason').setDescription('Reason'))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(interaction, ctx) {
      const target = interaction.options.getUser('target');
      const minutes = interaction.options.getInteger('minutes');
      const reason = interaction.options.getString('reason') || 'No reason provided.';
      const member = await interaction.guild.members.fetch(target.id).catch(() => null);
      if (!member) return interaction.reply({ content: '❌ Member not found.', ephemeral: true });
      if (!member.moderatable) return interaction.reply({ content: '❌ I cannot timeout this member (role hierarchy).', ephemeral: true });

      const record = ctx.addModerationAction({ type: 'mute', platform: 'discord', target: target.id, targetLabel: target.tag, reason, duration: `${minutes}m`, issuedBy: interaction.user.tag });
      const appealUrl = ctx.getCaseAppealUrl(record.id);

      let dmSent = false;
      try {
        const embed = new EmbedBuilder()
          .setTitle('⏱️ You Were Timed Out')
          .setDescription(`You were timed out in **${interaction.guild.name}** for ${minutes} minute(s).`)
          .addFields({ name: 'Reason', value: reason })
          .setColor('#f59e0b')
          .setTimestamp();
        if (appealUrl) embed.addFields({ name: 'Appeal This', value: appealUrl });
        await member.send({ embeds: [embed] });
        dmSent = true;
      } catch (e) { /* DMs closed */ }

      await member.timeout(minutes * 60 * 1000, reason);
      ctx.addAuditLog('TIMEOUT', `${interaction.user.tag} timed out ${target.tag} for ${minutes}m — ${reason}`);
      await interaction.reply(`⏱️ Timed out **${target.tag}** for ${minutes} minutes — ${reason}${dmSent ? '' : ' ⚠️ (DM failed — user has DMs closed)'}`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('untimeout')
      .setDescription('Remove timeout from a user')
      .addUserOption(o => o.setName('target').setDescription('Target user').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(interaction, ctx) {
      const target = interaction.options.getUser('target');
      const member = await interaction.guild.members.fetch(target.id).catch(() => null);
      if (!member) return interaction.reply({ content: '❌ Member not found.', ephemeral: true });

      await member.timeout(null);
      ctx.addAuditLog('UNTIMEOUT', `${interaction.user.tag} removed timeout from ${target.tag}`);
      await interaction.reply(`✅ Removed timeout from **${target.tag}**.`);
    }
  },

  // ---------------- Message Purging ----------------
  {
    data: new SlashCommandBuilder()
      .setName('purge')
      .setDescription('Bulk delete messages')
      .addIntegerOption(o => o.setName('amount').setDescription('Number of messages (1-100)').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
    async execute(interaction, ctx) {
      const amount = interaction.options.getInteger('amount');
      if (amount < 1 || amount > 100) return interaction.reply({ content: '❌ Amount must be between 1 and 100.', ephemeral: true });

      await interaction.deferReply({ ephemeral: true });
      const deleted = await interaction.channel.bulkDelete(amount, true).catch(() => null);
      ctx.addAuditLog('PURGE', `${interaction.user.tag} purged ${deleted ? deleted.size : 0} messages in #${interaction.channel.name}`);
      await interaction.editReply(`🧹 Deleted ${deleted ? deleted.size : 0} messages.`);
    }
  },

  // ---------------- Channel Lockdown ----------------
  {
    data: new SlashCommandBuilder()
      .setName('lock')
      .setDescription('Lock the current channel')
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
    async execute(interaction, ctx) {
      await interaction.channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: false });
      ctx.addAuditLog('LOCK', `${interaction.user.tag} locked #${interaction.channel.name}`);
      await interaction.reply(`🔒 Channel locked.`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('unlock')
      .setDescription('Unlock the current channel')
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
    async execute(interaction, ctx) {
      await interaction.channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: true });
      ctx.addAuditLog('UNLOCK', `${interaction.user.tag} unlocked #${interaction.channel.name}`);
      await interaction.reply(`🔓 Channel unlocked.`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('slowmode')
      .setDescription('Set slowmode in seconds')
      .addIntegerOption(o => o.setName('seconds').setDescription('Slowmode duration in seconds (0 to turn off)').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
    async execute(interaction, ctx) {
      const seconds = interaction.options.getInteger('seconds');
      await interaction.channel.setRateLimitPerUser(seconds);
      ctx.addAuditLog('SLOWMODE', `${interaction.user.tag} set slowmode to ${seconds}s in #${interaction.channel.name}`);
      await interaction.reply(seconds === 0 ? '✅ Slowmode disabled.' : `🐌 Slowmode set to ${seconds}s.`);
    }
  },

  // ---------------- Member Management ----------------
  {
    data: new SlashCommandBuilder()
      .setName('warn')
      .setDescription('Issue a formal warning to a user')
      .addUserOption(o => o.setName('target').setDescription('Target user').setRequired(true))
      .addStringOption(o => o.setName('reason').setDescription('Reason').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(interaction, ctx) {
      const target = interaction.options.getUser('target');
      const reason = interaction.options.getString('reason');
      const member = await interaction.guild.members.fetch(target.id).catch(() => null);

      const current = (ctx.userWarnings.get(target.id) || 0) + 1;
      ctx.userWarnings.set(target.id, current);

      const record = ctx.addModerationAction({ type: 'warn', platform: 'discord', target: target.id, targetLabel: target.tag, reason, issuedBy: interaction.user.tag });
      const appealUrl = ctx.getCaseAppealUrl(record.id);

      let dmSent = false;
      try {
        const embed = new EmbedBuilder()
          .setTitle('⚠️ Warning Received')
          .setDescription(`You were warned in **${interaction.guild.name}**.`)
          .addFields({ name: 'Reason', value: reason }, { name: 'Strike', value: `${current}/${ctx.botState.autoMod.maxWarnings}` })
          .setColor('#ffcc4d')
          .setTimestamp();
        if (appealUrl) embed.addFields({ name: 'Appeal This', value: appealUrl });
        await target.send({ embeds: [embed] });
        dmSent = true;
      } catch (e) { /* DMs closed */ }

      ctx.addAuditLog('WARNING', `${interaction.user.tag} warned ${target.tag} (${current}/${ctx.botState.autoMod.maxWarnings}) — ${reason}`);

      if (current >= ctx.botState.autoMod.maxWarnings && member && member.moderatable) {
        ctx.userWarnings.set(target.id, 0);
        const timeoutMs = ctx.botState.autoMod.timeoutHours * 60 * 60 * 1000;
        await member.timeout(timeoutMs, `Reached max warnings: ${reason}`);
        ctx.addAuditLog('TIMEOUT', `${target.tag} auto-timed out after reaching max warnings`);
        return interaction.reply(`⚠️ Warned **${target.tag}** [${current}/${ctx.botState.autoMod.maxWarnings}] — limit reached, timed out for ${ctx.botState.autoMod.timeoutHours}h.${dmSent ? '' : ' ⚠️ (DM failed — user has DMs closed)'}`);
      }

      await interaction.reply(`⚠️ Warned **${target.tag}** [${current}/${ctx.botState.autoMod.maxWarnings}] — ${reason}${dmSent ? '' : ' ⚠️ (DM failed — user has DMs closed)'}`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('nick')
      .setDescription('Change user nickname')
      .addUserOption(o => o.setName('target').setDescription('Target user').setRequired(true))
      .addStringOption(o => o.setName('nickname').setDescription('New nickname').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames),
    async execute(interaction, ctx) {
      const target = interaction.options.getUser('target');
      const nickname = interaction.options.getString('nickname');
      const member = await interaction.guild.members.fetch(target.id).catch(() => null);
      if (!member) return interaction.reply({ content: '❌ Member not found.', ephemeral: true });

      await member.setNickname(nickname).catch(err => { throw err; });
      ctx.addAuditLog('NICKNAME', `${interaction.user.tag} changed ${target.tag}'s nickname to "${nickname}"`);
      await interaction.reply(`✅ Changed **${target.tag}**'s nickname to "${nickname}".`);
    }
  },

  // ---------------- Role Management ----------------
  {
    data: new SlashCommandBuilder()
      .setName('role-add')
      .setDescription('Add role to a member')
      .addUserOption(o => o.setName('target').setDescription('Target user').setRequired(true))
      .addRoleOption(o => o.setName('role').setDescription('Role to grant').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
    async execute(interaction, ctx) {
      const target = interaction.options.getUser('target');
      const role = interaction.options.getRole('role');
      const member = await interaction.guild.members.fetch(target.id).catch(() => null);
      if (!member) return interaction.reply({ content: '❌ Member not found.', ephemeral: true });

      await member.roles.add(role);
      ctx.addAuditLog('ROLE_ADD', `${interaction.user.tag} added role "${role.name}" to ${target.tag}`);
      await interaction.reply(`✅ Added role **${role.name}** to **${target.tag}**.`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('role-remove')
      .setDescription('Remove role from a member')
      .addUserOption(o => o.setName('target').setDescription('Target user').setRequired(true))
      .addRoleOption(o => o.setName('role').setDescription('Role to remove').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
    async execute(interaction, ctx) {
      const target = interaction.options.getUser('target');
      const role = interaction.options.getRole('role');
      const member = await interaction.guild.members.fetch(target.id).catch(() => null);
      if (!member) return interaction.reply({ content: '❌ Member not found.', ephemeral: true });

      await member.roles.remove(role);
      ctx.addAuditLog('ROLE_REMOVE', `${interaction.user.tag} removed role "${role.name}" from ${target.tag}`);
      await interaction.reply(`✅ Removed role **${role.name}** from **${target.tag}**.`);
    }
  },

  // ---------------- Voice Moderation ----------------
  {
    data: new SlashCommandBuilder()
      .setName('voice-kick')
      .setDescription('Disconnect user from voice channel')
      .addUserOption(o => o.setName('target').setDescription('Target user').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.MoveMembers),
    async execute(interaction, ctx) {
      const target = interaction.options.getUser('target');
      const member = await interaction.guild.members.fetch(target.id).catch(() => null);
      if (!member || !member.voice.channel) return interaction.reply({ content: '❌ Member is not in a voice channel.', ephemeral: true });

      await member.voice.disconnect();
      ctx.addAuditLog('VOICE_KICK', `${interaction.user.tag} voice-kicked ${target.tag}`);
      await interaction.reply(`🔇 Disconnected **${target.tag}** from voice.`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('voice-mute')
      .setDescription('Server mute user in voice')
      .addUserOption(o => o.setName('target').setDescription('Target user').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.MuteMembers),
    async execute(interaction, ctx) {
      const target = interaction.options.getUser('target');
      const member = await interaction.guild.members.fetch(target.id).catch(() => null);
      if (!member) return interaction.reply({ content: '❌ Member not found.', ephemeral: true });

      await member.voice.setMute(true, `Muted by ${interaction.user.tag}`);
      ctx.addAuditLog('VOICE_MUTE', `${interaction.user.tag} voice-muted ${target.tag}`);
      await interaction.reply(`🔇 Server-muted **${target.tag}**.`);
    }
  },
  {
    data: new SlashCommandBuilder()
      .setName('voice-unmute')
      .setDescription('Server unmute user in voice')
      .addUserOption(o => o.setName('target').setDescription('Target user').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.MuteMembers),
    async execute(interaction, ctx) {
      const target = interaction.options.getUser('target');
      const member = await interaction.guild.members.fetch(target.id).catch(() => null);
      if (!member) return interaction.reply({ content: '❌ Member not found.', ephemeral: true });

      await member.voice.setMute(false, `Unmuted by ${interaction.user.tag}`);
      ctx.addAuditLog('VOICE_UNMUTE', `${interaction.user.tag} voice-unmuted ${target.tag}`);
      await interaction.reply(`🔊 Server-unmuted **${target.tag}**.`);
    }
  },
];