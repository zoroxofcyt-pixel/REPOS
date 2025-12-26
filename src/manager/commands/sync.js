const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { ClientBot } = require('../../database/models');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('sync')
        .setDescription('🛠️ [Admin] Força a criação dos canais de log para novos bots')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction, client) {
        await interaction.deferReply({ ephemeral: true });

        const guild = interaction.guild;
        if (!guild) return interaction.editReply('❌ Este comando só funciona dentro de um servidor.');

        // 1. Busca todos os bots no banco
        const bots = await ClientBot.find({});
        let created = 0;
        let updated = 0;

        try {
            // 2. Garante que a Categoria existe
            let category = guild.channels.cache.find(c => c.name === '🤖 MEUS BOTS' && c.type === ChannelType.GuildCategory);
            
            if (!category) {
                category = await guild.channels.create({
                    name: '🤖 MEUS BOTS',
                    type: ChannelType.GuildCategory,
                    permissionOverwrites: [
                        {
                            id: guild.id,
                            deny: [PermissionFlagsBits.ViewChannel], // Esconde de todos
                        }
                    ]
                });
                console.log('[SYNC] Categoria "🤖 MEUS BOTS" criada.');
            }

            // 3. Loop por cada bot para verificar o canal
            for (const bot of bots) {
                // Nome padrão do canal: 🟢・nome-do-bot
                const statusEmoji = bot.isPaused ? '🔴' : '🟢';
                const cleanName = (bot.botTag || `bot-${bot._id.toString().slice(-4)}`)
                    .toLowerCase()
                    .replace(/[^a-z0-9]/g, '')
                    .slice(0, 25);
                
                const channelName = `${statusEmoji}・${cleanName}`;

                // Tenta achar o canal pelo Tópico (que guarda o ID do bot) ou pelo nome
                let channel = guild.channels.cache.find(c => c.topic === bot._id.toString());

                if (!channel) {
                    // SE NÃO EXISTE, CRIA
                    channel = await guild.channels.create({
                        name: channelName,
                        type: ChannelType.GuildText,
                        parent: category.id,
                        topic: bot._id.toString(), // Importante: O ID do bot fica no tópico
                        permissionOverwrites: [
                            {
                                id: guild.id,
                                deny: [PermissionFlagsBits.ViewChannel],
                            }
                        ]
                    });
                    created++;
                } else {
                    // SE EXISTE, ATUALIZA O NOME (Caso tenha mudado status ou tag)
                    if (channel.name !== channelName) {
                        await channel.setName(channelName).catch(() => {});
                    }
                    updated++;
                }

                // 4. Salva o ID do canal no Banco de Dados (Para o sistema de logs funcionar)
                if (bot.managerChannelId !== channel.id) {
                    bot.managerChannelId = channel.id;
                    await bot.save();
                }
            }

            await interaction.editReply(`✅ **Sincronização Completa!**\n🆕 Canais Criados: ${created}\n🔄 Canais Atualizados: ${updated}\n🤖 Total de Bots: ${bots.length}`);

        } catch (error) {
            console.error(error);
            await interaction.editReply(`❌ Erro durante a sincronização: ${error.message}`);
        }
    },
};