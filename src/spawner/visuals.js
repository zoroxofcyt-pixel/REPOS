const { ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, EmbedBuilder } = require('discord.js');

async function showVisualMenu(interaction, client, dbData, isUpdate = false) {
    const embed = new EmbedBuilder()
        .setTitle('🎨 Personalização Visual')
        .setDescription(`**Nome Atual:** ${client.user.username}\n**Status:** ${dbData.config.title || 'Padrão'}`)
        .setColor(0x2B2D31)
        .setThumbnail(client.user.displayAvatarURL());

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('vis_set_name').setLabel('Alterar Nome').setStyle(ButtonStyle.Secondary).setEmoji('✏️'),
        new ButtonBuilder().setCustomId('vis_set_avatar').setLabel('Alterar Avatar').setStyle(ButtonStyle.Secondary).setEmoji('🖼️'),
        new ButtonBuilder().setCustomId('vis_set_status').setLabel('Alterar Status (Activity)').setStyle(ButtonStyle.Secondary).setEmoji('🎮'),
        new ButtonBuilder().setCustomId('nav_home').setLabel('Voltar').setStyle(ButtonStyle.Danger)
    );

    const payload = { content: '', embeds: [embed], components: [row], ephemeral: true };
    
    // --- CORREÇÃO DA NAVEGAÇÃO ---
    try {
        if (interaction.deferred || interaction.replied) {
            // Se já está carregando ou respondeu, edita
            await interaction.editReply(payload);
        } else if (isUpdate) {
            // Se veio de um botão (Navegação), ATUALIZA a mensagem
            await interaction.update(payload);
        } else {
            // Se é um comando novo, RESPONDE
            await interaction.reply(payload);
        }
    } catch (e) {
        console.log("Erro ao mostrar menu visual:", e.message);
    }
}

async function handleVisuals(interaction, client, dbData) {
    const id = interaction.customId;

    // 1. ABRIR MODAIS
    if (id === 'vis_set_name') {
        const modal = new ModalBuilder().setCustomId('mod_vis_name').setTitle('Alterar Nome do Bot');
        modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('i_name').setLabel('Novo Nome').setStyle(TextInputStyle.Short).setMaxLength(32)));
        return await interaction.showModal(modal);
    }

    if (id === 'vis_set_avatar') {
        const modal = new ModalBuilder().setCustomId('mod_vis_avatar').setTitle('Alterar Avatar');
        modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('i_avatar').setLabel('URL da Imagem').setStyle(TextInputStyle.Short)));
        return await interaction.showModal(modal);
    }

    if (id === 'vis_set_status') {
        const modal = new ModalBuilder().setCustomId('mod_vis_status').setTitle('Alterar Status');
        modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('i_status').setLabel('Novo Status (Ex: Jogando...)').setStyle(TextInputStyle.Short)));
        return await interaction.showModal(modal);
    }

    // 2. PROCESSAR MODAIS (COM PROTEÇÃO ANTI-CRASH)
    if (interaction.isModalSubmit()) {
        await interaction.deferUpdate(); // Avisa o Discord que estamos processando

        try {
            if (id === 'mod_vis_name') {
                const name = interaction.fields.getTextInputValue('i_name');
                await client.user.setUsername(name);
                await interaction.followUp({ content: `✅ Nome alterado para **${name}**!`, ephemeral: true });
            }

            if (id === 'mod_vis_avatar') {
                const avatarUrl = interaction.fields.getTextInputValue('i_avatar');
                // BLINDAGEM CONTRA CRASH DE AVATAR
                try {
                    await client.user.setAvatar(avatarUrl);
                    await interaction.followUp({ content: '✅ Avatar atualizado com sucesso!', ephemeral: true });
                } catch (err) {
                    console.error("Erro ao mudar avatar:", err);
                    await interaction.followUp({ content: '❌ **Erro:** URL inválida ou o Discord bloqueou a troca (você está mudando muito rápido?). Tente novamente mais tarde.', ephemeral: true });
                    // Não recarrega o menu para evitar loop de erro
                    return true;
                }
            }

            if (id === 'mod_vis_status') {
                const status = interaction.fields.getTextInputValue('i_status');
                client.user.setActivity(status);
                dbData.config.title = status;
                await dbData.save();
                await interaction.followUp({ content: `✅ Status alterado!`, ephemeral: true });
            }

            // Atualiza o menu principal para mostrar as mudanças
            await showVisualMenu(interaction, client, dbData, true);

        } catch (error) {
            console.error(error);
            // Tenta avisar do erro se der
            if (!interaction.replied) {
                await interaction.followUp({ content: '❌ Ocorreu um erro ao processar a alteração.', ephemeral: true });
            }
        }
        return true;
    }

    return false;
}

module.exports = { showVisualMenu, handleVisuals };