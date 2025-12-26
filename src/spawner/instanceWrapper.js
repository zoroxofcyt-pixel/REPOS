const mongoose = require('mongoose');
const { Client, GatewayIntentBits } = require('discord.js');
const handleInstance = require('./instance'); // Seu arquivo original

// Pega os dados enviados pelo Manager
const botData = JSON.parse(process.env.BOT_DATA);

// Conecta ao banco de dados neste processo isolado
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/botfarm')
    .then(() => {
        // console.log(`[WRAPPER] DB Conectado para ${botData.botTag}`);
        startBot();
    })
    .catch(err => {
        console.error('[WRAPPER] Erro de Conexão DB:', err);
        process.exit(1);
    });

function startBot() {
    const client = new Client({
        intents: [
            GatewayIntentBits.Guilds,
            GatewayIntentBits.GuildMessages,
            GatewayIntentBits.MessageContent,
            GatewayIntentBits.GuildMembers
        ]
    });

    // Função fake de log (pois o Manager já captura o console.log)
    const sendLog = (msg) => console.log(msg);

    // Inicia o seu código original do bot
    handleInstance(client, botData, sendLog);

    client.login(botData.token).catch(e => {
        console.error('Falha no Login do Bot:', e.message);
        process.exit(1);
    });
}

// Proteção contra crashes fatais
process.on('uncaughtException', (err) => {
    console.error('CRASH FATAL:', err.stack);
    process.exit(1);
});

process.on('unhandledRejection', (reason) => {
    console.error('Promise Rejeitada:', reason);
});