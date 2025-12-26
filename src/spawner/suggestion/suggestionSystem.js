const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { generateSuggestionCard } = require('./suggestionVisuals');

async function handleSystem(interaction, client, dbData) {
    const config = dbData.suggestionConfig;
    const id = interaction.customId;

    // 1. ABRIR MODAL (Quando clica em "Nova Sugestão")
    if (id === 'btn_sug_open') {
        const modal = new ModalBuilder().setCustomId('mod_sug_submit').setTitle('Enviar Sugestão');
        modal.addComponents(
            new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                    .setCustomId('s_text')
                    .setLabel('Qual sua sugestão?')
                    .setPlaceholder('Descreva sua ideia com detalhes...')
                    .setStyle(TextInputStyle.Paragraph)
                    .setMaxLength(300) // Limite para caber na imagem
                    .setRequired(true)
            )
        );
        return await interaction.showModal(modal);
    }

    // 2. PROCESSAR O MODAL E ENVIAR O CARD
    if (interaction.isModalSubmit() && id === 'mod_sug_submit') {
        const text = interaction.fields.getTextInputValue('s_text');
        
        if (!config.channelId) {
            return interaction.reply({ content: '❌ Erro: O canal de sugestões não foi configurado pela Staff.', ephemeral: true });
        }

        await interaction.deferReply({ ephemeral: true });

        // Gera a imagem
        const attachment = await generateSuggestionCard(interaction.member, text, config);
        
        // Pega o canal de destino
        const targetChannel = interaction.guild.channels.cache.get(config.channelId);
        if (!targetChannel) {
            return interaction.editReply('❌ Canal de sugestões não encontrado.');
        }

        // Botões de Votação
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('btn_sug_up').setEmoji(config.upEmoji || '✅').setStyle(ButtonStyle.Secondary).setLabel('Aprovar'),
            new ButtonBuilder().setCustomId('btn_sug_down').setEmoji(config.downEmoji || '❌').setStyle(ButtonStyle.Secondary).setLabel('Reprovar')
        );

        // Envia a imagem e os botões
        await targetChannel.send({ files: [attachment], components: [row] });

        await interaction.editReply('✅ **Sugestão enviada com sucesso!**');
    }

    // 3. VOTAÇÃO (Interação simples)
    if (id === 'btn_sug_up' || id === 'btn_sug_down') {
        // Aqui podemos fazer algo complexo (contar votos no banco) ou simples (responder ephemeramente)
        // Para manter "clean" e sem spam, vamos só confirmar o voto sem alterar a mensagem (pois é uma imagem)
        
        const action = id === 'btn_sug_up' ? 'Aprovou' : 'Reprovou';
        await interaction.reply({ content: `🗳️ Você **${action}** esta sugestão!`, ephemeral: true });
    }
}

module.exports = { handleSystem };