const { generateWelcomeEmbed } = require('./welcomeVisuals');

// Chamado quando alguém ENTRA
async function handleJoin(member, dbData) {
    const config = dbData.welcomeConfig;
    if (!config || !config.isActive || !config.channelId) return;

    const channel = member.guild.channels.cache.get(config.channelId);
    if (!channel) return;

    try {
        const embed = generateWelcomeEmbed(config, member, 'join');
        await channel.send({ content: `<@${member.id}>`, embeds: [embed] });
    } catch (error) {
        console.error(`Erro ao enviar Welcome no canal ${config.channelId}:`, error);
    }
}

// Chamado quando alguém SAI
async function handleLeave(member, dbData) {
    const config = dbData.welcomeConfig;
    if (!config || !config.isActive || !config.channelId) return;

    const channel = member.guild.channels.cache.get(config.channelId);
    if (!channel) return;

    try {
        const embed = generateWelcomeEmbed(config, member, 'leave');
        await channel.send({ embeds: [embed] });
    } catch (error) {
        console.error(`Erro ao enviar Leave no canal ${config.channelId}:`, error);
    }
}

module.exports = { handleJoin, handleLeave };