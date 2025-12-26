const { ChannelType, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { generateTicketMenu } = require('../ticketVisuals'); // <--- Importante para resetar o menu

async function execute(interaction, client, dbData) {
    const config = dbData.ticketConfig;
    
    // Deferir apenas se não for editar a mensagem original imediatamente, 
    // mas aqui vamos manter o ephemeral para a resposta do usuário
    await interaction.deferReply({ ephemeral: true });

    const selectedValue = interaction.values[0];
    const categoryOption = config.categories.find(c => c.value === selectedValue);
    
    if (!categoryOption) return interaction.editReply('❌ Opção inválida.');

    const targetCategoryId = categoryOption.categoryId || config.categoryId;
    if (!targetCategoryId) return interaction.editReply('❌ **Erro:** Categoria do Discord não configurada.');

    // Verifica se já tem ticket
    const existing = interaction.guild.channels.cache.find(c => c.topic === interaction.user.id && c.name.includes(categoryOption.label.toLowerCase().substring(0, 3)));
    if (existing) {
        // RESETAR O MENU MESMO SE DER ERRO (Para destravar a seleção)
        await interaction.message.edit({ components: [generateTicketMenu(config)] });
        return interaction.editReply(`⚠️ Você já possui um ticket aberto: ${existing}`);
    }

    try {
        const ticketChannel = await interaction.guild.channels.create({
            name: `${categoryOption.emoji || '🎫'}-${interaction.user.username}`,
            type: ChannelType.GuildText,
            parent: targetCategoryId,
            topic: interaction.user.id,
            permissionOverwrites: [
                { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
                { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles] },
                { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] }
            ]
        });

        // Permissões da Staff
        if (config.supportRoleIds && config.supportRoleIds.length > 0) {
            config.supportRoleIds.forEach(rId => {
                ticketChannel.permissionOverwrites.create(rId, { ViewChannel: true, SendMessages: true, ManageChannels: true });
            });
        }

        // Botoes Internos
        const row1 = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('tk_leave').setLabel('Sair').setEmoji('🚪').setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId('tk_claim').setLabel('Assumir').setEmoji('🙋‍♂️').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId('tk_rename').setLabel('Renomear').setEmoji('🏷️').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId('tk_notify').setLabel('Notificar').setEmoji('🔔').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId('tk_pix_ask').setLabel('Mandar Pix').setEmoji('💸').setStyle(ButtonStyle.Success)
        );

        const row2 = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('tk_add_member').setLabel('Add Membro').setEmoji('➕').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId('tk_rem_member').setLabel('Remover').setEmoji('➖').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId('tk_voice').setLabel('Criar Call').setEmoji('📞').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId('btn_close_ticket').setLabel('Fechar Ticket').setEmoji('⛔').setStyle(ButtonStyle.Danger)
        );

        const embed = new EmbedBuilder()
            .setTitle(`${categoryOption.emoji} ${config.ticketWelcomeTitle}`)
            .setDescription(config.ticketWelcomeDesc.replace('{user}', `<@${interaction.user.id}>`))
            .setColor(config.color)
            .addFields(
                { name: '👤 Usuário', value: `<@${interaction.user.id}>`, inline: true },
                { name: '📂 Categoria', value: categoryOption.label, inline: true }
            )
            .setThumbnail(interaction.user.displayAvatarURL())
            .setFooter({ text: config.footerText || 'Sistema Seguro' })
            .setTimestamp();

        await ticketChannel.send({ content: `<@${interaction.user.id}>`, embeds: [embed], components: [row1, row2] });
        
        await interaction.editReply(`✅ Ticket criado: ${ticketChannel}`);

        // --- LOG DE ABERTURA ---
        if (config.ticketLogChannelId) {
            const logChannel = interaction.guild.channels.cache.get(config.ticketLogChannelId);
            if (logChannel) {
                const logEmbed = new EmbedBuilder()
                    .setTitle('🟢 Ticket Aberto')
                    .addFields(
                        { name: 'Aberto por', value: `${interaction.user} (${interaction.user.id})`, inline: true },
                        { name: 'Categoria', value: categoryOption.label, inline: true },
                        { name: 'Canal', value: `${ticketChannel}`, inline: true }
                    )
                    .setColor(0x00FF00) // Verde
                    .setTimestamp();
                logChannel.send({ embeds: [logEmbed] }).catch(() => {});
            }
        }

        // 🔥 O TRUQUE: Resetar o menu de seleção da mensagem original
        // Isso faz o dropdown voltar para "Selecione uma opção..." permitindo clicar de novo
        await interaction.message.edit({ components: [generateTicketMenu(config)] });

    } catch (error) {
        console.error(error);
        await interaction.editReply('❌ Erro ao criar ticket. Verifique permissões do Bot.');
        // Reseta o menu mesmo em caso de erro crítico
        await interaction.message.edit({ components: [generateTicketMenu(config)] });
    }
}
module.exports = execute;