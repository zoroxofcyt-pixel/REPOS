const { SlashCommandBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
const { ClientBot } = require('../../database/models');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('renovar') // Mudei de "atualizarkey" para "renovar" (mais curto)
        .setDescription('🔄 Renove a licença de um bot existente'),

    async execute(interaction) {
        const myBots = await ClientBot.find({ ownerId: interaction.user.id });
        
        if (myBots.length === 0) return interaction.reply({ content: '❌ Você não possui bots registrados.', ephemeral: true });

        const options = myBots.map(bot => ({
            label: bot.botTag || `Token: ${bot.token.slice(0, 5)}...`,
            description: `Vence em: ${bot.expiresAt.toLocaleDateString()}`,
            value: bot.token
        }));

        const row = new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
                .setCustomId('menu_renew_bot')
                .setPlaceholder('Selecione o bot para renovar')
                .addOptions(options)
        );

        await interaction.reply({ content: '👇 **Selecione qual bot você deseja renovar:**', components: [row], ephemeral: true });
    }
};