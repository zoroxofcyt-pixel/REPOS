const { 
    ActionRowBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, 
    ChannelType, PermissionFlagsBits, EmbedBuilder, ButtonBuilder, ButtonStyle 
} = require('discord.js');
const { Key, ClientBot, ShopConfig, Payment } = require('../../database/models');
const { ensureLogChannel } = require('../../utils/centralLogger');
// Importa o NOVO sistema de Checkout
const { createCheckout, checkPaymentByReference } = require('../utils/mercadoPago');
const { getTutorialEmbed } = require('../utils/tutorials');

// --- FUNÇÃO DE ENTREGA (Reutilizável) ---
async function processDelivery(client, channel, userId, paymentRecord) {
    paymentRecord.status = 'approved';
    await paymentRecord.save();

    const config = await ShopConfig.findOne({}) || { days: 30 };
    const code = `KEY-${Math.random().toString(36).substr(2, 6).toUpperCase()}-${config.days}D`;
    await Key.create({ code, days: config.days });

    const user = await client.users.fetch(userId);

    const dmEmbed = new EmbedBuilder()
        .setTitle('🎉 Pagamento Aprovado!')
        .setDescription(`Seu acesso foi liberado com sucesso.\n\n🔑 **Sua Key:**\n||${code}||\n\n⚠️ **Não compartilhe.**`)
        .addFields({ name: '📅 Validade', value: `${config.days} Dias`, inline: true })
        .setColor(0x00FF00);

    try {
        await user.send({ embeds: [dmEmbed] });
        await user.send({ content: `**Copiar Key:**\n\`\`\`${code}\`\`\`` });
        await user.send({ embeds: [getTutorialEmbed()] }); 
        
        if (channel) await channel.send(`✅ Entrega realizada na DM de <@${userId}>! Fechando ticket em 10s...`);
    } catch (e) {
        if (channel) await channel.send(`❌ **Erro DM:** Copie sua key aqui: ||${code}||`);
    }

    if (channel) setTimeout(() => channel.delete().catch(()=>{}), 10000);
}

