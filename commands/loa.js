const { SlashCommandBuilder } = require('discord.js');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

module.exports = [
  {
    data: new SlashCommandBuilder()
      .setName('loa')
      .setDescription('Leave of Absence system')
      .addSubcommand(sub => sub
        .setName('submit')
        .setDescription('Submit a leave of absence request for staff review')
        .addStringOption(o => o.setName('start').setDescription('Start date (YYYY-MM-DD)').setRequired(true))
        .addStringOption(o => o.setName('end').setDescription('End date (YYYY-MM-DD)').setRequired(true))
        .addStringOption(o => o.setName('reason').setDescription('Why are you taking leave?').setRequired(true))
      ),
    async execute(interaction, ctx) {
      if (interaction.options.getSubcommand() !== 'submit') return;

      const start = interaction.options.getString('start');
      const end = interaction.options.getString('end');
      const reason = interaction.options.getString('reason');

      if (!DATE_REGEX.test(start) || !DATE_REGEX.test(end)) {
        return interaction.reply({ content: '❌ Dates must be in YYYY-MM-DD format, e.g. `2026-08-10`.', ephemeral: true });
      }

      const startDate = new Date(start);
      const endDate = new Date(end);
      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        return interaction.reply({ content: '❌ Could not parse those dates — use YYYY-MM-DD.', ephemeral: true });
      }
      if (endDate < startDate) {
        return interaction.reply({ content: '❌ End date must be on or after the start date.', ephemeral: true });
      }

      await interaction.deferReply({ ephemeral: true });

      await ctx.submitLoaRequest({
        userId: interaction.user.id,
        userTag: interaction.user.tag,
        startDate: start,
        endDate: end,
        reason
      });

      await interaction.editReply(`✅ Your LOA request (**${start}** → **${end}**) has been submitted for staff review. You'll get a DM once it's reviewed.`);
    }
  }
];