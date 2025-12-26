const { 
    ActionRowBuilder, ButtonBuilder, ButtonStyle, 
    ModalBuilder, TextInputBuilder, TextInputStyle, 
    AttachmentBuilder, EmbedBuilder
} = require('discord.js');
const Canvas = require('canvas');

const reviewCache = new Map();

// --- FUNÇÕES GRÁFICAS (Mantidas do Design Minimalista Premium) ---

function roundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let lineCount = 0;
    for(let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && n > 0) {
            ctx.fillText(line, x, y);
            line = words[n] + ' ';
            y += lineHeight;
            lineCount++;
        } else { line = testLine; }
        if (lineCount > 4) { line = line.substring(0, line.length - 3) + "..."; break; }
    }
    ctx.fillText(line, x, y);
}

function drawAbstractBackground(ctx, width, height) {
    ctx.fillStyle = '#0f1014';
    ctx.fillRect(0, 0, width, height);
    const g1 = ctx.createRadialGradient(0, 0, 0, 100, 100, 600);
    g1.addColorStop(0, 'rgba(64, 224, 208, 0.15)'); g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, width, height);
    const g2 = ctx.createRadialGradient(width, height, 0, width-100, height-100, 600);
    g2.addColorStop(0, 'rgba(138, 43, 226, 0.15)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, width, height);
}

// 1. GERADOR DO PAINEL
async function generatePanelImage(title, subtitle) {
    const width = 800; const height = 250;
    const canvas = Canvas.createCanvas(width, height); const ctx = canvas.getContext('2d');
    drawAbstractBackground(ctx, width, height);
    
    ctx.fillStyle = '#5865F2'; ctx.shadowColor = '#5865F2'; ctx.shadowBlur = 15;
    roundedRect(ctx, 30, 50, 6, 150, 3); ctx.fill(); ctx.shadowBlur = 0;

    ctx.font = 'bold 48px sans-serif'; ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'left';
    ctx.fillText(title, 60, 110);

    ctx.font = '24px sans-serif'; ctx.fillStyle = '#B9BBBE';
    wrapText(ctx, subtitle, 60, 160, 700, 32);

    return new AttachmentBuilder(canvas.toBuffer(), { name: `panel-${Date.now()}.png` });
}

// 2. GERADOR DO CARTÃO DE REVIEW
async function generateReviewCard(user, text, stars) {
    const width = 800; const height = 280;
    const canvas = Canvas.createCanvas(width, height); const ctx = canvas.getContext('2d');
    drawAbstractBackground(ctx, width, height);

    ctx.fillStyle = '#18191c'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 20;
    roundedRect(ctx, 20, 20, width - 40, height - 40, 15); ctx.fill(); ctx.shadowBlur = 0;

    try {
        const avatar = await Canvas.loadImage(user.displayAvatarURL({ extension: 'png', forceStatic: true, size: 256 }));
        ctx.save(); ctx.beginPath(); ctx.arc(100, 100, 50, 0, Math.PI * 2, true); ctx.closePath(); ctx.clip();
        ctx.drawImage(avatar, 50, 50, 100, 100); ctx.restore();
    } catch (e) {}

    ctx.font = 'bold 30px sans-serif'; ctx.fillStyle = '#FFFFFF';
    ctx.fillText(user.username, 170, 85);

    const rate = parseInt(stars);
    const starFull = '★'; const starEmpty = '☆';
    let starColor = '#FFD700';
    if (rate === 5) starColor = '#2ECC71'; 
    if (rate <= 2) starColor = '#E74C3C'; 

    ctx.fillStyle = starColor; ctx.font = '30px sans-serif';
    let starX = 170;
    for (let i = 0; i < 5; i++) {
        const char = i < rate ? starFull : starEmpty;
        ctx.fillText(char, starX, 125);
        starX += 35;
    }
    
    ctx.font = 'bold 18px sans-serif'; ctx.fillStyle = '#72767d';
    ctx.fillText(`(${rate}.0)`, starX + 10, 123);

    ctx.strokeStyle = '#2f3136'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(50, 170); ctx.lineTo(width - 50, 170); ctx.stroke();

    ctx.font = 'italic 24px sans-serif'; ctx.fillStyle = '#dcddde';
    wrapText(ctx, `"${text}"`, 50, 215, 700, 30);

    return new AttachmentBuilder(canvas.toBuffer(), { name: `review-${Date.now()}.png` });
}

// --- COMANDOS E LÓGICA ---

