const { ClientBot } = require('../../database/models');

async function startSubscriptionWatcher(managerClient, processHandler) {
    console.log('[MANAGER] 📅 Sistema de Assinaturas Iniciado...');

    setInterval(async () => {
        try {
            const now = new Date();
            // Busca bots ativos que já venceram e não são vitalícios
            const expiredBots = await ClientBot.find({
                'subscription.expiresAt': { $lt: now },
                'subscription.status': 'active',
                isPaused: false
            });

            for (const bot of expiredBots) {
                console.log(`[MANAGER] 🚫 A assinatura de ${bot.botTag} venceu! Desligando...`);

                // 1. Atualiza no Banco
                bot.subscription.status = 'expired';
                bot.isPaused = true;
                await bot.save();

                // 2. Para o Processo
                if (processHandler) {
                    await processHandler.stopBot(bot._id);
                    processHandler.broadcastLog(bot._id, 'system', '🔒 Bot bloqueado por falta de pagamento (Vencido).');
                }

                // 3. Avisa no canal de Logs do Manager
                if (bot.managerChannelId) {
                    const channel = managerClient.channels.cache.get(bot.managerChannelId);
                    if (channel) channel.send('🔒 **ALERTA:** A assinatura deste bot venceu e ele foi desligado automaticamente.');
                }
            }
        } catch (error) {
            console.error('[MANAGER] Erro no SubscriptionWatcher:', error);
        }
    }, 60000 * 60); // Verifica a cada 1 hora
}

module.exports = { startSubscriptionWatcher };