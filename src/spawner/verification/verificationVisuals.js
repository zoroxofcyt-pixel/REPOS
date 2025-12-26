const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

function generateVerifyPanel(config) {
    const embed = new EmbedBuilder()
        .setTitle(config.title || 'Verificação')
        .setDescription(config.description || 'Clique abaixo para se verificar.')
        .setColor(config.color || 0x00FF00);

    // Banner
    if (config.image && config.image.startsWith('http')) {
        embed.setImage(config.image);
    }
    
    // Logo Pequena (Thumbnail)
    if (config.thumbnailUrl && config.thumbnailUrl.startsWith('http')) {
        embed.setThumbnail(config.thumbnailUrl);
    }
    
    // Footer Editável
    embed.setFooter({ text: config.footerText || 'Sistema de Segurança' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_verify_start')
            .setLabel(config.btnLabel || 'Verificar')
            .setEmoji(config.btnEmoji || '✅')
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId('btn_verify_why')
            .setLabel(config.btnWhyLabel || 'Ajuda?') // Texto Editável
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('❓')
    );

    return { embeds: [embed], components: [row] };
}

function generateCaptchaPanel(captchaCode) {
    const embed = new EmbedBuilder()
        .setTitle('🛡️ Verificação de Humanidade')
        .setDescription(`Selecione a opção abaixo que corresponde ao código:\n\n# \` ${captchaCode} \`\n\n_Você tem 60 segundos._`)
        .setColor(0x2B2D31);

    return embed;
}

module.exports = { generateVerifyPanel, generateCaptchaPanel };