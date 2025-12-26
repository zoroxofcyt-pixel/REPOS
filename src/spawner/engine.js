const { Client, GatewayIntentBits, Partials } = require('discord.js');
const { ClientBot } = require('../database/models');
const loginQueue = require('../utils/loginQueue');
const { sendBotLog } = require('../utils/logger'); // Logger antigo (Webhook)
const { logAction } = require('../utils/centralLogger'); // NOVO LOGGER (Canais)
const handleInstance = require('./instance'); 

const activeInstances = new Map();

async function checkAutoBans(client, dbData) {
    if (!client.isReady()) return;
    if (!dbData.activeAlignments || dbData.activeAlignments.length === 0) return;
    const now = new Date();
    const updated = [];
    let changed = false;

    for (const alinha of dbData.activeAlignments) {
        if (now > alinha.expiresAt) {
            changed = true;
            dbData.pendingGameActions.push({ userId: alinha.targetId, gameId: alinha.gameId, action: 'BAN', reason: 'Auto-Ban 24h' });
            
            // LOG DE AUTO-BAN NO CANAL DO MANAGER
            logAction(dbData, 'AUTO-BAN', 'SUCCESS', 'Sistema (Timer)', `Usuário ${alinha.targetId} (ID: ${alinha.gameId}) banido por tempo excedido.`);
            
            try { (await client.users.fetch(alinha.staffId)).send(`⏰ **AutoBan:** Prazo estourado para ID ${alinha.gameId}.`); } catch(e){}
        } else {
            updated.push(alinha);
        }
    }
    if (changed) {
        dbData.activeAlignments = updated;
        await dbData.save();
    }
}

async function startBot(botDbData) {
    if (activeInstances.has(botDbData.token)) {
        const existingClient = activeInstances.get(botDbData.token);
        if (!existingClient.isReady()) {
            console.log(`♻️ Reiniciando bot ${botDbData.botTag}`);
            
            // LOG DE REINÍCIO
            logAction(botDbData, 'RESTART', 'WARNING', 'Sistema de Proteção', 'Bot detectado offline. Reiniciando processo...');
            
            activeInstances.delete(botDbData.token);
        } else {
            return;
        }
    }

    if (new Date() > botDbData.expiresAt) return; // Se venceu, não liga

    loginQueue.add(async () => {
        if (activeInstances.has(botDbData.token)) return;

        const client = new Client({ 
            intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.DirectMessages], 
            partials: [Partials.GuildMember, Partials.Channel]
        });
        
        handleInstance(client, botDbData, sendBotLog);

        client.on('ready', async () => {
            console.log(`✅ [CLIENTE] ${client.user.tag} Online!`);
            
            // LOG DE ONLINE
            logAction(botDbData, 'STARTUP', 'SUCCESS', 'Console/Engine', 'Bot conectado com sucesso ao Discord.');

            if (!botDbData.gameApiKey) { 
                const { v4: uuidv4 } = require('uuid'); botDbData.gameApiKey = uuidv4(); await botDbData.save();
            }
            const banInterval = setInterval(() => checkAutoBans(client, botDbData), 60000);
            client.on('disconnect', () => {
                clearInterval(banInterval);
                // LOG DE DESCONEXÃO
                logAction(botDbData, 'DISCONNECT', 'ERROR', 'Discord API', 'Conexão perdida.');
            });
        });

        try {
            await client.login(botDbData.token);
            activeInstances.set(botDbData.token, client);
        } catch (error) {
            console.error(`❌ Erro login (${botDbData.ownerId})`);
            logAction(botDbData, 'LOGIN_FAIL', 'ERROR', 'Sistema', 'Token inválido ou erro de conexão.');
            activeInstances.delete(botDbData.token);
        }
    });
}

async function loadAllBots() {
    const bots = await ClientBot.find({ isPaused: false });
    
    // Verifica também se alguém VENCEU agora e precisa ser desligado
    const now = new Date();
    activeInstances.forEach(async (client, token) => {
        const botData = await ClientBot.findOne({ token });
        if (botData && botData.expiresAt < now) {
            client.destroy();
            activeInstances.delete(token);
            logAction(botData, 'SHUTDOWN', 'WARNING', 'Sistema de Licença', 'Assinatura expirada. Bot desligado.');
        }
    });

    bots.forEach(bot => startBot(bot));
}

setInterval(() => { loadAllBots(); }, 15000);

module.exports = { loadAllBots, startBot };