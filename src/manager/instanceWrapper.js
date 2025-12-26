// Este arquivo roda ISOLADO para cada bot
const mongoose = require('mongoose');
const handleInstance = require('./instance'); // Seu arquivo instance.js original
const { Client, GatewayIntentBits, Collection } = require('discord.js');

// Pega os dados enviados pelo Manager
const botData = JSON.parse(process.env.BOT_DATA);

// Conecta ao banco (cada processo precisa da sua conexão ou usar a pool existente)
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/botfarm')
    .then(() => {
        console.log('Database conectada no processo filho.');
        startBot();
    })
    .catch(err => console.error('Erro DB Filho:', err));

function startBot() {
    const client = new Client({
        intents: [
            GatewayIntentBits.Guilds,
            GatewayIntentBits.GuildMessages,
            GatewayIntentBits.MessageContent,
            GatewayIntentBits.GuildMembers
        ]
    });

    // Função fake de log para manter compatibilidade
    const sendLog = (msg) => console.log(msg);

    // Inicia o seu código original
    handleInstance(client, botData, sendLog);

    client.login(botData.token).catch(e => {
        console.error('Falha no Login:', e.message);
        process.exit(1); // Mata o processo se a senha tiver errada
    });
}

// Tratamento de erros globais para não crashar silenciosamente
process.on('uncaughtException', (err) => {
    console.error('CRASH FATAL:', err.stack);
    process.exit(1);
});

process.on('unhandledRejection', (reason) => {
    console.error('Promise Rejeitada:', reason);
});