const { ActionRowBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const { Key, ClientBot } = require('../../database/models');
const { ensureLogChannel } = require('../../utils/centralLogger');

module.exports = {
    name: 'interactionCreate',
    async execute(interaction, client, commands) {
        // --- 1. COMANDOS SLASH ---
        if (interaction.isChatInputCommand()) {
            const command = commands.get(interaction.commandName);
            if (!command) return;

            try {
                await command.execute(interaction);
            } catch (error) {
                console.error(error);
                if (!interaction.replied) await interaction.reply({ content: '❌ Erro ao executar comando.', ephemeral: true });
            }
        }

        // --- 2. MENU: SELEÇÃO DE RENOVAÇÃO ---
        if (interaction.isStringSelectMenu() && interaction.customId === 'menu_renew_bot') {
            const token = interaction.values[0];

            // Abre Modal
            const modal = new ModalBuilder()
                .setCustomId(`modal_renew_${token}`)
                .setTitle('Renovar Assinatura');

            const inputKey = new TextInputBuilder()
                .setCustomId('input_key')
                .setLabel("Insira a Nova Key")
                .setStyle(TextInputStyle.Short)
                .setRequired(true);

            modal.addComponents(new ActionRowBuilder().addComponents(inputKey));
            await interaction.showModal(modal);
        }

        // --- 3. MODAL: CONFIRMAR RENOVAÇÃO ---
        if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_renew_')) {
            const token = interaction.customId.replace('modal_renew_', '');
            const code = interaction.fields.getTextInputValue('input_key');

            const keyData = await Key.findOne({ code, used: false });
            if (!keyData) return interaction.reply({ content: '❌ Key inválida ou já usada.', ephemeral: true });

            const botData = await ClientBot.findOne({ token });
            if (!botData) return interaction.reply({ content: '❌ Bot não encontrado.', ephemeral: true });

            // Lógica de Renovação
            const now = new Date();
            // Se já venceu, renova a partir de hoje. Se não, soma ao final.
            if (botData.expiresAt < now) botData.expiresAt = now;
            
            botData.expiresAt.setDate(botData.expiresAt.getDate() + keyData.days);
            botData.isPaused = false; // Reativa caso esteja pausado

            keyData.used = true;
            await keyData.save();
            await botData.save();

            // Atualiza o nome do canal de log (-30D)
            await ensureLogChannel(botData);

            await interaction.reply({ content: `✅ **Renovação Concluída!**\n\n🤖 Bot: ${botData.botTag}\n📅 Nova Validade: <t:${Math.floor(botData.expiresAt.getTime()/1000)}:F>\n(Adicionado +${keyData.days} dias)`, ephemeral: true });
        }
    },
};

module.exports = {
    name: 'interactionCreate',
    async execute(interaction, client, commands) {
        // Chama o nosso Handler Poderoso
        require('./interactionHandler')(interaction, client);
    },
};