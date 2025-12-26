const { 
    EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, 
    REST, Routes, SlashCommandBuilder, PermissionFlagsBits, 
    AttachmentBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, 
    ChannelType, StringSelectMenuBuilder, RoleSelectMenuBuilder, ChannelSelectMenuBuilder 
} = require('discord.js');
const { MercadoPagoConfig, Payment } = require('mercadopago'); 
const { ClientBot, ShopConfig } = require('../database/models');

// --- MÓDULOS ---
const VisualController = require('./visuals');
const DashboardController = require('./dashboard');
const FeedbackController = require('./feedback');
const TicketController = require('./ticket/ticketController');
const TicketSystem = require('./ticket/ticketSystem');
const VerificationController = require('./verification/verificationController');
const VerificationSystem = require('./verification/verificationSystem');
const WelcomeController = require('./welcome/welcomeController');
const WelcomeSystem = require('./welcome/welcomeSystem');
const SuggestionController = require('./suggestion/suggestionController');
const SuggestionSystem = require('./suggestion/suggestionSystem');

const GLOBAL_ADMIN_ID = '1360750607027277965';

// --- LISTA DE COMANDOS ---
const commands = [
    new SlashCommandBuilder().setName('alinhamento').setDescription('🚨 [Staff] Inicia alinhamento').addUserOption(o => o.setName('player').setDescription('Usuário').setRequired(true)).addBooleanOption(o => o.setName('dm').setDescription('Avisar na DM?').setRequired(true)),
    new SlashCommandBuilder().setName('configurar').setDescription('⚙️ Painel de Controle'),
    new SlashCommandBuilder().setName('ping').setDescription('📡 Latência'),
    new SlashCommandBuilder().setName('assinatura').setDescription('💳 [Dono] Ver status do plano e renovação'),
    new SlashCommandBuilder().setName('feedback-config').setDescription('🛠️ [Dono] Configura avaliações').addChannelOption(o => o.setName('canal').setDescription('Canal de logs').addChannelTypes(ChannelType.GuildText)).addStringOption(o => o.setName('titulo').setDescription('Título')).addStringOption(o => o.setName('mensagem').setDescription('Texto')),
    new SlashCommandBuilder().setName('feedback-painel').setDescription('💠 [Dono] Envia painel feedback'),
    new SlashCommandBuilder().setName('personalizarticket').setDescription('🎫 [Dono] Editor de tickets').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    new SlashCommandBuilder().setName('configurarverificacao').setDescription('🛡️ [Dono] Configura o sistema de CAPTCHA').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    new SlashCommandBuilder().setName('configurarboasvindas').setDescription('👋 [Dono] Configura mensagens de entrada/saída').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    new SlashCommandBuilder().setName('configurarsugestao').setDescription('💡 [Dono] Configura o sistema de sugestões').setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
].map(c => c.toJSON());

const getLuaFiles = (apiKey) => {
    const apiUrl = process.env.API_BASE_URL || 'http://127.0.0.1:3000';
    const manifest = `fx_version 'cerulean'\ngame 'gta5'\nauthor 'Bot Farm'\nversion '2.0'\nserver_scripts { 'config.lua', 'server.lua' }`;
    const config = `Config = {}\nConfig.ApiUrl = "${apiUrl}/api/sync"\nConfig.BotKey = "${apiKey}"\nConfig.CheckInterval = 10\nConfig.KickMessage = "⛔ BANIDO TEMPORARIAMENTE!\\n\\nMotivo: %s\\n\\nResolva seu alinhamento!"`;
    const server = `local function GetPD(s) local n=GetNumPlayerIdentifiers(s) for i=0,n-1 do local id=GetPlayerIdentifier(s,i) if string.find(id,"discord:") then return string.gsub(id,"discord:","") end end return nil end\nCitizen.CreateThread(function() print("^2[BotFarm] Conectado^7") while true do Citizen.Wait(Config.CheckInterval*1000) PerformHttpRequest(string.format("%s?key=%s",Config.ApiUrl,Config.BotKey), function(e,t,h) if e==200 and t then local d=json.decode(t) if d and d.success and d.actions then for _,k in pairs(d.actions) do if k.action=="BAN" then local ps=GetPlayers() for _,pid in ipairs(ps) do local pd=GetPD(pid) if (tostring(pid)==k.gameId) or (pd==k.userId) then DropPlayer(pid,string.format(Config.KickMessage,k.reason)) end end end end end end end,'GET','',{["Content-Type"]="application/json"}) end end)`;
    return { manifest, config, server };
};

