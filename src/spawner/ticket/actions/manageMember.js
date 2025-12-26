// src/spawner/ticket/actions/manageMember.js
const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');

// Function to show modal (Add or Remove based on type)
async function ask(interaction, type) {
    const actionTitle = type === 'add' ? 'Adicionar' : 'Remover';
    const modalId = `mod_tk_mem_${type}`; // e.g., mod_tk_mem_add
    
    const modal = new ModalBuilder().setCustomId(modalId).setTitle(`${actionTitle} Membro`);
    modal.addComponents(new ActionRowBuilder().addComponents(
        new TextInputBuilder().setCustomId('u_id').setLabel('ID do Usuário').setStyle(TextInputStyle.Short)
    ));
    await interaction.showModal(modal);
}

// Function to process member management
async function process(interaction, isAdd) {
    const uid = interaction.fields.getTextInputValue('u_id');
    try {
        if (isAdd) {
            await interaction.channel.permissionOverwrites.edit(uid, { ViewChannel: true, SendMessages: true });
            await interaction.reply(`✅ <@${uid}> adicionado ao ticket.`);
        } else {
            await interaction.channel.permissionOverwrites.delete(uid);
            await interaction.reply(`🚫 <@${uid}> removido do ticket.`);
        }
    } catch (e) { 
        await interaction.reply({content:'❌ Erro (ID inválido ou bot sem permissão).', ephemeral:true}); 
    }
}
module.exports = { ask, process };