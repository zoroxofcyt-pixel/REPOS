const { EmbedBuilder } = require('discord.js');

async function execute(interaction) {
    const ownerId = interaction.channel.topic;
    
    // Verifica se temos o ID do dono no tópico
    if (!ownerId) return interaction.reply({ content: '❌ Erro: Não foi possível identificar o dono deste ticket (ID não encontrado no tópico).', ephemeral: true });
    
    await interaction.deferReply({ ephemeral: true });

    try {
        // Tenta buscar o usuário no cache ou na API
        const member = await interaction.guild.members.fetch(ownerId);
        
        if (!member) {
            return interaction.editReply('❌ Usuário não encontrado no servidor.');
        }

        // Link direto para o canal do ticket
        const ticketLink = `https://discord.com/channels/${interaction.guild.id}/${interaction.channel.id}`;

        const dmEmbed = new EmbedBuilder()
            .setTitle('🔔 Atualização no seu Ticket')
            .setDescription(`Olá **${member.user.username}**,\n\nA nossa equipe de Staff respondeu ao seu chamado e está aguardando sua resposta.\n\n👉 **[Clique aqui para ir ao Ticket](${ticketLink})**`)
            .setColor(0xFFA500) // Laranja
            .setFooter({ text: `Servidor: ${interaction.guild.name}` })
            .setTimestamp();

        // Envia a DM
        await member.send({ embeds: [dmEmbed] });
        
        // Confirma para o Staff
        await interaction.editReply(`✅ Notificação enviada para a DM de **${member.user.tag}**.`);
        
        // Opcional: Avisar no chat também para registrar
        await interaction.channel.send(`🔔 <@${interaction.user.id}> notificou o usuário via DM.`);

    } catch (error) {
        console.error("Erro ao notificar DM:", error);
        await interaction.editReply('❌ Não foi possível enviar DM para o usuário (Provavelmente DMs fechadas).');
    }
}
module.exports = execute;