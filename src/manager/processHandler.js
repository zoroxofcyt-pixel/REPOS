const { fork } = require('child_process');
const path = require('path');
// Importamos o BotLog agora também
const { ClientBot, BotLog } = require('../database/models');

class ProcessHandler {
    constructor(io) {
        this.processes = new Map(); 
        this.io = io; 
    }

    async startBot(botData) {
        if (this.processes.has(botData._id.toString())) return; 

        this.broadcastLog(botData._id, 'system', '🚀 Inicializando processo isolado...');

        const child = fork(path.join(__dirname, '../spawner/instanceWrapper.js'), [], {
            env: { ...process.env, BOT_DATA: JSON.stringify(botData) },
            stdio: ['pipe', 'pipe', 'pipe', 'ipc']
        });

        this.processes.set(botData._id.toString(), child);

        // Logs do Bot (console.log)
        child.stdout.on('data', (data) => {
            const msg = data.toString().trim();
            if(msg) this.broadcastLog(botData._id, 'info', msg);
        });

        // Erros do Bot (console.error)
        child.stderr.on('data', (data) => {
            const msg = data.toString().trim();
            if(msg) this.broadcastLog(botData._id, 'error', msg);
        });

        child.on('exit', (code) => {
            this.broadcastLog(botData._id, 'error', `💀 Processo morreu (Exit Code: ${code})`);
            this.processes.delete(botData._id.toString());
            if(this.io) this.io.emit('bot_status', { id: botData._id, status: 'offline' });
        });

        if(this.io) this.io.emit('bot_status', { id: botData._id, status: 'online' });
    }

    async stopBot(botId) {
        const child = this.processes.get(botId);
        if (child) {
            child.kill(); 
            this.processes.delete(botId);
            this.broadcastLog(botId, 'system', '🛑 Processo parado manualmente.');
            if(this.io) this.io.emit('bot_status', { id: botId, status: 'offline' });
        }
    }

    async restartBot(botId) {
        await this.stopBot(botId);
        const botData = await ClientBot.findById(botId);
        if(botData) setTimeout(() => this.startBot(botData), 1000);
    }

    // --- A MÁGICA ACONTECE AQUI ---
    async broadcastLog(botId, type, message) {
        const strId = botId.toString();
        
        // 1. Envia em Tempo Real (Socket)
        if (this.io) {
            this.io.emit('log_entry', { 
                botId: strId, 
                type, 
                message, 
                timestamp: new Date() 
            });
        }

        // 2. Salva no Banco (Histórico)
        try {
            await BotLog.create({
                botId: strId,
                type: type,
                message: message,
                timestamp: new Date()
            });
        } catch (e) {
            console.error('Erro ao salvar log no banco:', e);
        }
        
        // 3. Mostra no Terminal do Manager
        const color = type === 'error' ? '\x1b[31m' : (type === 'system' ? '\x1b[33m' : '\x1b[32m');
        console.log(`${color}[${strId.slice(-4)}] ${message}\x1b[0m`);
    }

    getRunningBots() {
        return Array.from(this.processes.keys());
    }
}

module.exports = ProcessHandler;