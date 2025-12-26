const { EmbedBuilder } = require('discord.js');
const { ClientBot } = require('../../database/models');

async function startLogWatcher(managerClient) {
    console.log('[MANAGER] 👀 Sistema de Entrega de Logs Iniciado...');

    setInterval(async () => {
        try {
            // 1. Busca bots que tenham pelo menos 1 log na fila
            const botsWithLogs = await ClientBot.find({ 
                'pendingLogs.0': { $exists: true } 
            });

            for (const bot of botsWithLogs) {
                // Se o bot não tem canal de manager definido, ignora e limpa para não travar
                if (!bot.managerChannelId) {
                    bot.pendingLogs = [];
                    await bot.save();
                    continue;
                }

                // Tenta pegar o canal no servidor do Manager
                const channel = managerClient.channels.cache.get(bot.managerChannelId);
                
                if (channel) {
                    // Envia cada log pendente
                    for (const log of bot.pendingLogs) {
                        const embed = new EmbedBuilder()
                            .setTitle(log.title)
                            .setDescription(log.description)
                            .setColor(log.color || 0x2B2D31)
                            .setTimestamp(log.timestamp ? new Date(log.timestamp) : new Date())
                            .setFooter(log.footer || { text: 'Manager Log System' });

                        await channel.send({ embeds: [embed] }).catch(err => console.log(`Erro ao enviar log no canal ${channel.name}:`, err.message));
                    }

                    // Limpa a fila do banco e salva
                    bot.pendingLogs = [];
                    await bot.save();
                } else {
                    // Se o canal não existe mais (foi deletado), limpa os logs para não acumular
                    // O syncManagerChannels vai recriar o canal depois se precisar
                    bot.pendingLogs = [];
                    await bot.save();
                }
            }
        } catch (error) {
            console.error('[MANAGER] Erro crítico no LogWatcher:', error);
        }
    }, 3000); // Roda a cada 3 segundos
}

module.exports = { startLogWatcher };