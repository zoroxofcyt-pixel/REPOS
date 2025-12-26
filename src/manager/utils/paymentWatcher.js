const { MercadoPagoConfig, Payment } = require('mercadopago');
const { ClientBot, ShopConfig } = require('../../database/models'); // Importar os Models

// Cache para não processar o mesmo pagamento duas vezes
const processedPayments = new Set();

async function startPaymentLoop(managerClient) {
    console.log('[MANAGER] 💸 Sistema de Pagamentos Automático Iniciado.');

    setInterval(async () => {
        try {
            // Pega token do ENV ou do Banco
            const token = process.env.MP_ACCESS_TOKEN;
            if (!token) return;

            const client = new MercadoPagoConfig({ accessToken: token });
            const payment = new Payment(client);

            // Busca últimos pagamentos aprovados
            const history = await payment.search({ options: { status: 'approved', limit: 10 } });

            if (history.results) {
                for (const pay of history.results) {
                    if (processedPayments.has(pay.id)) continue;

                    // Verifica se é uma renovação de bot (pelo metadata que mandamos no instance.js)
                    const metadata = pay.metadata;
                    
                    if (metadata && metadata.type === 'renewal' && metadata.bot_id) {
                        const bot = await ClientBot.findById(metadata.bot_id);
                        
                        if (bot) {
                            const monthsToAdd = parseInt(metadata.months) || 1;
                            
                            // Adiciona o tempo
                            let currentExpire = new Date(bot.subscription.expiresAt);
                            if (currentExpire < new Date()) currentExpire = new Date(); // Se já venceu, conta de agora
                            
                            currentExpire.setDate(currentExpire.getDate() + (monthsToAdd * 30));
                            
                            bot.subscription.expiresAt = currentExpire;
                            bot.subscription.status = 'active';
                            bot.isPaused = false; // Se estava bloqueado, desbloqueia
                            await bot.save();

                            console.log(`[PAGAMENTO] Bot ${bot.botTag} renovado por +${monthsToAdd} meses via PIX!`);
                            
                            // Avisa no canal do Manager
                            if (bot.managerChannelId) {
                                const channel = managerClient.channels.cache.get(bot.managerChannelId);
                                if(channel) channel.send(`✅ **PAGAMENTO APROVADO!**\nO bot foi renovado por **${monthsToAdd} meses**.\nNova validade: ${currentExpire.toLocaleDateString('pt-BR')}`);
                            }
                        }
                    }
                    processedPayments.add(pay.id);
                }
            }
        } catch (error) {
            console.error('[MANAGER] Erro ao verificar pagamentos:', error.message);
        }
    }, 15000); // Verifica a cada 15 segundos
}

module.exports = { startPaymentLoop };