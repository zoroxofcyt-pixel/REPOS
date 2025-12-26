// src/spawner/ticket/actions/createCall.js
const { ChannelType } = require('discord.js');

async function execute(interaction) {
    await interaction.reply({ content: '🔊 Criando canal de voz...', ephemeral: true });
    try {
        const voice = await interaction.guild.channels.create({
            name: `call-${interaction.channel.name}`,
            type: ChannelType.GuildVoice,
            parent: interaction.channel.parentId,
            permissionOverwrites: interaction.channel.permissionOverwrites.cache
        });
        await interaction.followUp({ content: `✅ Call criada: ${voice}` });
    } catch (e) {
        console.error("Error creating call:", e);
        await interaction.followUp({ content: '❌ Erro ao criar call.', ephemeral: true });
    }
}
module.exports = execute;