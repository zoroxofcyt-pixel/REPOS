// deploy-commands.js
require('dotenv').config();
const { REST, Routes, SlashCommandBuilder } = require('discord.js');

const commands = [
    // Comando Admin: Gerar Key
    new SlashCommandBuilder()
        .setName('gerarkey')
        .setDescription('👑 [Admin] Gera uma nova key de acesso')
        .addIntegerOption(option => 
            option.setName('dias')
                .setDescription('Duração em dias')
                .setRequired(true)),

    // Comando Público: Registrar Bot
    new SlashCommandBuilder()
        .setName('registrar')
        .setDescription('🤖 Registre seu bot personalizado'),
    
    // Comando Admin: Status
    new SlashCommandBuilder()
        .setName('status')
        .setDescription('👑 [Admin] Ver status do sistema')
]
.map(command => command.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.MANAGER_TOKEN);

(async () => {
    try {
        console.log('🔄 Atualizando comandos (/) ...');

        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands },
        );

        console.log('✅ Comandos registrados com sucesso!');
    } catch (error) {
        console.error(error);
    }
})();