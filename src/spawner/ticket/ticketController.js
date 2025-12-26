const { 
    ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, 
    TextInputBuilder, TextInputStyle, StringSelectMenuBuilder, 
    ChannelSelectMenuBuilder, RoleSelectMenuBuilder, ChannelType 
} = require('discord.js');
const { generateTicketEmbed, generateTicketMenu } = require('./ticketVisuals');

async function showTicketConfigPanel(interaction, dbData) {
    const config = dbData.ticketConfig;

    const previewEmbed = generateTicketEmbed(config);
    const previewMenu = generateTicketMenu(config);

    // Linha 1: Visual
    const rowVisual = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('tk_edit_text').setLabel('Visual & Footer').setEmoji('🎨').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('tk_edit_welcome').setLabel('Msg. Interna').setEmoji('💬').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('tk_manage_cats').setLabel('Opções (Select)').setEmoji('🗂️').setStyle(ButtonStyle.Primary)
    );

    // Linha 2: Configurações Técnicas (AQUI ESTÁ O BOTÃO DE LOGS)
    const rowConfig = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('tk_manage_staff').setLabel('Cargos Staff').setEmoji('🛡️').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('tk_finance').setLabel('Config. Financeiro').setEmoji('💳').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId('tk_set_category').setLabel('Categoria Padrão').setEmoji('📂').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('tk_set_logs').setLabel('Canal de Logs').setEmoji('📜').setStyle(ButtonStyle.Secondary) // <--- ELE ESTÁ AQUI
    );

    // Linha 3: Publicar
    const rowPublish = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('tk_publish').setLabel('✅ PUBLICAR PAINEL').setStyle(ButtonStyle.Success)
    );

    const payload = {
        content: `**🛠️ EDITOR DE TICKET PREMIUM**`,
        embeds: [previewEmbed],
        components: [previewMenu, rowVisual, rowConfig, rowPublish],
        ephemeral: true
    };

    if (interaction.deferred || interaction.replied) await interaction.editReply(payload);
    else await interaction.reply(payload);
}