function isScriptOnline(lastHeartbeat) { return lastHeartbeat && (new Date() - new Date(lastHeartbeat)) < 120000; }
const hasPermission = (userId, ownerId) => userId === ownerId || userId === GLOBAL_ADMIN_ID;

function formatTimeRemaining(expiresAt) {
    const now = new Date();
    const diff = new Date(expiresAt) - now;
    if (diff <= 0) return "Vencido";
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    return `${days} Dias e ${hours} Horas`;
}

// Log no Banco
async function sendSystemLog(client, dbData, title, desc, color) {
    try {
        const currentData = await ClientBot.findById(dbData._id);
        if (currentData) {
            if (!currentData.pendingLogs) currentData.pendingLogs = [];
            currentData.pendingLogs.push({
                title, description: desc, color, timestamp: new Date(),
                footer: { text: `Via Manager • ${client.user.username}`, iconURL: client.user.displayAvatarURL() }
            });
            await currentData.save();
        }
    } catch (e) { console.error("Erro Log DB:", e.message); }
}

// Gerar PIX
async function generatePix(amount, email, description, botId, months) {
    const token = process.env.MP_ACCESS_TOKEN; 
    if (!token) throw new Error("Token MP não configurado no Manager.");

    const client = new MercadoPagoConfig({ accessToken: token });
    const payment = new Payment(client);

    const body = {
        transaction_amount: parseFloat(amount),
        description: description,
        payment_method_id: 'pix',
        payer: { email: email },
        metadata: { type: 'renewal', bot_id: botId, months: months }
    };
    return await payment.create({ body });
}

