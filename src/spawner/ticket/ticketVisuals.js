const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');

function generateTicketEmbed(config) {
    const embed = new EmbedBuilder()
        .setTitle(config.title || 'Suporte')
        .setDescription(config.description || 'Escolha uma opção.')
        .setColor(config.color || 0x2B2D31);

    if (config.thumbnailUrl && config.thumbnailUrl.startsWith('http')) embed.setThumbnail(config.thumbnailUrl);
    if (config.bannerUrl && config.bannerUrl.startsWith('http')) embed.setImage(config.bannerUrl);

    // Usa o footer personalizado
    embed.setFooter({ text: config.footerText || 'Sistema de Suporte Inteligente' });
    
    return embed;
}

function generateTicketMenu(config) {
    const options = (config.categories && config.categories.length > 0) 
        ? config.categories.map(cat => ({
            label: cat.label,
            description: cat.description || '',
            value: cat.value || cat.label.toLowerCase().replace(/ /g, '_'),
            emoji: cat.emoji || '🎫'
        }))
        : [{ label: 'Suporte Geral', description: 'Fale com a equipe', value: 'default_support', emoji: '🎫' }];

    const select = new StringSelectMenuBuilder()
        .setCustomId('ticket_open_select')
        .setPlaceholder(config.placeholder || 'Selecione uma categoria...')
        .addOptions(options);

    return new ActionRowBuilder().addComponents(select);
}

module.exports = { generateTicketEmbed, generateTicketMenu };