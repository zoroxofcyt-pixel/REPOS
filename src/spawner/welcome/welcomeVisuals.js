const { EmbedBuilder } = require('discord.js');

// Função auxiliar para substituir variáveis
function parseText(text, member) {
    if (!text) return '';
    return text
        .replace(/{user}/g, `<@${member.id}>`)
        .replace(/{username}/g, member.user.username)
        .replace(/{server}/g, member.guild.name)
        .replace(/{count}/g, member.guild.memberCount);
}

function generateWelcomeEmbed(config, member, type = 'join') {
    const isJoin = type === 'join';
    
    const title = isJoin ? config.joinTitle : config.leaveTitle;
    const desc = isJoin ? config.joinDescription : config.leaveDescription;
    const image = isJoin ? config.joinImage : config.leaveImage;

    const embed = new EmbedBuilder()
        .setTitle(parseText(title, member))
        .setDescription(parseText(desc, member))
        .setColor(config.color || 0xFEE75C)
        .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 256 })) // Foto do membro na direita
        .setFooter({ text: config.footerText || 'Sistema de Logs' })
        .setTimestamp();

    // Adiciona Banner se tiver
    if (image && image.startsWith('http')) {
        embed.setImage(image);
    }

    return embed;
}

// Gera apenas um preview para o painel de configuração (sem membro real)
function generatePreviewEmbed(config) {
    const embed = new EmbedBuilder()
        .setTitle(config.joinTitle.replace(/{server}/g, 'Servidor Exemplo'))
        .setDescription(config.joinDescription.replace(/{user}/g, '@Usuario').replace(/{count}/g, '100'))
        .setColor(config.color)
        .setFooter({ text: config.footerText + ' (PREVIEW)' });

    if (config.joinImage) embed.setImage(config.joinImage);
    
    return embed;
}

module.exports = { generateWelcomeEmbed, generatePreviewEmbed };