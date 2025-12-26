const { 
    EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, 
    RoleSelectMenuBuilder, ChannelSelectMenuBuilder, ChannelType 
} = require('discord.js');

// --- 1. MENU PRINCIPAL (HOME) ---
async function showMainMenu(interaction, client, dbData, isUpdate = false) {
    const isOnline = !dbData.isPaused; // Se não está pausado, está online
    const statusText = isOnline ? '🟢 Online' : '🔴 Pausado/Reiniciando';
    const statusColor = isOnline ? 0x00FF00 : 0xFF0000;

    const embed = new EmbedBuilder()
        .setTitle(`Painel de Controle: ${client.user.username}`)
        .setDescription(`**Status Atual:** ${statusText}\n**Ping:** ${client.ws.ping}ms\n\nUtilize os botões abaixo para gerenciar o bot.`)
        .addFields(
            { name: '🤖 Nome do Bot', value: client.user.tag, inline: true },
            { name: '🆔 ID do Bot', value: client.user.id, inline: true }
        )
        .setThumbnail(client.user.displayAvatarURL())
        .setColor(statusColor)
        .setFooter({ text: 'Bot Farm Enterprise © 2025' });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('nav_system').setLabel('Configuração Sistema').setStyle(ButtonStyle.Primary).setEmoji('⚙️'),
        new ButtonBuilder().setCustomId('nav_visual').setLabel('Visual & Identidade').setStyle(ButtonStyle.Secondary).setEmoji('🎨'),
        new ButtonBuilder().setCustomId('btn_restart').setLabel('Reiniciar').setStyle(ButtonStyle.Danger).setEmoji('🔄'),
        new ButtonBuilder().setCustomId('btn_shutdown').setLabel('Desligar').setStyle(ButtonStyle.Secondary).setEmoji('🛑')
    );

    const payload = { content: '', embeds: [embed], components: [row], ephemeral: true };

    // LÓGICA DE RESPOSTA INTELIGENTE (Evita Crash)
    try {
        if (interaction.deferred || interaction.replied) {
            await interaction.editReply(payload);
        } else if (isUpdate) {
            await interaction.update(payload);
        } else {
            await interaction.reply(payload);
        }
    } catch (e) { console.error("Erro no Menu Principal:", e); }
}

// --- 2. MENU DE SISTEMA (CONFIGURAÇÃO TÉCNICA) ---
async function showSystemMenu(interaction, client, dbData, isUpdate = false) {
    const config = dbData.config || {};
    
    // Formata a lista de cargos Staff
    const staffRoles = config.staffRoleIds && config.staffRoleIds.length > 0 
        ? config.staffRoleIds.map(r => `<@&${r}>`).join(', ') 
        : '🔴 Ninguém';

    const embed = new EmbedBuilder()
        .setTitle('⚙️ Central de Configuração')
        .setDescription('Configure as integrações e permissões do seu bot abaixo.')
        .addFields(
            { name: '🔌 Integração FiveM', value: dbData.lastHeartbeat ? '🟢 Script Online' : '⚠️ **Script Offline**\nVerifique se o servidor está ligado e a Key configurada.', inline: false },
            { name: '🔑 Sua Game Key', value: `||${dbData.gameApiKey}||`, inline: false },
            { name: '👮 Quem pode usar /alinhamento?', value: staffRoles, inline: true },
            { name: '🛡️ Cargo de Punição (Ban)', value: config.punishRoleId ? `<@&${config.punishRoleId}>` : '🔴 Não Configurado', inline: true },
            { name: '📝 Canal de Logs', value: config.logChannelId ? `<#${config.logChannelId}>` : '🔴 Não Configurado', inline: true }
        )
        .setColor(0x2B2D31);

    // Seletores (Dropdowns)
    const rowStaff = new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder()
            .setCustomId('menu_staff_roles')
            .setPlaceholder('Selecione os cargos de STAFF (Quem usa o bot)')
            .setMinValues(0)
            .setMaxValues(10)
    );

    const rowPunish = new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder()
            .setCustomId('menu_punish_role')
            .setPlaceholder('Selecione o cargo de BANIDO (Punição)')
            .setMinValues(0)
            .setMaxValues(1)
    );

    const rowLog = new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
            .setCustomId('menu_log_channel')
            .setPlaceholder('Definir Canal de Logs')
            .setChannelTypes(ChannelType.GuildText)
    );

    const rowButtons = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('btn_download_script').setLabel('Baixar Script & Tutorial').setStyle(ButtonStyle.Success).setEmoji('📥'),
        new ButtonBuilder().setCustomId('btn_regen_key').setLabel('Resetar Key').setStyle(ButtonStyle.Danger).setEmoji('🔑'),
        new ButtonBuilder().setCustomId('nav_home').setLabel('Voltar').setStyle(ButtonStyle.Secondary)
    );

    const payload = { content: '', embeds: [embed], components: [rowStaff, rowPunish, rowLog, rowButtons], ephemeral: true };

    // LÓGICA DE RESPOSTA INTELIGENTE (Evita Crash)
    try {
        if (interaction.deferred || interaction.replied) {
            await interaction.editReply(payload);
        } else if (isUpdate) {
            await interaction.update(payload);
        } else {
            await interaction.reply(payload);
        }
    } catch (e) { console.error("Erro no Menu de Sistema:", e); }
}

module.exports = { showMainMenu, showSystemMenu };