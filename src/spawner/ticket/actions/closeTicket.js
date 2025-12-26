const { 
    ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, 
    ModalBuilder, TextInputBuilder, TextInputStyle 
} = require('discord.js');
const { createTranscript } = require('../utils/transcript'); 

// 1. Pergunta o Motivo (Modal)
async function askReason(interaction) {
    const modal = new ModalBuilder().setCustomId('mod_tk_close_reason').setTitle('Encerrar Atendimento');
    
    modal.addComponents(new ActionRowBuilder().addComponents(
        new TextInputBuilder()
            .setCustomId('close_reason')
            .setLabel('Motivo / Declaração Final')
            .setPlaceholder('Ex: Dúvida sanada...')
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true)
    ));
    
    await interaction.showModal(modal);
}

// 2. Processa o Fechamento
async function processClose(interaction, dbData) {
    await interaction.deferReply(); // Segura a resposta para dar tempo de gerar o arquivo
    
    const reason = interaction.fields.getTextInputValue('close_reason');
    const channel = interaction.channel;
    const config = dbData.ticketConfig;
    const ownerId = channel.topic;

    await interaction.editReply('⚙️ **Gerando transcript e encerrando...**');

    // --- GERAR TRANSCRIPT ---
    let attachment = null;
    try {
        const messages = await channel.messages.fetch({ limit: 100 });
        if (createTranscript) {
            attachment = await createTranscript(channel, messages);
        }
    } catch (e) {
        console.error('Erro ao gerar transcript:', e);
    }

    // --- ENVIAR PARA LOGS E PEGAR O LINK ---
    let transcriptUrl = null;
    
    if (config.ticketLogChannelId) {
        const logChannel = interaction.guild.channels.cache.get(config.ticketLogChannelId);
        
        if (logChannel) {
            const logEmbed = new EmbedBuilder()
                .setTitle('🔴 Ticket Encerrado')
                .addFields(
                    { name: 'Ticket', value: channel.name, inline: true },
                    { name: 'Fechado por', value: interaction.user.tag, inline: true },
                    { name: 'Dono', value: `<@${ownerId}>`, inline: true },
                    { name: 'Motivo', value: reason }
                )
                .setColor(0xFF0000)
                .setTimestamp();

            try {
                // Envia o anexo para o canal de logs
                const msg = await logChannel.send({ 
                    embeds: [logEmbed], 
                    files: attachment ? [attachment] : [] 
                });
                
                // Se o anexo foi enviado, pegamos a URL dele
                if (msg.attachments.size > 0) {
                    transcriptUrl = msg.attachments.first().url;
                }
            } catch (err) {
                console.error("Erro ao enviar log:", err);
            }
        }
    }

    // --- ENVIAR DM PARA O USUÁRIO ---
    if (ownerId) {
        try {
            const member = await interaction.guild.members.fetch(ownerId).catch(() => null);
            if (member) {
                // Pega a mensagem personalizada ou usa o padrão
                const closeMsg = config.ticketCloseMessage || 'Seu ticket em **{guild}** foi encerrado.';
                const description = closeMsg.replace('{guild}', interaction.guild.name);

                const dmEmbed = new EmbedBuilder()
                    .setTitle('🎫 Atendimento Finalizado')
                    .setDescription(description)
                    .addFields({ name: '📝 Motivo', value: reason })
                    .setColor(0x2B2D31)
                    .setFooter({ text: 'Obrigado pelo contato!' })
                    .setTimestamp();

                const components = [];
                
                // SÓ ADICIONA O BOTÃO SE O LINK EXISTIR
                if (transcriptUrl) {
                    components.push(new ActionRowBuilder().addComponents(
                        new ButtonBuilder()
                            .setLabel('Baixar Histórico (Transcript)')
                            .setStyle(ButtonStyle.Link)
                            .setURL(transcriptUrl)
                    ));
                }

                await member.send({ embeds: [dmEmbed], components: components });
            }
        } catch (e) {
            console.error("Não foi possível enviar DM:", e);
        }
    }

    // --- DELETAR CANAL ---
    setTimeout(() => {
        interaction.channel.delete().catch(() => {});
    }, 3000);
}

module.exports = { askReason, processClose };