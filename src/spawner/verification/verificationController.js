const { 
    ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, 
    TextInputBuilder, TextInputStyle, RoleSelectMenuBuilder, 
    ChannelSelectMenuBuilder, ChannelType 
} = require('discord.js');
const { generateVerifyPanel } = require('./verificationVisuals');

async function showConfig(interaction, dbData) {
    try {
        if (!interaction.deferred && !interaction.replied) {
            await interaction.deferReply({ ephemeral: true });
        }

        // AUTO-CORREÇÃO DO BANCO DE DADOS
        if (!dbData.verificationConfig || !dbData.verificationConfig.title) {
            dbData.verificationConfig = {
                isActive: false, roleId: '', channelId: '',
                title: 'Sistema de Verificação', description: 'Confirme que você é humano respondendo a um **CAPTCHA** de segurança.',
                color: '#00FF00', image: '', thumbnailUrl: '', footerText: 'Sistema de Segurança Automático',
                btnLabel: 'Verificar', btnEmoji: '✅', btnWhyLabel: 'Por que preciso me verificar?',
                whyMessage: '🛡️ **Proteção:** Este sistema impede que robôs entrem no servidor.',
                dmMessage: '✅ Parabéns! Você foi verificado com sucesso em **{guild}**.', logChannelId: ''
            };
            await dbData.save();
        }
        
        const config = dbData.verificationConfig;
        const { embeds, components } = generateVerifyPanel(config);

        const rowContent = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('verif_edit_visual').setLabel('Visual').setStyle(ButtonStyle.Secondary).setEmoji('🎨'),
            new ButtonBuilder().setCustomId('verif_edit_msgs').setLabel('Mensagens').setStyle(ButtonStyle.Secondary).setEmoji('💬')
        );
        const rowTech = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('verif_set_role').setLabel('Cargo').setStyle(ButtonStyle.Success).setEmoji('🛡️'),
            new ButtonBuilder().setCustomId('verif_set_logs').setLabel('Logs').setStyle(ButtonStyle.Secondary).setEmoji('📜'),
            new ButtonBuilder().setCustomId('verif_publish').setLabel('PUBLICAR').setStyle(ButtonStyle.Success)
        );

        let status = `**Cargo:** ${config.roleId ? `<@&${config.roleId}>` : '❌'}\n**Logs:** ${config.logChannelId ? `<#${config.logChannelId}>` : '❌'}`;

        await interaction.editReply({
            content: `**⚙️ CONFIGURAÇÃO DE VERIFICAÇÃO**\n${status}`,
            embeds: embeds, components: [components[0], rowContent, rowTech]
        });

    } catch (error) { console.error(error); }
}

async function handleConfig(interaction, client, dbData) {
    if (!dbData.verificationConfig) { await showConfig(interaction, dbData); return; }
    const config = dbData.verificationConfig;
    const id = interaction.customId;

    try {
        if (id === 'verif_edit_visual') {
            const modal = new ModalBuilder().setCustomId('mod_verif_visual').setTitle('Visual');
            modal.addComponents(
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('v_title').setLabel('Título').setValue(config.title || 'Verificação').setStyle(TextInputStyle.Short)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('v_desc').setLabel('Descrição').setValue(config.description || '...').setStyle(TextInputStyle.Paragraph)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('v_footer').setLabel('Rodapé').setValue(config.footerText || '').setStyle(TextInputStyle.Short)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('v_img').setLabel('Banner URL').setValue(config.image || '').setStyle(TextInputStyle.Short).setRequired(false)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('v_thumb').setLabel('Logo URL').setValue(config.thumbnailUrl || '').setStyle(TextInputStyle.Short).setRequired(false))
            );
            return await interaction.showModal(modal);
        }

        if (id === 'verif_edit_msgs') {
            const modal = new ModalBuilder().setCustomId('mod_verif_msgs').setTitle('Mensagens');
            modal.addComponents(
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('m_dm').setLabel('DM Sucesso').setValue(config.dmMessage || '').setStyle(TextInputStyle.Paragraph)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('m_btn_why').setLabel('Texto Botão Ajuda').setValue(config.btnWhyLabel || '').setStyle(TextInputStyle.Short)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('m_why_resp').setLabel('Resp. Botão Ajuda').setValue(config.whyMessage || '').setStyle(TextInputStyle.Paragraph))
            );
            return await interaction.showModal(modal);
        }

        if (id === 'verif_set_role') return await interaction.update({ content: '🛡️ Selecione o cargo:', components: [new ActionRowBuilder().addComponents(new RoleSelectMenuBuilder().setCustomId('verif_select_role'))], embeds: [] });
        if (id === 'verif_set_logs') return await interaction.update({ content: '📜 Selecione o canal:', components: [new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId('verif_select_logs').setChannelTypes(ChannelType.GuildText))], embeds: [] });
        if (id === 'verif_publish') return await interaction.update({ content: '📢 Onde publicar?', components: [new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId('verif_select_channel').setChannelTypes(ChannelType.GuildText))], embeds: [] });

        if (interaction.isModalSubmit() || interaction.isRoleSelectMenu() || interaction.isChannelSelectMenu()) {
            if(interaction.isModalSubmit()) await interaction.deferUpdate();
            
            if (id === 'mod_verif_visual') {
                config.title = interaction.fields.getTextInputValue('v_title');
                config.description = interaction.fields.getTextInputValue('v_desc');
                config.footerText = interaction.fields.getTextInputValue('v_footer');
                config.image = interaction.fields.getTextInputValue('v_img');
                config.thumbnailUrl = interaction.fields.getTextInputValue('v_thumb');
            }
            if (id === 'mod_verif_msgs') {
                config.dmMessage = interaction.fields.getTextInputValue('m_dm');
                config.btnWhyLabel = interaction.fields.getTextInputValue('m_btn_why');
                config.whyMessage = interaction.fields.getTextInputValue('m_why_resp');
            }
            if (id === 'verif_select_role') { await interaction.deferUpdate(); config.roleId = interaction.values[0]; }
            if (id === 'verif_select_logs') { await interaction.deferUpdate(); config.logChannelId = interaction.values[0]; }
            
            await dbData.save();

            if (id === 'verif_select_channel') {
                await interaction.deferUpdate();
                const ch = interaction.channels.first();
                const { embeds, components } = generateVerifyPanel(config);
                await ch.send({ embeds, components });
                config.channelId = ch.id;
                await dbData.save();
                return await interaction.editReply({ content: `✅ Publicado em ${ch}`, components: [], embeds: [] });
            }

            return await showConfig(interaction, dbData);
        }
    } catch (e) { console.error(e); }
}

module.exports = { showConfig, handleConfig };