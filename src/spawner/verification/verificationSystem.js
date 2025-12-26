const { ActionRowBuilder, StringSelectMenuBuilder, EmbedBuilder } = require('discord.js');
const { generateCaptchaPanel } = require('./verificationVisuals');

function generateCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; 
    let result = '';
    for (let i = 0; i < 4; i++) result += chars.charAt(Math.floor(Math.random() * chars.length));
    return result;
}

async function handleVerification(interaction, client, dbData) {
    const config = dbData.verificationConfig;

    try {
        // 1. BOTÃO "POR QUE ME VERIFICAR?"
        if (interaction.customId === 'btn_verify_why') {
            return interaction.reply({ 
                content: config.whyMessage || '🛡️ Proteção contra bots.', 
                ephemeral: true 
            });
        }

        // 2. INICIAR
        if (interaction.customId === 'btn_verify_start') {
            if (config.roleId && interaction.member.roles.cache.has(config.roleId)) {
                return interaction.reply({ content: '✅ Você já está verificado!', ephemeral: true });
            }

            const correctCode = generateCode();
            let options = [
                { label: correctCode, value: `correct_${correctCode}`, emoji: '🔓' },
                { label: generateCode(), value: `wrong_1`, emoji: '🔒' },
                { label: generateCode(), value: `wrong_2`, emoji: '🔒' },
                { label: generateCode(), value: `wrong_3`, emoji: '🔒' }
            ];
            options = options.sort(() => Math.random() - 0.5);

            const select = new StringSelectMenuBuilder()
                .setCustomId('verif_captcha_submit')
                .setPlaceholder('Selecione o código que aparece acima...')
                .addOptions(options);

            await interaction.reply({
                embeds: [generateCaptchaPanel(correctCode)],
                components: [new ActionRowBuilder().addComponents(select)],
                ephemeral: true
            });
        }

        // 3. PROCESSAR RESPOSTA
        if (interaction.isStringSelectMenu() && interaction.customId === 'verif_captcha_submit') {
            const selected = interaction.values[0];

            if (selected.startsWith('correct_')) {
                // ACERTOU
                if (!config.roleId) return interaction.update({ content: '⚠️ Erro: Cargo não configurado.', components: [], embeds: [] });

                try {
                    // TENTA DAR O CARGO
                    await interaction.member.roles.add(config.roleId);
                    
                    // --- A. RESPOSTA VISUAL ---
                    const successEmbed = new EmbedBuilder()
                        .setTitle('✅ Verificado com Sucesso!')
                        .setDescription('Você agora tem acesso completo ao servidor.')
                        .setColor(0x00FF00);
                    
                    await interaction.update({ embeds: [successEmbed], components: [] });

                    // --- B. LOGS ---
                    if (config.logChannelId) {
                        const logChannel = interaction.guild.channels.cache.get(config.logChannelId);
                        if (logChannel) {
                            const logEmbed = new EmbedBuilder()
                                .setAuthor({ name: interaction.user.tag, iconURL: interaction.user.displayAvatarURL() })
                                .setDescription(`✅ **${interaction.user}** completou a verificação.`)
                                .addFields({ name: 'ID', value: interaction.user.id, inline: true })
                                .setColor(0x00FF00)
                                .setTimestamp();
                            logChannel.send({ embeds: [logEmbed] }).catch(() => {});
                        }
                    }

                    // --- C. DM ---
                    try {
                        const dmText = (config.dmMessage || 'Verificado em {guild}').replace('{guild}', interaction.guild.name);
                        const dmEmbed = new EmbedBuilder().setTitle('🛡️ Verificação Concluída').setDescription(dmText).setColor(0x00FF00).setTimestamp();
                        await interaction.user.send({ embeds: [dmEmbed] }).catch(() => {});
                    } catch (e) { /* DM fechada */ }

                } catch (e) {
                    console.error("Erro ao dar cargo:", e);
                    // MENSAGEM DE ERRO AMIGÁVEL AO INVÉS DE CRASHAR
                    if (e.code === 50013) {
                        await interaction.update({ 
                            content: '❌ **Erro de Permissão:** O cargo do Bot está abaixo do cargo de Verificação na lista do servidor. Avise um administrador!', 
                            components: [], embeds: [] 
                        });
                    } else {
                        await interaction.update({ content: '❌ Erro desconhecido ao dar cargo.', components: [], embeds: [] });
                    }
                }

            } else {
                // ERROU O CÓDIGO
                await interaction.update({ 
                    content: '❌ **Código Incorreto!** Tente novamente.', 
                    embeds: [], 
                    components: [] 
                });
            }
        }
    } catch (error) {
        console.error("Erro geral no sistema de verificação:", error);
        // Tenta responder se ainda não respondeu
        if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({ content: '❌ Ocorreu um erro interno. Tente novamente.', ephemeral: true });
        }
    }
}

module.exports = { handleVerification };