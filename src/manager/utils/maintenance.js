const { ClientBot } = require('../../database/models');
const { ensureLogChannel } = require('../../utils/centralLogger');

async function startMaintenanceLoop(client) {
    console.log('⏰ [MANAGER] Loop de Manutenção Iniciado (1h)');

    const runLoop = async () => {
        const bots = await ClientBot.find({});
        const now = new Date();

        for (const bot of bots) {
            // 1. Atualiza Nome do Canal (Dias Restantes)
            await ensureLogChannel(bot);

            // 2. Aviso de Vencimento (48h)
            const diffTime = bot.expiresAt - now;
            const diffHours = diffTime / (1000 * 60 * 60);

            if (diffHours > 0 && diffHours < 48) {
                // Se não avisou nas últimas 24h
                if (!bot.lastExpirationWarning || (now - bot.lastExpirationWarning) > (24 * 60 * 60 * 1000)) {
                    try {
                        const owner = await client.users.fetch(bot.ownerId);
                        await owner.send(`⚠️ **URGENTE:** Seu bot **${bot.botTag}** vence em menos de 48h!\nUse \`/renovar\` no servidor de suporte para evitar o desligamento.`);
                        
                        bot.lastExpirationWarning = now;
                        await bot.save();
                    } catch (e) {
                        // DM Fechada
                    }
                }
            }
        }
    };

    // Roda agora e agenda para cada 1 hora
    await runLoop();
    setInterval(runLoop, 60 * 60 * 1000);
}

module.exports = { startMaintenanceLoop };