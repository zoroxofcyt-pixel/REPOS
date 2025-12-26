const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { ClientBot, BotLog } = require('../../database/models');

function startDashboard(processHandler) {
    const app = express();
    const server = http.createServer(app);
    const io = new Server(server);

    processHandler.io = io;

    app.use(express.static(path.join(__dirname, 'public')));
    app.use(express.json());

    // --- API: LISTA DE BOTS ---
    app.get('/api/bots', async (req, res) => {
        try {
            const bots = await ClientBot.find({});
            const running = processHandler.getRunningBots();
            
            const data = bots.map(b => ({
                id: b._id,
                tag: b.botTag || 'Bot Desconhecido',
                status: running.includes(b._id.toString()) ? 'online' : 'offline',
                avatar: b.botId,
                // AQUI ESTAVA FALTANDO: Enviar os dados de assinatura
                subscription: b.subscription || { 
                    expiresAt: new Date(), 
                    price: 'R$ 25,00', 
                    status: 'expired' 
                }
            }));
            res.json(data);
        } catch (error) {
            console.error(error);
            res.status(500).json([]);
        }
    });

    // --- API: HISTÓRICO DE LOGS ---
    app.get('/api/logs/:id', async (req, res) => {
        try {
            const logs = await BotLog.find({ botId: req.params.id })
                .sort({ timestamp: 1 })
                .limit(200);
            res.json(logs);
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    });

    // --- API: ATUALIZAR ASSINATURA ---
    app.post('/api/subscription/update', async (req, res) => {
        const { id, newDate, newPrice } = req.body;
        try {
            const bot = await ClientBot.findById(id);
            if (bot) {
                if(newDate) bot.subscription.expiresAt = new Date(newDate);
                if(newPrice) bot.subscription.price = newPrice;
                
                // Se der mais dias, reativa o bot automaticamente
                if (new Date(bot.subscription.expiresAt) > new Date()) {
                    bot.subscription.status = 'active';
                    bot.isPaused = false;
                }
                
                await bot.save();
                
                // Opcional: Reiniciar o bot para aplicar mudanças imediatamente
                // processHandler.restartBot(id); 

                res.json({ success: true });
            } else {
                res.status(404).json({ error: 'Bot não encontrado' });
            }
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    });

    // --- API: CONTROLES ---
    app.post('/api/control/:id/:action', async (req, res) => {
        const { id, action } = req.params;
        try {
            if (action === 'start') {
                const bot = await ClientBot.findById(id);
                if(bot) processHandler.startBot(bot);
            }
            if (action === 'stop') await processHandler.stopBot(id);
            if (action === 'restart') await processHandler.restartBot(id);
            
            res.json({ success: true });
        } catch (e) {
            res.status(500).json({ error: e.message });
        }
    });

    app.post('/api/manager/restart', (req, res) => {
        res.json({ success: true });
        process.exit(0);
    });

    server.listen(3000, () => {
        console.log('💻 PAINEL DE CONTROLE: http://localhost:3000');
        require('child_process').exec('start http://localhost:3000');
    });
}

module.exports = startDashboard;