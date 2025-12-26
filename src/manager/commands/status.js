const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { ClientBot } = require('../../database/models');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('status')
        .setDescription('📊 [Admin] Mostra o status do Sistema Turbo'),
    
    async execute(interaction, client) {
        // Acesso ao ProcessHandler que injetamos no index.js
        const handler = client.processHandler;
        const runningBots = handler.getRunningBots();
        const totalBots = await ClientBot.countDocuments();

        const embed = new EmbedBuilder()
            .setTitle('🔥 Bot Farm Manager - Status Turbo')
            .setColor(0x00FF00)
            .addFields(
                { name: '💻 Sistema', value: 'Online', inline: true },
                { name: '🤖 Bots Totais', value: `${totalBots}`, inline: true },
                { name: '🚀 Processos Ativos', value: `${runningBots.length}`, inline: true },
                { name: '🌐 Painel Web', value: 'http://localhost:3000', inline: false }
            )
            .setFooter({ text: 'Bot Farm Enterprise © 2025' });

        await interaction.reply({ embeds: [embed] });
    },
};