const { ChannelType, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const { ClientBot } = require('../database/models');

// COLOQUE O ID DA SUA CATEGORIA DE LOGS AQUI
const LOG_CATEGORY_ID = '1453201043432149074'; 

let managerClient = null;

function initLogger(client) {
    managerClient = client;
    console.log('✅ [LOGGER] Sistema de Auditoria Ativo.');
}

function getDaysLeft(expiresAt) {
    const now = new Date();
    const diff = new Date(expiresAt) - now;
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days > 0 ? days : 0;
}

async function ensureLogChannel(botData) {
    if (!managerClient || !managerClient.isReady()) return null;

    const guild = managerClient.guilds.cache.first();
    if (!guild) return null;

    const daysLeft = getDaysLeft(botData.expiresAt);
    
    // 1. Limpa o nome do bot para usar no canal
    let safeName = (botData.botTag || 'bot').split('#')[0].replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    if (!safeName) safeName = 'bot';

    // 2. O FIX: Adiciona um Sufixo Único (4 últimos dígitos do Token ou ID)
    // Isso garante que #bot-a1b2 seja diferente de #bot-c3d4
    const uniqueSuffix = botData.botId ? botData.botId.slice(-4) : botData.token.slice(0, 4);
    
    // Nome Final: nome-sufixo-90d
    const channelName = `${safeName}-${uniqueSuffix}-${daysLeft}d`.toLowerCase();

    let channel = null;

    // Tenta achar pelo ID salvo no banco (o mais seguro)
    if (botData.managerChannelId) {
        channel = guild.channels.cache.get(botData.managerChannelId);
    }

    // Se não achou pelo ID, tenta achar pelo NOME EXATO novo
    if (!channel) {
        channel = guild.channels.cache.find(c => c.name === channelName && c.parentId === LOG_CATEGORY_ID);
        if (channel) {
            botData.managerChannelId = channel.id;
            await botData.save();
        }
    }

    // Se ainda não existe, CRIA um novo
    if (!channel) {
        try {
            channel = await guild.channels.create({
                name: channelName,
                type: ChannelType.GuildText,
                parent: LOG_CATEGORY_ID,
                topic: `Dono: <@${botData.ownerId}> | ID Único: ${uniqueSuffix}`,
                permissionOverwrites: [
                    { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] } // Canal Privado
                ]
            });
            
            botData.managerChannelId = channel.id;
            await botData.save();
            
            await channel.send(`📝 **Log Iniciado**\nBot: ${botData.botTag || 'Aguardando Login'}\nID: \`${uniqueSuffix}\`\nValidade: ${daysLeft} dias.`);
        } catch (error) {
            console.error(`❌ Erro ao criar canal: ${error.message}`);
            return null;
        }
    } else {
        // Se já existe, apenas atualiza o nome se os dias mudaram
        if (channel.name !== channelName) {
            try { await channel.setName(channelName); } catch (e) {}
        }
    }

    return channel;
}

async function logAction(botData, action, status, authorName, details, color = 0x0099FF) {
    try {
        const channel = await ensureLogChannel(botData);
        if (!channel) return;

        const embed = new EmbedBuilder()
            .setTitle(`Action: ${action}`)
            .setColor(status === 'SUCCESS' ? 0x00FF00 : 0xFF0000)
            .addFields(
                { name: '🤖 Bot', value: botData.botTag || '...', inline: true },
                { name: '👤 Executor', value: authorName, inline: true },
                { name: '📊 Status', value: status, inline: true },
                { name: '📄 Detalhes', value: details || '...' }
            )
            .setTimestamp();

        if (color && status !== 'SUCCESS') embed.setColor(color);
        await channel.send({ embeds: [embed] });
    } catch (e) {}
}

module.exports = { initLogger, ensureLogChannel, logAction };