async function handleInstance(client, dbDataInitial, sendLog) {
    client.on('error', (error) => console.error(`[CLIENTE] Erro: ${error.message}`));
    
    client.once('ready', async () => {
        try {
            const botData = await ClientBot.findById(dbDataInitial._id);
            if (botData) {
                botData.botTag = client.user.tag;
                botData.botId = client.user.id;
                botData.isPaused = false; 
                await botData.save();
                await sendSystemLog(client, botData, '🟢 Conexão Estabelecida', `O bot **${client.user.tag}** iniciou com sucesso.`, 0x00FF00);
            }
            const rest = new REST({ version: '10' }).setToken(dbDataInitial.token);
            await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
        } catch (e) { console.error("Erro init:", e); }
    });

    client.on('guildMemberAdd', async (member) => {
        const botData = await ClientBot.findById(dbDataInitial._id);
        if(botData) await WelcomeSystem.handleJoin(member, botData);
    });
    client.on('guildMemberRemove', async (member) => {
        const botData = await ClientBot.findById(dbDataInitial._id);
        if(botData) await WelcomeSystem.handleLeave(member, botData);
    });

    client.on('interactionCreate', async (interaction) => {
        try {
            if (!interaction.guild) return;
            const botData = await ClientBot.findById(dbDataInitial._id);
            if (!botData) return;

            if (await VisualController.handleVisuals(interaction, client, botData)) return;
            if (await FeedbackController.handleFeedback(interaction, client, botData)) return;

            const id = interaction.customId;

            // --- SISTEMA DE ASSINATURA ---
            if ((interaction.isChatInputCommand() && interaction.commandName === 'assinatura') || (id === 'btn_sub_refresh')) {
                if (!hasPermission(interaction.user.id, botData.ownerId)) return interaction.reply({ content: '⛔ Apenas o dono pode ver.', ephemeral: true });
                
                const sub = botData.subscription || {};
                const timeLeft = formatTimeRemaining(sub.expiresAt);
                const isExpired = timeLeft === "Vencido";
                
                const embed = new EmbedBuilder()
                    .setTitle('💎 Gerenciador de Assinatura')
                    .setDescription(`Gerencie o plano do seu bot **${client.user.username}**.\nEvite interrupções renovando antecipadamente.`)
                    .setColor(isExpired ? 0xFF0000 : 0x2B2D31)
                    .addFields(
                        { name: 'Status', value: isExpired ? '🔴 **BLOQUEADO**' : '🟢 **ATIVO**', inline: true },
                        { name: 'Valor Mensal', value: `**${sub.price || 'R$ 25,00'}**`, inline: true },
                        { name: 'Vencimento', value: `\`${new Date(sub.expiresAt).toLocaleDateString('pt-BR')}\``, inline: true },
                        { name: 'Tempo Restante', value: `\`${timeLeft}\``, inline: false }
                    )
                    .setThumbnail(client.user.displayAvatarURL());

                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('btn_sub_renew_menu').setLabel('Renovar Agora').setStyle(ButtonStyle.Success).setEmoji('💸'),
                    new ButtonBuilder().setCustomId('btn_sub_refresh').setLabel('Atualizar Painel').setStyle(ButtonStyle.Secondary).setEmoji('🔄')
                );

                if (interaction.commandName === 'assinatura') await interaction.reply({ embeds: [embed], components: [row], ephemeral: true });
                else await interaction.update({ embeds: [embed], components: [row] });
                return;
            }

            // MENU DE RENOVAÇÃO
            if (id === 'btn_sub_renew_menu') {
                const basePrice = parseFloat((botData.subscription.price || '25').replace('R$', '').replace(',', '.').trim()) || 25.00;
                
                const options = [];
                for (let i = 1; i <= 6; i++) {
                    const discountPercent = (i - 1) * 0.02; 
                    const totalRaw = basePrice * i;
                    const discountAmount = totalRaw * discountPercent;
                    const finalPrice = totalRaw - discountAmount;
                    
                    options.push({
                        label: `${i} Mês${i > 1 ? 'es' : ''}`,
                        description: `Total: R$ ${finalPrice.toFixed(2).replace('.', ',')} (${(discountPercent * 100).toFixed(0)}% OFF)`,
                        value: `${i}_${finalPrice.toFixed(2)}`,
                        emoji: '📅'
                    });
                }

                const row = new ActionRowBuilder().addComponents(
                    new StringSelectMenuBuilder().setCustomId('menu_sub_months').setPlaceholder('Selecione o período...').addOptions(options)
                );
                await interaction.reply({ content: '💳 **Selecione quantos meses deseja adicionar:**', components: [row], ephemeral: true });
                return;
            }

            // GERAR PIX
            if (interaction.isStringSelectMenu() && id === 'menu_sub_months') {
                await interaction.deferReply({ ephemeral: true });
                const [months, price] = interaction.values[0].split('_');
                
                try {
                    const payment = await generatePix(parseFloat(price), 'cliente@bot.com', `Renovação ${months} meses`, botData._id.toString(), parseInt(months));
                    const qrCode = payment.point_of_interaction.transaction_data.qr_code;
                    const buffer = Buffer.from(payment.point_of_interaction.transaction_data.qr_code_base64, 'base64');
                    
                    const embed = new EmbedBuilder()
                        .setTitle(`💠 PIX Gerado: ${months} Meses`)
                        .setDescription(`> **Valor:** R$ ${price.replace('.', ',')}\n\nEscaneie o QR Code ou copie o código abaixo.`)
                        .setColor(0x00AABB)
                        .setImage('attachment://pix.png');

                    await interaction.editReply({ content: `\`\`\`${qrCode}\`\`\``, embeds: [embed], files: [new AttachmentBuilder(buffer, { name: 'pix.png' })] });
                } catch (err) {
                    console.error(err);
                    await interaction.editReply({ content: '❌ Erro ao gerar PIX. Avise o suporte.' });
                }
                return;
            }

            // --- COMANDOS RESTAURADOS (/configurar) ---
            if (interaction.isChatInputCommand() && interaction.commandName === 'configurar') { 
                await DashboardController.showMainMenu(interaction, client, botData); 
                return;
            }
            
            if (interaction.isChatInputCommand() && interaction.commandName === 'feedback-config') { await FeedbackController.configureFeedback(interaction, botData); return; }
            if (interaction.isChatInputCommand() && interaction.commandName === 'feedback-painel') { await FeedbackController.sendFeedbackPanel(interaction, botData); return; }

            // Navegação e Botões
            if (id && (id.startsWith('nav_') || (id.startsWith('btn_') && !id.startsWith('btn_verify_') && !id.startsWith('btn_sug_') && !id.startsWith('btn_sub_')))) {
                if (id === 'nav_visual') await VisualController.showVisualMenu(interaction, client, botData, true);
                if (id === 'nav_home') await DashboardController.showMainMenu(interaction, client, botData, true);
                if (id === 'nav_system') await DashboardController.showSystemMenu(interaction, client, botData, true);
                
                if (id === 'btn_download_script') { 
                    const f = getLuaFiles(botData.gameApiKey);
                    const att = [new AttachmentBuilder(Buffer.from(f.manifest),{name:'fxmanifest.lua'}),new AttachmentBuilder(Buffer.from(f.config),{name:'config.lua'}),new AttachmentBuilder(Buffer.from(f.server),{name:'server.lua'})];
                    await interaction.reply({content:'📩 DM',ephemeral:true}); 
                    await interaction.user.send({content:'Arquivos:', files:att}).catch(()=>{}); 
                }
                
                if (id === 'btn_regen_key') { 
                    const {v4}=require('uuid'); botData.gameApiKey=v4(); 
                    await botData.save(); 
                    await DashboardController.showSystemMenu(interaction, client, botData, true); 
                }

                // REINICIAR / DESLIGAR
                if (id === 'btn_restart') {
                    await interaction.reply({ content: '🔄 **Reiniciando...**', ephemeral: true });
                    await sendSystemLog(client, botData, '🔄 Reinício Manual', `Solicitado por: ${interaction.user.tag}`, 0xFFA500);
                    botData.isPaused = false; 
                    await botData.save();
                    process.exit(0);
                }
                if (id === 'btn_shutdown') {
                    await interaction.reply({ content: '🛑 **Desligando...**', ephemeral: true });
                    await sendSystemLog(client, botData, '🛑 Bot Desligado', `Por: ${interaction.user.tag}`, 0xFF0000);
                    botData.isPaused = true; 
                    await botData.save();
                    process.exit(0);
                }
            }

            // MENUS DE SELEÇÃO
            if (interaction.isRoleSelectMenu() && id && id.startsWith('menu_')) {
                if(id === 'menu_punish_role') { botData.config.punishRoleId = interaction.values[0]; await botData.save(); }
                if(id === 'menu_staff_roles') { botData.config.staffRoleIds = interaction.values; await botData.save(); }
                await DashboardController.showSystemMenu(interaction, client, botData, true);
            }
            if (interaction.isChannelSelectMenu() && id && id.startsWith('menu_')) {
                if(id === 'menu_log_channel') { botData.config.logChannelId = interaction.values[0]; await botData.save(); }
                await DashboardController.showSystemMenu(interaction, client, botData, true);
            }

            // MÓDULOS EXTRAS (Sugestão, Welcome, Verif, Ticket)
            if (interaction.isChatInputCommand() && interaction.commandName === 'configurarsugestao') {
                if (!hasPermission(interaction.user.id, botData.ownerId)) return interaction.reply({content:'⛔', ephemeral:true});
                await SuggestionController.showConfig(interaction, botData); return;
            }
            if ((id && id.startsWith('sug_') && !id.includes('btn')) || (interaction.isModalSubmit() && id === 'mod_sug_visual')) {
                await SuggestionController.handleConfig(interaction, client, botData); return;
            }
            if ((id && id.startsWith('btn_sug_')) || (interaction.isModalSubmit() && id === 'mod_sug_submit')) {
                await SuggestionSystem.handleSystem(interaction, client, botData); return;
            }

            if (interaction.isChatInputCommand() && interaction.commandName === 'configurarboasvindas') {
                if (!hasPermission(interaction.user.id, botData.ownerId)) return interaction.reply({content:'⛔', ephemeral:true});
                await WelcomeController.showConfig(interaction, botData); return;
            }
            if ((id && id.startsWith('wel_')) || (interaction.isModalSubmit() && id.startsWith('mod_wel_'))) {
                await WelcomeController.handleConfig(interaction, client, botData); return;
            }

            if (interaction.isChatInputCommand() && interaction.commandName === 'configurarverificacao') {
                if (!hasPermission(interaction.user.id, botData.ownerId)) return interaction.reply({content:'⛔', ephemeral:true});
                await VerificationController.showConfig(interaction, botData); return;
            }
            if (id && id.startsWith('verif_') && !id.includes('btn_') && !id.includes('captcha')) { await VerificationController.handleConfig(interaction, client, botData); return; }
            if (interaction.isModalSubmit() && id && id.startsWith('mod_verif_')) { await VerificationController.handleConfig(interaction, client, botData); return; }
            if (id && (id.startsWith('btn_verify_') || id === 'verif_captcha_submit')) { await VerificationSystem.handleVerification(interaction, client, botData); return; }

            if (interaction.isChatInputCommand() && interaction.commandName === 'personalizarticket') {
                if (!hasPermission(interaction.user.id, botData.ownerId)) return interaction.reply({content:'⛔', ephemeral:true});
                await TicketController.showTicketConfigPanel(interaction, botData); return;
            }
            if (id && (id.startsWith('tk_') || (interaction.isModalSubmit() && id.startsWith('mod_tk_')))) {
                const isSystemAction = ['tk_leave', 'tk_claim', 'tk_notify', 'tk_voice', 'tk_pix_ask', 'tk_rename', 'tk_add_member', 'tk_rem_member', 'btn_close_ticket', 'tk_confirm_close', 'tk_cancel_close', 'ticket_open_select'].includes(id) || (id && (id.startsWith('mod_tk_pix') || id.startsWith('mod_tk_mem') || id === 'mod_tk_rename' || id === 'mod_tk_close_reason'));
                if (!isSystemAction) { await TicketController.handleTicketConfig(interaction, client, botData); return; }
            }
            const ticketActionIds = ['ticket_open_select', 'tk_leave', 'tk_claim', 'tk_notify', 'tk_voice', 'tk_pix_ask', 'tk_rename', 'tk_add_member', 'tk_rem_member', 'btn_close_ticket', 'tk_confirm_close', 'tk_cancel_close'];
            if ((id && ticketActionIds.includes(id)) || (interaction.isModalSubmit() && (id === 'mod_tk_pix_generate' || id === 'mod_tk_rename' || (id && id.startsWith('mod_tk_mem_')) || id === 'mod_tk_close_reason'))) { await TicketSystem.handleTicketSystem(interaction, client, botData); return; }

            // ALINHAMENTO
            if (interaction.isChatInputCommand() && interaction.commandName === 'alinhamento') {
                let isAllowed = hasPermission(interaction.user.id, botData.ownerId);
                if (!isAllowed && botData.config.staffRoleIds?.length > 0) isAllowed = botData.config.staffRoleIds.some(r=>interaction.member.roles.cache.has(r));
                if(!isAllowed) return interaction.reply({content:'⛔',ephemeral:true});
                if(!isScriptOnline(botData.lastHeartbeat)) return interaction.reply({content:'⚠️ Script Offline',ephemeral:true});
                
                const modal = new ModalBuilder().setCustomId(`alinha_start_${interaction.options.getUser('player').id}_${interaction.options.getBoolean('dm')}`).setTitle('Alinhamento');
                modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('game_id').setLabel("ID FiveM").setStyle(TextInputStyle.Short)));
                modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('reason').setLabel("Motivo").setValue("Alinhamento").setStyle(TextInputStyle.Short)));
                await interaction.showModal(modal);
            }
            if (interaction.isModalSubmit() && id && id.startsWith('alinha_start_')) {
                const [,, tid, dm] = id.split('_'); const gid = interaction.fields.getTextInputValue('game_id');
                await interaction.deferReply({ephemeral:true});
                botData.activeAlignments.push({ targetId: tid, gameId: gid, staffId: interaction.user.id, guildId: interaction.guildId, expiresAt: new Date(Date.now()+86400000) });
                await botData.save();
                const u = await client.users.fetch(tid).catch(()=>null);
                if(u && dm==='true') u.send({embeds:[new EmbedBuilder().setTitle('⚠️ AVISO').setDescription('Compareça ao suporte.').setColor(0xFFA500)]}).catch(()=>{});
                else if(u) interaction.channel.send({content:`${u}`, embeds:[new EmbedBuilder().setTitle('⚠️ AVISO').setDescription('Compareça ao suporte.').setColor(0xFFA500)]});
                
                const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`painel_ban_${tid}_${gid}`).setLabel('Punir').setStyle(ButtonStyle.Danger), new ButtonBuilder().setCustomId(`painel_cancel_${tid}`).setLabel('Cancelar').setStyle(ButtonStyle.Secondary));
                await interaction.user.send({content:`Gestão: ${gid}`, components:[row]}).catch(()=>{});
                await interaction.editReply('✅ Iniciado');
            }
            if (id && id.startsWith('painel_')) {
                if(id.startsWith('painel_ban_')) {
                    const [,,t,g] = id.split('_');
                    botData.pendingGameActions.push({userId:t, gameId:g, action:'BAN', reason:'Manual'});
                    botData.activeAlignments = botData.activeAlignments.filter(a=>a.targetId!==t);
                    await botData.save(); await interaction.update({content:'🚫 Punido', components:[]});
                } else {
                    const t = id.split('_')[2];
                    botData.activeAlignments = botData.activeAlignments.filter(a=>a.targetId!==t);
                    await botData.save(); await interaction.update({content:'✅ Cancelado', components:[]});
                }
            }

        } catch (error) {
            console.error(error);
        }
    });
}

module.exports = handleInstance;