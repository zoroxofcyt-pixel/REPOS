const { EmbedBuilder } = require('discord.js');

let logChannel = null;

// Função chamada pelo adminBot quando ele fica online
function setLogChannel(client) {
    const channelId = process.env.LOG_CHANNEL_ID;
    if (!channelId) return console.warn('⚠️ LOG_CHANNEL_ID não configurado no .env');

    client.channels.fetch(channelId)
        .then(channel => {
            logChannel = channel;
            console.log('📝 Sistema de Logs do Discord: CONECTADO');
        })
        .catch(err => console.error('❌ Erro ao buscar canal de logs:', err));
}

// Função chamada pelo Engine quando um bot liga
function sendBotLog(botTag, ownerId, expiration) {
    if (!logChannel) return;

    const embed = new EmbedBuilder()
        .setTitle('🟢 Bot Iniciado (Cliente)')
        .setColor(0x00FF00) // Verde
        .addFields(
            { name: '🤖 Bot', value: botTag, inline: true },
            { name: '👑 Dono (ID)', value: ownerId, inline: true },
            { name: '📅 Vencimento', value: `<t:${Math.floor(expiration.getTime() / 1000)}:R>`, inline: false }
        )
        .setTimestamp()
        .setFooter({ text: 'Sistema de Bot Farm' });

    logChannel.send({ embeds: [embed] }).catch(() => console.log('Erro ao enviar log para o Discord'));
}

module.exports = { setLogChannel, sendBotLog };