const { 
    ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, 
    TextInputBuilder, TextInputStyle, ChannelSelectMenuBuilder, ChannelType 
} = require('discord.js');
const { generatePanelEmbed } = require('./suggestionVisuals');

async function showConfig(interaction, dbData) {
    // 1. Garante que os dados existem
    if (!dbData.suggestionConfig) {
        dbData.suggestionConfig = { 
            channelId: '', 
            panelTitle: 'Caixa de Sugestões', 
            panelDesc: 'Tem uma ideia inovadora? Clique abaixo para compartilhar conosco!', 
            cardColor: '#2B2D31', 
            upEmoji: '✅', 
            downEmoji: '❌' 
        };
        await dbData.save();
    }
    const config = dbData.suggestionConfig;

    const { embeds, components } = generatePanelEmbed(config);

    const rowControls = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('sug_set_channel').setLabel('Canal de Envio').setStyle(ButtonStyle.Primary).setEmoji('📢'),
        new ButtonBuilder().setCustomId('sug_edit_visual').setLabel('Editar Visual').setStyle(ButtonStyle.Secondary).setEmoji('🎨'),
        new ButtonBuilder().setCustomId('sug_publish').setLabel('PUBLICAR PAINEL').setStyle(ButtonStyle.Success)
    );

    const status = config.channelId ? `<#${config.channelId}>` : '❌ Não definido';

    const payload = {
        content: `**💡 CONFIGURAÇÃO DE SUGESTÕES**\nAs sugestões aprovadas irão para: ${status}`,
        embeds: embeds, // Preview
        components: [components[0], rowControls],
        ephemeral: true
    };

    // 🔥 A CORREÇÃO MÁGICA ESTÁ AQUI:
    // Verifica se já respondemos ao botão/modal antes de tentar responder de novo
    if (interaction.deferred || interaction.replied) {
        await interaction.editReply(payload);
    } else {
        await interaction.reply(payload);
    }
}

async function handleConfig(interaction, client, dbData) {
    const config = dbData.suggestionConfig;
    const id = interaction.customId;

    // A. DEFINIR CANAL
    if (id === 'sug_set_channel') {
        const row = new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId('sug_select_channel').setChannelTypes(ChannelType.GuildText));
        return await interaction.update({ content: '📢 **Onde as sugestões devem aparecer?**', components: [row], embeds: [] });
    }

    // B. EDITAR VISUAL
    if (id === 'sug_edit_visual') {
        const modal = new ModalBuilder().setCustomId('mod_sug_visual').setTitle('Visual das Sugestões');
        modal.addComponents(
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('s_title').setLabel('Título do Painel').setValue(config.panelTitle).setStyle(TextInputStyle.Short)),
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('s_desc').setLabel('Descrição do Painel').setValue(config.panelDesc).setStyle(TextInputStyle.Paragraph)),
            new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('s_color').setLabel('Cor do Card (Hex)').setValue(config.cardColor).setStyle(TextInputStyle.Short))
        );
        return await interaction.showModal(modal);
    }

    // C. PUBLICAR PAINEL
    if (id === 'sug_publish') {
        const row = new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId('sug_select_pub_channel').setPlaceholder('Onde postar o botão de sugerir?').setChannelTypes(ChannelType.GuildText));
        return await interaction.update({ content: '📢 **Onde enviar o botão de "Nova Sugestão"?**', components: [row], embeds: [] });
    }

    // --- PROCESSAMENTO ---
    
    if (interaction.isChannelSelectMenu()) {
        await interaction.deferUpdate();
        if (id === 'sug_select_channel') {
            config.channelId = interaction.values[0];
            await dbData.save();
            await showConfig(interaction, dbData);
        }
        if (id === 'sug_select_pub_channel') {
            const ch = interaction.channels.first();
            const { embeds, components } = generatePanelEmbed(config);
            await ch.send({ embeds, components });
            await interaction.editReply({ content: `✅ Painel publicado em ${ch}!`, components: [], embeds: [] });
        }
    }

    if (interaction.isModalSubmit() && id === 'mod_sug_visual') {
        await interaction.deferUpdate(); // Avisa o Discord que recebemos
        config.panelTitle = interaction.fields.getTextInputValue('s_title');
        config.panelDesc = interaction.fields.getTextInputValue('s_desc');
        config.cardColor = interaction.fields.getTextInputValue('s_color');
        await dbData.save();
        await showConfig(interaction, dbData); // Agora o showConfig vai usar editReply automaticamente
    }
}

module.exports = { showConfig, handleConfig };