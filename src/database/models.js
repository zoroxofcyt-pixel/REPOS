const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

// --- 1. SCHEMAS DE LOJA E PAGAMENTO (SEU CÓDIGO ORIGINAL) ---
const ShopConfigSchema = new mongoose.Schema({
    price: { type: Number, default: 25.00 },
    title: { type: String, default: 'Bot Farm Premium' },
    description: { type: String, default: 'Acesso completo ao sistema.' },
    days: { type: Number, default: 30 },
    ticketCategoryId: { type: String, default: '' }
});

const PaymentSchema = new mongoose.Schema({
    referenceId: { type: String, required: true },
    userId: { type: String, required: true },
    channelId: { type: String },
    amount: Number,
    status: { type: String, default: 'pending' },
    createdAt: { type: Date, default: Date.now }
});

// --- 2. SCHEMA DE KEYS (SEU CÓDIGO ORIGINAL) ---
const KeySchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true },
    days: { type: Number, required: true },
    used: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
});

// --- 3. SCHEMA PRINCIPAL DO BOT (CLIENTE) ---
const ClientBotSchema = new mongoose.Schema({
    ownerId: { type: String, required: true },
    token: { type: String, required: true }, // Removido 'unique' para evitar conflitos se reiniciar banco
    botTag: { type: String },
    botId: { type: String },
    
    // Status do Gerenciador
    managerChannelId: { type: String, default: null },
    isPaused: { type: Boolean, default: false },
    
    // Configurações Gerais
    config: {
        title: { type: String, default: '⚠️ AVISO' },
        punishRoleId: { type: String, default: '' },
        staffRoleIds: { type: [String], default: [] },
        logChannelId: { type: String, default: '' },
        feedbackChannelId: { type: String, default: '' },
        feedbackTitle: { type: String, default: '💠 SYSTEM_FEEDBACK' },
        feedbackMessage: { type: String, default: '...' },
        feedbackImage: { type: String, default: '' }
    },

    // --- SISTEMA DE SUGESTÕES (ORIGINAL) ---
    suggestionConfig: {
        channelId: { type: String, default: '' },
        panelTitle: { type: String, default: 'Caixa de Sugestões' },
        panelDesc: { type: String, default: 'Tem uma ideia inovadora? Clique abaixo para compartilhar conosco!' },
        cardColor: { type: String, default: '#2B2D31' },
        textColor: { type: String, default: '#FFFFFF' },
        upEmoji: { type: String, default: '✅' },
        downEmoji: { type: String, default: '❌' }
    },

    // --- SISTEMA DE BOAS-VINDAS (ORIGINAL) ---
    welcomeConfig: {
        isActive: { type: Boolean, default: false },
        channelId: { type: String, default: '' },
        joinTitle: { type: String, default: 'Bem vindo(a) ao {server}!' },
        joinDescription: { type: String, default: 'Olá {user}, você acabou de entrar no servidor.\nAgora somos **{count}** membros!' },
        joinImage: { type: String, default: '' },
        leaveTitle: { type: String, default: 'Até logo...' },
        leaveDescription: { type: String, default: '{user} saiu do servidor.\nRestaram **{count}** membros.' },
        leaveImage: { type: String, default: '' },
        color: { type: String, default: '#FEE75C' },
        footerText: { type: String, default: 'Sistema de Monitoramento' }
    },

    // --- SISTEMA DE VERIFICAÇÃO (ORIGINAL) ---
    verificationConfig: {
        isActive: { type: Boolean, default: false },
        roleId: { type: String, default: '' },
        channelId: { type: String, default: '' },
        title: { type: String, default: 'Sistema de Verificação' },
        description: { type: String, default: 'Confirme que você é humano respondendo a um **CAPTCHA** de segurança.' },
        color: { type: String, default: '#00FF00' },
        image: { type: String, default: '' },
        thumbnailUrl: { type: String, default: '' },
        footerText: { type: String, default: 'Sistema de Segurança Automático' },
        btnLabel: { type: String, default: 'Verificar' },
        btnEmoji: { type: String, default: '✅' },
        btnWhyLabel: { type: String, default: 'Por que preciso me verificar?' },
        whyMessage: { type: String, default: '🛡️ **Proteção:** Este sistema impede que robôs entrem no servidor.' },
        dmMessage: { type: String, default: '✅ Parabéns! Você foi verificado com sucesso em **{guild}**.' },
        logChannelId: { type: String, default: '' }
    },

    // --- SISTEMA DE TICKET (ORIGINAL) ---
    ticketConfig: {
        isActive: { type: Boolean, default: false },
        title: { type: String, default: 'Central de Atendimento' },
        description: { type: String, default: 'Selecione uma categoria abaixo para iniciar seu atendimento.' },
        bannerUrl: { type: String, default: '' },
        thumbnailUrl: { type: String, default: '' },
        color: { type: String, default: '#2B2D31' },
        footerText: { type: String, default: 'Sistema de Suporte Inteligente • Protegido' },
        mercadoPagoToken: { type: String, default: '' },
        placeholder: { type: String, default: 'Selecione uma opção...' },
        categories: {
            type: [{
                label: String,
                description: String,
                value: String,
                emoji: String,
                categoryId: String
            }],
            default: []
        },
        ticketWelcomeTitle: { type: String, default: 'Atendimento Iniciado' },
        ticketWelcomeDesc: { type: String, default: 'Olá {user}, aguarde um membro da staff.' },
        ticketLogChannelId: { type: String, default: '' },
        ticketCloseMessage: { type: String, default: 'Seu ticket em **{guild}** foi encerrado.' },
        categoryId: { type: String, default: '' },
        supportRoleIds: { type: [String], default: [] },
        channelId: { type: String, default: '' }
    },

    // --- SISTEMA DE ASSINATURA ---
    subscription: {
        expiresAt: { type: Date, default: () => new Date(Date.now() + 30*24*60*60*1000) }, // Padrão: 30 dias
        price: { type: String, default: 'R$ 25,00' }, 
        status: { type: String, default: 'active' }, 
        planName: { type: String, default: 'Plano Mensal' }
    },

    // --- INTEGRAÇÃO FIVEM ---
    gameApiKey: { type: String, default: () => uuidv4() },
    lastHeartbeat: { type: Date, default: null },
    pendingGameActions: { type: Array, default: [] },
    activeAlignments: { type: Array, default: [] },

    // --- SISTEMA DE LOGS DO PAINEL (NOVO) ---
    pendingLogs: { type: Array, default: [] } 
});

// --- 4. SCHEMA DE LOGS PERSISTENTES (NOVO) ---
const BotLogSchema = new mongoose.Schema({
    botId: { type: String, required: true, index: true }, 
    type: { type: String, default: 'info' }, 
    message: { type: String, required: true },
    timestamp: { type: Date, default: Date.now }
});

// --- 5. EXPORTAÇÃO DOS MODELOS ---
// Aqui garantimos que todos os nomes estão certos para o resto do sistema
const ClientBot = mongoose.model('ClientBot', ClientBotSchema);
const BotLog = mongoose.model('BotLog', BotLogSchema);
const Key = mongoose.model('Key', KeySchema);
const ShopConfig = mongoose.model('ShopConfig', ShopConfigSchema);
const Payment = mongoose.model('Payment', PaymentSchema);

module.exports = {
    ClientBot,
    BotLog,
    Key,
    ShopConfig,
    Payment
};