const { SlashCommandBuilder } = require('discord.js');
const { Key, ClientBot } = require('../../database/models');
const { ensureLogChannel } = require('../../utils/centralLogger');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('registrar')
        .setDescription('🤖 Registre seu bot personalizado')
        .addStringOption(o => o.setName('token').setDescription('Token do Bot').setRequired(true))
        .addStringOption(o => o.setName('key').setDescription('Key de Acesso').setRequired(true)),

    async execute(interaction) {
        const token = interaction.options.getString('token');
        const code = interaction.options.getString('key');

        const keyData = await Key.findOne({ code, used: false });
        if (!keyData) return interaction.reply({ content: '❌ **Erro:** Key inválida ou já utilizada.', ephemeral: true });

        const botExists = await ClientBot.findOne({ token });
        if (botExists) return interaction.reply({ content: '❌ **Erro:** Este token já está registrado no sistema.', ephemeral: true });

        await interaction.deferReply({ ephemeral: true });

        // Calcula validade
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + keyData.days);

        const newBot = new ClientBot({
            ownerId: interaction.user.id,
            token: token,
            expiresAt: expiresAt
        });

        // Salva e Consome Key
        keyData.used = true;
        await keyData.save();
        await newBot.save();

        // Cria Canal de Logs
        try { await ensureLogChannel(newBot); } catch (e) { console.error(e); }

        await interaction.editReply({ 
            content: `✅ **Bot Registrado com Sucesso!**\n\n📅 **Validade:** ${keyData.days} Dias\n📂 **Canal de Logs:** Criado na categoria de auditoria.\n\n*Use /configurar no servidor do seu bot para começar.*` 
        });
    }
};