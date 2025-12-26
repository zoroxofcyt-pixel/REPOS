// src/spawner/ticket/actions/claimTicket.js
async function execute(interaction) {
    // Logic: Renames the channel to indicate it's being handled by the staff member.
    try {
        await interaction.channel.setName(`atendendo-${interaction.user.username}`);
        await interaction.reply({ content: `✅ **Ticket assumido por:** ${interaction.user}` });
    } catch (error) {
         console.error("Error claiming ticket:", error);
         await interaction.reply({ content: '❌ Erro ao assumir ticket (verifique permissões).', ephemeral: true });
    }
}
module.exports = execute;