async function configureFeedback(interaction, dbData) {
    const canal = interaction.options.getChannel('canal');
    const titulo = interaction.options.getString('titulo');
    const mensagem = interaction.options.getString('mensagem');
    
    if (canal) dbData.config.feedbackChannelId = canal.id;
    if (titulo) dbData.config.feedbackTitle = titulo;
    if (mensagem) dbData.config.feedbackMessage = mensagem;
    
    await dbData.save();
    await interaction.reply({ content: '✅ **Configuração Salva!**', ephemeral: true });
}

async function sendFeedbackPanel(interaction, dbData) {
    await interaction.deferReply();
    await interaction.channel.sendTyping();

    const title = dbData.config.feedbackTitle || 'Avaliações';
    const msg = dbData.config.feedbackMessage || 'Sua opinião ajuda a comunidade a crescer.\nDeixe seu feedback abaixo.';

    const attachment = await generatePanelImage(title, msg);

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('btn_feed_start')
            .setLabel('Avaliar')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('💭')
    );

    await interaction.channel.send({ files: [attachment], components: [row] });
    await interaction.editReply({ content: '✅ Painel gerado.', ephemeral: true });
}

async function handleFeedback(interaction, client, dbData) {
    // 1. INICIAR (Botão Principal)
    if (interaction.isButton() && interaction.customId === 'btn_feed_start') {
        const modal = new ModalBuilder().setCustomId('modal_feed_text').setTitle('Novo Feedback');
        const inputReview = new TextInputBuilder()
            .setCustomId('input_text')
            .setLabel('Mensagem')
            .setPlaceholder('Escreva aqui...')
            .setStyle(TextInputStyle.Paragraph)
            .setMaxLength(180)
            .setRequired(true);
        modal.addComponents(new ActionRowBuilder().addComponents(inputReview));
        await interaction.showModal(modal);
        return true;
    }

    // 2. RECEBER TEXTO -> MOSTRAR BOTÕES DE ESTRELA
    if (interaction.isModalSubmit() && interaction.customId === 'modal_feed_text') {
        const text = interaction.fields.getTextInputValue('input_text');
        reviewCache.set(interaction.user.id, text);
        
        // PAINEL DE BOTÕES (Substitui o Select Menu)
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('star_1').setLabel('1').setEmoji('⭐').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId('star_2').setLabel('2').setEmoji('⭐').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId('star_3').setLabel('3').setEmoji('⭐').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId('star_4').setLabel('4').setEmoji('⭐').setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId('star_5').setLabel('5').setEmoji('⭐').setStyle(ButtonStyle.Success)
        );
        
        await interaction.reply({ content: '📊 **Classifique sua experiência:**', components: [row], ephemeral: true });
        return true;
    }

    // 3. PROCESSAR CLIQUE NA ESTRELA
    if (interaction.isButton() && interaction.customId.startsWith('star_')) {
        const stars = interaction.customId.split('_')[1]; // Pega o número (1, 2, 3...)
        const text = reviewCache.get(interaction.user.id);
        
        if (!text) return interaction.reply({ content: '❌ Tempo esgotado ou erro de sessão.', ephemeral: true });

        await interaction.deferUpdate(); // Remove o carregamento do botão
        
        // A. Enviar no Canal de Feedback (Público)
        const channelId = dbData.config.feedbackChannelId;
        const channel = interaction.guild.channels.cache.get(channelId);
        
        if (channel) {
            const attachment = await generateReviewCard(interaction.user, text, stars);
            // MENSAGEM COM MENÇÃO OBRIGATÓRIA
            await channel.send({ 
                content: `Avaliação do usuário: <@${interaction.user.id}>`, 
                files: [attachment] 
            });
        }

        // B. Enviar no Canal de Logs (Staff)
        const logChannelId = dbData.config.logChannelId;
        if (logChannelId) {
            const logChannel = interaction.guild.channels.cache.get(logChannelId);
            if (logChannel) {
                const logEmbed = new EmbedBuilder()
                    .setTitle('📝 Nova Avaliação Registrada')
                    .setColor(0x00FF00)
                    .addFields(
                        { name: 'Usuário', value: `${interaction.user.tag} (<@${interaction.user.id}>)`, inline: true },
                        { name: 'Nota', value: `${stars}/5 ⭐`, inline: true },
                        { name: 'Conteúdo', value: text }
                    )
                    .setTimestamp();
                await logChannel.send({ embeds: [logEmbed] });
            }
        }
        
        reviewCache.delete(interaction.user.id);
        
        // Edita a mensagem original do usuário para confirmar
        await interaction.editReply({ content: '✅ **Avaliação enviada com sucesso!** Obrigado.', components: [] });
        return true;
    }

    return false;
}

module.exports = { sendFeedbackPanel, handleFeedback, configureFeedback };