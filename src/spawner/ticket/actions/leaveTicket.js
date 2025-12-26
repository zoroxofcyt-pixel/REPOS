// src/spawner/ticket/actions/leaveTicket.js
async function execute(interaction) {
    // Logic: Only the ticket owner (stored in channel topic) can leave.
    // Effect: Removes the user's view permission for the channel.
    const ownerId = interaction.channel.topic;
    if (interaction.user.id !== ownerId) {
        return interaction.reply({ content: '⛔ Apenas o dono do ticket pode sair.', ephemeral: true });
    }
    
    try {
        await interaction.channel.permissionOverwrites.edit(interaction.user.id, { ViewChannel: false });
        await interaction.reply(`👋 <@${interaction.user.id}> saiu do ticket.`);
    } catch (error) {
        console.error("Error leaving ticket:", error);
        await interaction.reply({ content: '❌ Erro ao sair do ticket.', ephemeral: true });
    }
}
module.exports = execute;