const { REST, Routes } = require('discord.js');
const { initLogger } = require('../../utils/centralLogger');
const { startMaintenanceLoop } = require('../utils/maintenance');

module.exports = {
    name: 'ready',
    once: true,
    async execute(client, commands) {
        console.log(`👑 [MANAGER] Logado como ${client.user.tag}`);
        
        // 1. Inicia Logger Central
        initLogger(client);

        // 2. Registra Comandos Slash
        const rest = new REST({ version: '10' }).setToken(process.env.MANAGER_TOKEN);
        try {
            console.log('⏳ [MANAGER] Atualizando comandos (/) ...');
            
            // Transforma a coleção de comandos em JSON
            const commandsData = commands.map(c => c.data.toJSON());
            
            await rest.put(Routes.applicationCommands(client.user.id), { body: commandsData });
            
            console.log(`✅ [MANAGER] ${commandsData.length} Comandos registrados com sucesso!`);
        } catch (error) {
            console.error('❌ [MANAGER] Erro ao registrar comandos:', error);
        }

        // 3. Inicia Loop de Manutenção (Canais e Avisos)
        startMaintenanceLoop(client);
    },
};