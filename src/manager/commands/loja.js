const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { ShopConfig } = require('../../database/models');

module.exports = {
    data: new SlashCommandBuilder().setName('loja').setDescription('🛒 Abra o painel de compra'),

    async execute(interaction) {
        const config = await ShopConfig.findOne({}) || { price: 25, title: 'Bot Farm', days: 30 };

        const embed = new EmbedBuilder()
            .setTitle(`🛒 ${config.title}`)
            .setDescription(`Automatize seu servidor com nossa tecnologia.\n\n💎 **Benefícios:**\n- Bot Próprio (Nome/Foto)\n- Sistema de Banimentos Sync\n- Painel Web (Discord)\n- Suporte 24/7\n\n💰 **Valor:** R$${config.price.toFixed(2)} / ${config.days} dias`)
            .setColor(0x00FF00)
            .setImage('https://media.discordapp.net/attachments/1000/banner_loja.png'); // Coloque um banner seu aqui

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('btn_buy_start').setLabel('Comprar Assinatura').setStyle(ButtonStyle.Success).setEmoji('💳')
        );

        await interaction.reply({ embeds: [embed], components: [row] });
    }
};