module.exports = async (interaction, client) => {
    
    // Slash Commands
    if (interaction.isChatInputCommand()) {
        const cmd = client.commands.get(interaction.commandName);
        if (cmd) await cmd.execute(interaction);
    }
    
    // ---------------------------------------------
    // 1. INICIAR COMPRA
    // ---------------------------------------------
    if (interaction.isButton() && interaction.customId === 'btn_buy_start') {
        await interaction.deferReply({ ephemeral: true });

        // Verifica Configurações
        const config = await ShopConfig.findOne({}) || { price: 25, title: 'Produto', days: 30, ticketCategoryId: '' };
        
        if (!config.ticketCategoryId) {
            return interaction.editReply('❌ **Erro de Config:** O Admin não definiu a Categoria de Tickets. Use `/configloja`.');
        }

        const existingChannel = interaction.guild.channels.cache.find(c => c.topic === interaction.user.id);
        if (existingChannel) return interaction.editReply({ content: `⚠️ Você já tem um carrinho aberto: ${existingChannel}` });

        // Cria Canal na Categoria Configurada
        let channel;
        try {
            channel = await interaction.guild.channels.create({
                name: `compra-${interaction.user.username}`,
                type: ChannelType.GuildText,
                parent: config.ticketCategoryId, // <--- USA A CATEGORIA DO BANCO
                topic: interaction.user.id,
                permissionOverwrites: [
                    { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
                    { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
                    { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] }
                ]
            });
        } catch (error) {
            return interaction.editReply('❌ Erro ao criar canal. Verifique as permissões do bot ou o ID da Categoria.');
        }

        // Gera Link de Checkout (Cartão + PIX)
        // Usamos o ID do canal como referência para saber quem pagou
        const checkoutData = await createCheckout(config.price, `Key ${config.title}`, channel.id, 'cliente@discord.com');
        
        if (!checkoutData) {
            channel.delete();
            return interaction.editReply('❌ Erro no Mercado Pago. Verifique o Token.');
        }

        await Payment.create({
            referenceId: channel.id, // Referência é o canal
            userId: interaction.user.id,
            channelId: channel.id,
            amount: config.price,
            status: 'pending'
        });

        const embedPay = new EmbedBuilder()
            .setTitle('💳 Checkout Seguro')
            .setDescription(`Valor: **R$${config.price.toFixed(2)}**\nProduto: **${config.title}**\n\nClique no botão abaixo para pagar com:\n💳 **Cartão de Crédito** (Até 12x)\n💠 **PIX** (Aprovação Imediata)`)
            .setColor(0x00BFFF);

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setLabel('Pagar Agora').setStyle(ButtonStyle.Link).setURL(checkoutData.url), // Botão Link
            new ButtonBuilder().setCustomId('btn_check_pay').setLabel('Já Paguei').setStyle(ButtonStyle.Success).setEmoji('✅'),
            new ButtonBuilder().setCustomId('btn_cancel_pay').setLabel('Cancelar').setStyle(ButtonStyle.Danger)
        );

        await channel.send({ content: `<@${interaction.user.id}>` });
        await channel.send({ embeds: [embedPay], components: [row] });

        await interaction.editReply({ content: `✅ Carrinho criado: ${channel}` });
    }

    // ---------------------------------------------
    // 2. VERIFICAR PAGAMENTO
    // ---------------------------------------------
    if (interaction.isButton() && interaction.customId === 'btn_check_pay') {
        await interaction.deferReply({ ephemeral: true });
        
        // Busca pelo ID do canal (External Reference)
        const payRecord = await Payment.findOne({ referenceId: interaction.channelId, status: 'pending' });
        if (!payRecord) return interaction.editReply('❌ Nenhum pagamento pendente encontrado.');

        // Verifica no MP
        const status = await checkPaymentByReference(payRecord.referenceId);
        
        if (status === 'approved') {
            await interaction.editReply('✅ **Pagamento Confirmado!**');
            await processDelivery(client, interaction.channel, interaction.user.id, payRecord);
        } else {
            await interaction.editReply('⏳ Pagamento ainda não compensado. Se pagou com Cartão, pode levar alguns segundos.');
        }
    }

    // ---------------------------------------------
    // 3. CANCELAR
    // ---------------------------------------------
    if (interaction.isButton() && interaction.customId === 'btn_cancel_pay') {
        await interaction.reply('🗑️ Cancelando...');
        await Payment.deleteOne({ referenceId: interaction.channelId });
        setTimeout(() => interaction.channel.delete(), 3000);
    }

    // --- RENOVAÇÃO (Mantida) ---
    if (interaction.isStringSelectMenu() && interaction.customId === 'menu_renew_bot') {
        const modal = new ModalBuilder().setCustomId(`mod_renew_${interaction.values[0]}`).setTitle('Renovar');
        modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('k').setLabel('Key').setStyle(TextInputStyle.Short)));
        await interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('mod_renew_')) {
        const token = interaction.customId.replace('mod_renew_', '');
        const code = interaction.fields.getTextInputValue('k');
        const key = await Key.findOne({ code, used: false });
        const bot = await ClientBot.findOne({ token });

        if (!key || !bot) return interaction.reply({ content: '❌ Erro.', ephemeral: true });

        const now = new Date();
        if (bot.expiresAt < now) bot.expiresAt = now;
        bot.expiresAt.setDate(bot.expiresAt.getDate() + key.days);
        bot.isPaused = false;
        
        key.used = true; await key.save(); await bot.save();
        await ensureLogChannel(bot);
        await interaction.reply({ content: `✅ Renovado! +${key.days} dias.`, ephemeral: true });
    }
};

module.exports.processDelivery = processDelivery;