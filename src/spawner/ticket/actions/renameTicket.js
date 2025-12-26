// src/spawner/ticket/actions/renameTicket.js
const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');

// Function to show the modal
async function ask(interaction) {
    const modal = new ModalBuilder().setCustomId('mod_tk_rename').setTitle('Renomear Sala');
    modal.addComponents(new ActionRowBuilder().addComponents(
        new TextInputBuilder().setCustomId('n_name').setLabel('Novo Nome').setStyle(TextInputStyle.Short)
    ));
    await interaction.showModal(modal);
}

// Function to process the modal submission
async function process(interaction) {
    const name = interaction.fields.getTextInputValue('n_name');
    try {
        await interaction.channel.setName(name);
        await interaction.reply(`🏷️ Renomeado para **${name}**`);
    } catch (error) {
         console.error("Error renaming ticket:", error);
         await interaction.reply({ content: '❌ Erro ao renomear sala.', ephemeral: true });
    }
}
module.exports = { ask, process };