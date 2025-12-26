const { SlashCommandBuilder } = require('discord.js');
const { Key } = require('../../database/models');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('gerarkey')
        .setDescription('🔑 [Admin] Gera uma nova key de acesso')
        .addStringOption(option => option.setName('dias').setDescription('Quantidade de dias').setRequired(true)),
        
    async execute(interaction) {
        if (interaction.user.id !== process.env.ADMIN_ID) return interaction.reply({ content: '⛔ Sem permissão.', ephemeral: true });

        const days = parseInt(interaction.options.getString('dias'));
        const code = `KEY-${Math.random().toString(36).substr(2, 6).toUpperCase()}-${days}D`;

        await Key.create({ code, days });
        await interaction.reply({ content: `✅ **Key Gerada com Sucesso!**\n\n🔑 Código: \`${code}\`\n📅 Duração: **${days} Dias**`, ephemeral: true });
    }
};