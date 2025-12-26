const { AttachmentBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const Canvas = require('canvas');

// Função auxiliar para quebrar texto (Word Wrap)
function wrapText(context, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';

    for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        const metrics = context.measureText(testLine);
        const testWidth = metrics.width;
        if (testWidth > maxWidth && n > 0) {
            context.fillText(line, x, y);
            line = words[n] + ' ';
            y += lineHeight;
        } else {
            line = testLine;
        }
    }
    context.fillText(line, x, y);
    return y; // Retorna a altura final
}

// 1. Gera o Card da Sugestão (Imagem)
async function generateSuggestionCard(member, text, config) {
    const width = 800;
    const padding = 40;
    
    // Calcula altura dinâmica baseada no texto (simplificado)
    // Para um sistema robusto, idealmente medimos antes, mas vamos fixar uma altura segura ou dinâmica simples
    const estimatedHeight = 300 + (text.length / 2); 
    const height = Math.min(Math.max(estimatedHeight, 300), 800); // Mínimo 300px, Máximo 800px

    const canvas = Canvas.createCanvas(width, height);
    const ctx = canvas.getContext('2d');

    // Fundo
    ctx.fillStyle = config.cardColor || '#2B2D31';
    ctx.beginPath();
    ctx.roundRect(0, 0, width, height, 30); // Bordas arredondadas
    ctx.fill();

    // Cabeçalho (Avatar + Nome)
    const avatarSize = 80;
    const avatarX = padding;
    const avatarY = padding;

    // Desenha Avatar (Círculo)
    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2, true);
    ctx.closePath();
    ctx.clip();
    
    try {
        const avatarURL = member.user.displayAvatarURL({ extension: 'png' });
        const avatar = await Canvas.loadImage(avatarURL);
        ctx.drawImage(avatar, avatarX, avatarY, avatarSize, avatarSize);
    } catch (e) {
        // Fallback se falhar avatar
        ctx.fillStyle = '#5865F2';
        ctx.fill();
    }
    ctx.restore();

    // Nome do Usuário
    ctx.font = 'bold 35px Sans';
    ctx.fillStyle = config.textColor || '#FFFFFF';
    ctx.fillText(member.user.username, avatarX + avatarSize + 20, avatarY + 35);

    // Data/ID (Pequeno embaixo do nome)
    ctx.font = '20px Sans';
    ctx.fillStyle = '#AAAAAA';
    ctx.fillText(`ID: ${member.id} • ${new Date().toLocaleDateString('pt-BR')}`, avatarX + avatarSize + 20, avatarY + 70);

    // Texto da Sugestão
    ctx.font = '28px Sans';
    ctx.fillStyle = config.textColor || '#FFFFFF';
    const textStartY = avatarY + avatarSize + 50;
    wrapText(ctx, text, padding, textStartY, width - (padding * 2), 40);

    // Barra Lateral Decorativa (Estilo Ticket)
    ctx.fillStyle = '#5865F2'; // Cor Blurple Discord
    ctx.fillRect(0, 0, 10, height); // Faixa lateral esquerda

    return new AttachmentBuilder(canvas.toBuffer(), { name: 'suggestion.png' });
}

// 2. Gera o Painel Fixo (Botão Sugerir)
function generatePanelEmbed(config) {
    const embed = new EmbedBuilder()
        .setTitle(config.panelTitle)
        .setDescription(config.panelDesc)
        .setColor(config.cardColor || '#2B2D31')
        .setFooter({ text: 'Sistema de Sugestões' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_sug_open')
            .setLabel('Nova Sugestão')
            .setEmoji('💡')
            .setStyle(ButtonStyle.Primary)
    );

    return { embeds: [embed], components: [row] };
}

module.exports = { generateSuggestionCard, generatePanelEmbed };