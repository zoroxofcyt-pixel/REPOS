const { 
    ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, 
    TextInputBuilder, TextInputStyle, ChannelSelectMenuBuilder, ChannelType 
} = require('discord.js');
const { generatePreviewEmbed } = require('./welcomeVisuals');

async function showConfig(interaction, dbData) {
    try {
        if (!interaction.deferred && !interaction.replied) await interaction.deferReply({ ephemeral: true });

        // Auto-correção se faltar dados no banco
        if (!dbData.welcomeConfig) {
            dbData.welcomeConfig = {
                isActive: false, channelId: '',
                joinTitle: 'Bem vindo(a) ao {server}!', joinDescription: 'Olá {user}, agora somos {count} membros.',
                leaveTitle: 'Até logo...', leaveDescription: '{user} saiu. Restam {count}.',
                color: '#FEE75C', footerText: 'Logs de Entrada/Saída'
            };
            await dbData.save();
        }

        const config = dbData.welcomeConfig;
        const preview = generatePreviewEmbed(config);

        const row1 = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('wel_edit_join').setLabel('Msg Entrada').setStyle(ButtonStyle.Success).setEmoji('📥'),
            new ButtonBuilder().setCustomId('wel_edit_leave').setLabel('Msg Saída').setStyle(ButtonStyle.Danger).setEmoji('📤'),
            new ButtonBuilder().setCustomId('wel_edit_visual').setLabel('Visual (Banner/Cor)').setStyle(ButtonStyle.Secondary).setEmoji('🎨')
        );

        const row2 = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('wel_set_channel').setLabel('Definir Canal').setStyle(ButtonStyle.Primary).setEmoji('📢'),
            new ButtonBuilder().setCustomId('wel_toggle').setLabel(config.isActive ? 'Desativar Sistema' : 'Ativar Sistema').setStyle(config.isActive ? ButtonStyle.Danger : ButtonStyle.Success)
        );

        const status = config.channelId ? `<#${config.channelId}>` : '❌ Não definido';
        
        await interaction.editReply({
            content: `**👋 CONFIGURAÇÃO DE BOAS-VINDAS**\nCanal Atual: ${status}\n\n*Variáveis: {user}, {server}, {count}*`,
            embeds: [preview],
            components: [row1, row2]
        });

    } catch (error) { console.error(error); }
}

async function handleConfig(interaction, client, dbData) {
    if (!dbData.welcomeConfig) { await showConfig(interaction, dbData); return; }
    const config = dbData.welcomeConfig;
    const id = interaction.customId;

    try {
        // A. MODAL ENTRADA
        if (id === 'wel_edit_join') {
            const modal = new ModalBuilder().setCustomId('mod_wel_join').setTitle('Mensagem de Entrada');
            modal.addComponents(
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('j_title').setLabel('Título').setValue(config.joinTitle).setStyle(TextInputStyle.Short)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('j_desc').setLabel('Descrição').setValue(config.joinDescription).setStyle(TextInputStyle.Paragraph)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('j_img').setLabel('Banner Entrada (URL)').setValue(config.joinImage || '').setStyle(TextInputStyle.Short).setRequired(false))
            );
            return await interaction.showModal(modal);
        }

        // B. MODAL SAÍDA
        if (id === 'wel_edit_leave') {
            const modal = new ModalBuilder().setCustomId('mod_wel_leave').setTitle('Mensagem de Saída');
            modal.addComponents(
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('l_title').setLabel('Título').setValue(config.leaveTitle).setStyle(TextInputStyle.Short)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('l_desc').setLabel('Descrição').setValue(config.leaveDescription).setStyle(TextInputStyle.Paragraph)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('l_img').setLabel('Banner Saída (URL)').setValue(config.leaveImage || '').setStyle(TextInputStyle.Short).setRequired(false))
            );
            return await interaction.showModal(modal);
        }

        // C. MODAL VISUAL
        if (id === 'wel_edit_visual') {
            const modal = new ModalBuilder().setCustomId('mod_wel_visual').setTitle('Visual Geral');
            modal.addComponents(
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('v_color').setLabel('Cor Hex (Ex: #FF0000)').setValue(config.color).setStyle(TextInputStyle.Short)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('v_footer').setLabel('Rodapé').setValue(config.footerText).setStyle(TextInputStyle.Short))
            );
            return await interaction.showModal(modal);
        }

        // D. MENU CANAL
        if (id === 'wel_set_channel') {
            const row = new ActionRowBuilder().addComponents(
                new ChannelSelectMenuBuilder().setCustomId('wel_select_channel').setPlaceholder('Selecione o canal de avisos').setChannelTypes(ChannelType.GuildText)
            );
            return await interaction.update({ content: '📢 **Onde devo mandar as mensagens?**', components: [row], embeds: [] });
        }

        // E. TOGGLE
        if (id === 'wel_toggle') {
            await interaction.deferUpdate();
            config.isActive = !config.isActive;
            await dbData.save();
            await showConfig(interaction, dbData);
            return;
        }

        // --- PROCESSAMENTO ---
        if (interaction.isModalSubmit()) {
            await interaction.deferUpdate();
            if (id === 'mod_wel_join') {
                config.joinTitle = interaction.fields.getTextInputValue('j_title');
                config.joinDescription = interaction.fields.getTextInputValue('j_desc');
                config.joinImage = interaction.fields.getTextInputValue('j_img');
            }
            if (id === 'mod_wel_leave') {
                config.leaveTitle = interaction.fields.getTextInputValue('l_title');
                config.leaveDescription = interaction.fields.getTextInputValue('l_desc');
                config.leaveImage = interaction.fields.getTextInputValue('l_img');
            }
            if (id === 'mod_wel_visual') {
                config.color = interaction.fields.getTextInputValue('v_color');
                config.footerText = interaction.fields.getTextInputValue('v_footer');
            }
            await dbData.save();
            await showConfig(interaction, dbData);
        }

        if (interaction.isChannelSelectMenu() && id === 'wel_select_channel') {
            await interaction.deferUpdate();
            config.channelId = interaction.values[0];
            config.isActive = true; // Ativa automaticamente ao selecionar canal
            await dbData.save();
            await showConfig(interaction, dbData);
        }

    } catch (e) { console.error(e); }
}

module.exports = { showConfig, handleConfig };