async function handleTicketConfig(interaction, client, dbData) {
    const config = dbData.ticketConfig;
    const id = interaction.customId;

    // --- ABRIR MODAIS E MENUS ---

    // 1. Visual
    if (id === 'tk_edit_text') {
        const modal = new ModalBuilder().setCustomId('mod_tk_visual').setTitle('Visual do Painel');
        modal.addComponents(
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('i_title').setLabel('Título').setValue(config.title).setStyle(TextInputStyle.Short)),
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('i_desc').setLabel('Descrição').setValue(config.description).setStyle(TextInputStyle.Paragraph)),
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('i_banner').setLabel('URL Banner').setValue(config.bannerUrl || '').setStyle(TextInputStyle.Short).setRequired(false)),
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('i_footer').setLabel('Rodapé (Footer)').setValue(config.footerText).setStyle(TextInputStyle.Short))
        );
        return await interaction.showModal(modal);
    }

    // 2. Mensagens (Boas Vindas + Fechamento)
    if (id === 'tk_edit_welcome') {
        const modal = new ModalBuilder().setCustomId('mod_tk_welcome').setTitle('Mensagens do Ticket');
        modal.addComponents(
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('w_title').setLabel('Título Boas-Vindas').setValue(config.ticketWelcomeTitle).setStyle(TextInputStyle.Short)),
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('w_desc').setLabel('Desc. Boas-Vindas ({user})').setValue(config.ticketWelcomeDesc).setStyle(TextInputStyle.Paragraph)),
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('w_close').setLabel('Msg. Fechamento ({guild})').setValue(config.ticketCloseMessage || 'Seu ticket em **{guild}** foi encerrado.').setStyle(TextInputStyle.Paragraph))
        );
        return await interaction.showModal(modal);
    }

    // 3. Financeiro
    if (id === 'tk_finance') {
        const modal = new ModalBuilder().setCustomId('mod_tk_finance').setTitle('Configuração de Pagamento');
        modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('mp_token').setLabel('Access Token MP').setValue(config.mercadoPagoToken || '').setStyle(TextInputStyle.Short)));
        return await interaction.showModal(modal);
    }

    // 4. Categorias
    if (id === 'tk_manage_cats') {
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('tk_add_cat_btn').setLabel('Adicionar').setStyle(ButtonStyle.Success).setEmoji('➕'),
            new ButtonBuilder().setCustomId('tk_clear_cat_btn').setLabel('Limpar Tudo').setStyle(ButtonStyle.Danger).setEmoji('🗑️'),
            new ButtonBuilder().setCustomId('tk_back').setLabel('Voltar').setStyle(ButtonStyle.Secondary)
        );
        return await interaction.update({ content: '🗂️ **Gerenciar Opções**', embeds: [], components: [row] });
    }

    if (id === 'tk_add_cat_btn') {
        const modal = new ModalBuilder().setCustomId('mod_tk_add_cat').setTitle('Nova Opção');
        modal.addComponents(
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('c_label').setLabel('Nome').setStyle(TextInputStyle.Short)),
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('c_desc').setLabel('Descrição').setStyle(TextInputStyle.Short).setRequired(false)),
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('c_emoji').setLabel('Emoji').setStyle(TextInputStyle.Short).setRequired(false)),
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('c_cat_id').setLabel('ID Categoria Discord').setStyle(TextInputStyle.Short).setRequired(false))
        );
        return await interaction.showModal(modal);
    }

    if (id === 'tk_clear_cat_btn') {
        config.categories = [];
        await dbData.save();
        return await showTicketConfigPanel(interaction, dbData);
    }

    // 5. Staff
    if (id === 'tk_manage_staff') {
        const row = new ActionRowBuilder().addComponents(new RoleSelectMenuBuilder().setCustomId('tk_select_staff_role').setPlaceholder('Quem pode ver os tickets?').setMinValues(0).setMaxValues(10));
        const rowBack = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('tk_back').setLabel('Voltar').setStyle(ButtonStyle.Secondary));
        return await interaction.update({ content: '🛡️ **Selecione os cargos de Staff:**', embeds: [], components: [row, rowBack] });
    }

    // 6. Categoria Padrão
    if (id === 'tk_set_category') {
        const modal = new ModalBuilder().setCustomId('mod_tk_cat_id').setTitle('Categoria Padrão');
        modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('cat_id').setLabel('ID Categoria Discord').setValue(config.categoryId || '').setStyle(TextInputStyle.Short)));
        return await interaction.showModal(modal);
    }

    // 7. CONFIGURAR LOGS (Botão Clicado)
    if (id === 'tk_set_logs') {
        const row = new ActionRowBuilder().addComponents(
            new ChannelSelectMenuBuilder()
                .setCustomId('tk_select_log_channel')
                .setPlaceholder('Selecione o canal para Logs & Transcripts')
                .setChannelTypes(ChannelType.GuildText)
        );
        const rowBack = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('tk_back').setLabel('Voltar').setStyle(ButtonStyle.Secondary));
        return await interaction.update({ content: '📜 **Onde devo enviar os logs e transcripts?**', embeds: [], components: [row, rowBack] });
    }

    // 8. Publicar
    if (id === 'tk_publish') {
        const row = new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId('tk_select_channel_pub').setPlaceholder('Selecione o canal').setChannelTypes(ChannelType.GuildText));
        return await interaction.update({ content: '📢 **Onde enviar o painel?**', embeds: [], components: [row] });
    }

    if (id === 'tk_back') return await showTicketConfigPanel(interaction, dbData);


    // --- PROCESSAR MODAIS ---
    if (interaction.isModalSubmit()) {
        await interaction.deferUpdate();

        if (id === 'mod_tk_visual') {
            config.title = interaction.fields.getTextInputValue('i_title');
            config.description = interaction.fields.getTextInputValue('i_desc');
            config.bannerUrl = interaction.fields.getTextInputValue('i_banner');
            config.footerText = interaction.fields.getTextInputValue('i_footer');
        }
        if (id === 'mod_tk_welcome') {
            config.ticketWelcomeTitle = interaction.fields.getTextInputValue('w_title');
            config.ticketWelcomeDesc = interaction.fields.getTextInputValue('w_desc');
            config.ticketCloseMessage = interaction.fields.getTextInputValue('w_close');
        }
        if (id === 'mod_tk_finance') {
            config.mercadoPagoToken = interaction.fields.getTextInputValue('mp_token');
        }
        if (id === 'mod_tk_cat_id') {
            config.categoryId = interaction.fields.getTextInputValue('cat_id');
        }
        if (id === 'mod_tk_add_cat') {
            const label = interaction.fields.getTextInputValue('c_label');
            config.categories.push({
                label,
                description: interaction.fields.getTextInputValue('c_desc'),
                emoji: interaction.fields.getTextInputValue('c_emoji') || '🎫',
                categoryId: interaction.fields.getTextInputValue('c_cat_id'),
                value: label.toLowerCase().replace(/[^a-z0-9]/g, '_')
            });
        }

        await dbData.save();
        return await showTicketConfigPanel(interaction, dbData);
    }

    // --- PROCESSAR SELETORES ---
    if (interaction.isRoleSelectMenu() && id === 'tk_select_staff_role') {
        config.supportRoleIds = interaction.values;
        await dbData.save();
        await interaction.deferUpdate();
        return await showTicketConfigPanel(interaction, dbData);
    }

    // --- SALVAR CANAL DE LOGS ---
    if (interaction.isChannelSelectMenu() && id === 'tk_select_log_channel') {
        config.ticketLogChannelId = interaction.values[0];
        await dbData.save();
        await interaction.deferUpdate();
        return await showTicketConfigPanel(interaction, dbData);
    }

    if (interaction.isChannelSelectMenu() && id === 'tk_select_channel_pub') {
        const targetChannel = interaction.channels.first();
        try {
            await targetChannel.send({ embeds: [generateTicketEmbed(config)], components: [generateTicketMenu(config)] });
            config.channelId = targetChannel.id;
            await dbData.save();
            await interaction.update({ content: `✅ **Painel Enviado!**`, components: [], embeds: [] });
        } catch (e) { await interaction.update({ content: '❌ Erro de permissão.', components: [], embeds: [] }); }
    }
}

module.exports = { showTicketConfigPanel, handleTicketConfig };