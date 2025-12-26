// --- IMPORTAÇÕES DAS AÇÕES ---
const openTicket = require('./actions/openTicket');
const closeTicket = require('./actions/closeTicket'); // Agora é um objeto { askReason, processClose }
const claimTicket = require('./actions/claimTicket');
const leaveTicket = require('./actions/leaveTicket');
const notifyMember = require('./actions/notifyMember');
const createCall = require('./actions/createCall');
const renameTicket = require('./actions/renameTicket');
const manageMember = require('./actions/manageMember');
const sendPix = require('./actions/sendPix');

// Função auxiliar para verificar permissão de Staff
function isStaff(interaction, config) {
    if (!config.supportRoleIds || config.supportRoleIds.length === 0) return false;
    return config.supportRoleIds.some(roleId => interaction.member.roles.cache.has(roleId));
}

async function handleTicketSystem(interaction, client, dbData) {
    const config = dbData.ticketConfig;

    // ====================================================
    // 1. ABRIR TICKET (Menu Principal)
    // ====================================================
    if (interaction.isStringSelectMenu() && interaction.customId === 'ticket_open_select') {
        return await openTicket(interaction, client, dbData);
    }

    // ====================================================
    // 2. BOTÕES DE AÇÃO
    // ====================================================
    if (interaction.isButton()) {
        const id = interaction.customId;

        // --- AÇÃO PÚBLICA (Membro) ---
        if (id === 'tk_leave') return await leaveTicket(interaction);

        // --- AÇÕES DE STAFF (Restritas) ---
        const staffActions = [
            'tk_claim', 'tk_notify', 'tk_voice', 'tk_pix_ask', 
            'tk_rename', 'tk_add_member', 'tk_rem_member', 'btn_close_ticket'
        ];
        
        if (staffActions.includes(id)) {
            if (!isStaff(interaction, config)) {
                return interaction.reply({ content: '⛔ Apenas a equipe de Staff pode usar esta função.', ephemeral: true });
            }

            if (id === 'tk_claim') return await claimTicket(interaction);
            if (id === 'tk_notify') return await notifyMember(interaction);
            if (id === 'tk_voice') return await createCall(interaction);
            if (id === 'tk_pix_ask') return await sendPix.ask(interaction);
            if (id === 'tk_rename') return await renameTicket.ask(interaction);
            if (id === 'tk_add_member') return await manageMember.ask(interaction, 'add');
            if (id === 'tk_rem_member') return await manageMember.ask(interaction, 'rem');
            
            // 🔥 CORREÇÃO DO ERRO DE FECHAMENTO AQUI 🔥
            // Antes chamava closeTicket(interaction), agora chama .askReason
            if (id === 'btn_close_ticket') return await closeTicket.askReason(interaction);
        }
    }

    // ====================================================
    // 3. PROCESSAMENTO DE MODAIS (Formulários)
    // ====================================================
    if (interaction.isModalSubmit()) {
        const id = interaction.customId;
        
        // Modal de Pix
        if (id === 'mod_tk_pix_generate') return await sendPix.process(interaction, dbData);
        
        // Modal de Renomear
        if (id === 'mod_tk_rename') return await renameTicket.process(interaction);
        
        // Modais de Membro
        if (id === 'mod_tk_mem_add') return await manageMember.process(interaction, true);
        if (id === 'mod_tk_mem_rem') return await manageMember.process(interaction, false);

        // 🔥 NOVO: Modal de Motivo de Fechamento 🔥
        if (id === 'mod_tk_close_reason') return await closeTicket.processClose(interaction, dbData);
    }
}

module.exports = { handleTicketSystem };