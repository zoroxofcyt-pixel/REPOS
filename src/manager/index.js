const fs = require('fs'); 
const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require("socket.io");
const mongoose = require('mongoose');
const { Client, GatewayIntentBits, Collection } = require('discord.js');

// 1. Carregamento do .env (Garante MANAGER_TOKEN e CATEGORY_ID)
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

// 2. Importação do Banco de Dados original
const { ClientBot } = require('../database/models');

const farmSessions = new Map();

async function initManager() {
    console.log("==========================================");
    console.log("   MANAGER ENTERPRISE - RESTAURAÇÃO FINAL ");
    console.log("==========================================");

    const app = express();
    const server = http.createServer(app);
    const io = new Server(server);

    app.use(express.json());
    app.use(express.static(path.join(__dirname, 'dashboard/public')));

    // --- CONFIGURAÇÃO DE CADA INSTÂNCIA DE BOT ---
    function setupBotInstance(client) {
        client.commands = new Collection();
        
        // CORREÇÃO PARA O status.js: Injeta o processHandler exigido
        client.processHandler = {
            getRunningBots: () => {
                return Array.from(farmSessions.values()).filter(s => s.isReady());
            }
        };

        // Carregar Comandos (Pasta manager/commands)
        const cmdPath = path.join(__dirname, 'commands');
        if (fs.existsSync(cmdPath)) {
            const files = fs.readdirSync(cmdPath).filter(f => f.endsWith('.js'));
            for (const file of files) {
                const cmd = require(path.join(cmdPath, file));
                const name = cmd.data?.name || file.split('.')[0];
                client.commands.set(name, cmd);
            }
        }

        // Carregar Eventos (Pasta manager/events)
        const evPath = path.join(__dirname, 'events');
        if (fs.existsSync(evPath)) {
            const files = fs.readdirSync(evPath).filter(f => f.endsWith('.js'));
            for (const file of files) {
                const event = require(path.join(evPath, file));
                const eventName = event.name || file.split('.')[0];

                // CORREÇÃO PARA O ready.js:
                // O seu execute(client, commands) precisa da Collection explicitamente
                if (event.once) {
                    client.once(eventName, (...args) => event.execute(client, client.commands));
                } else {
                    client.on(eventName, (...args) => event.execute(client, client.commands));
                }
            }
        }
    }

    // --- SEGURANÇA IP ---
    const IP_FILE = path.join(__dirname, 'allowed-ips.json');
    if (!fs.existsSync(IP_FILE)) fs.writeFileSync(IP_FILE, JSON.stringify(['179.61.185.10', '177.79.105.34']));
    const getIps = () => JSON.parse(fs.readFileSync(IP_FILE));

    app.get('/api/check-access', (req, res) => {
        const ip = (req.headers['cf-connecting-ip'] || req.socket.remoteAddress || '').replace('::ffff:', '');
        res.json({ ip, allowed: getIps().includes(ip) });
    });

    // --- INICIALIZAÇÃO DA FARM ---
    async function startFarm() {
        if(!process.env.MONGO_URI) return;
        try {
            await mongoose.connect(process.env.MONGO_URI);
            console.log("\x1b[32m[SISTEMA] ✅ Banco de Dados Conectado\x1b[0m");

            const bots = await ClientBot.find({}); 
            console.log(`\x1b[35m[FARM] 🚜 Ligando ${bots.length} bots clientes...\x1b[0m`);

            for (const botData of bots) {
                const token = botData.token || botData.botToken;
                if (!token || token === process.env.MANAGER_TOKEN) continue;

                const botId = botData.id || botData._id.toString();
                await new Promise(r => setTimeout(r, 2000));

                const farmBot = new Client({ 
                    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] 
                });
                
                setupBotInstance(farmBot);
                
                farmBot.login(token).then(() => {
                    console.log(`\x1b[32m[FARM] 🟢 ${farmBot.user.tag} ON\x1b[0m`);
                    farmSessions.set(botId, farmBot);
                }).catch(e => console.log(`\x1b[31m[FARM] 🔴 Erro: ${e.message}\x1b[0m`));
            }
        } catch (err) { console.error(err); }
    }

    // --- MANAGER PRINCIPAL ---
    const managerClient = new Client({ 
        intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMembers] 
    });
    
    setupBotInstance(managerClient);
    
    // Verificação de TOKEN
    const managerToken = process.env.MANAGER_TOKEN || process.env.TOKEN;
    if(managerToken) {
        managerClient.login(managerToken).catch(e => console.log("Erro Manager:", e.message));
    } else {
        console.log("\x1b[31m[ERRO] MANAGER_TOKEN não definido no .env!\x1b[0m");
    }

    startFarm();
    server.listen(3000, () => console.log(`[PAINEL] 🟢 Online na porta 3000`));
}

module.exports = initManager;