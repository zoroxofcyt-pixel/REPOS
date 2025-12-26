const { SlashCommandBuilder } = require('discord.js');
const { ShopConfig } = require('../../database/models');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('configloja')
        .setDescription('💰 [Admin] Configura a loja')
        .addNumberOption(o => o.setName('preco').setDescription('Valor (R$)'))
        .addStringOption(o => o.setName('categoria_id').setDescription('ID da Categoria dos Tickets'))
        .addStringOption(o => o.setName('titulo').setDescription('Nome do produto'))
        .addNumberOption(o => o.setName('dias').setDescription('Dias de duração')),

    async execute(interaction) {
        if (interaction.user.id !== process.env.ADMIN_ID) return interaction.reply({content:'⛔', ephemeral:true});

        let config = await ShopConfig.findOne({});
        if (!config) config = new ShopConfig();

        // Atualiza apenas o que foi preenchido
        if(interaction.options.getNumber('preco')) config.price = interaction.options.getNumber('preco');
        if(interaction.options.getString('categoria_id')) config.ticketCategoryId = interaction.options.getString('categoria_id');
        if(interaction.options.getString('titulo')) config.title = interaction.options.getString('titulo');
        if(interaction.options.getNumber('dias')) config.days = interaction.options.getNumber('dias');

        await config.save();
        
        await interaction.reply({
            content:`✅ **Loja Atualizada!**\n\n🏷️ Produto: ${config.title}\n💵 Preço: R$${config.price.toFixed(2)}\n📂 Categoria ID: ${config.ticketCategoryId || 'Padrão (Configure!)'}\n📅 Duração: ${config.days} dias`, 
            ephemeral:true
        });
    }
};