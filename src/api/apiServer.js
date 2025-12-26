const express = require('express');
const { ClientBot } = require('../database/models');
const app = express();

app.use(express.json());

app.get('/api/sync', async (req, res) => {
    const { key } = req.query;

    if (!key) return res.status(401).json({ error: 'Key não fornecida' });

    const botData = await ClientBot.findOne({ gameApiKey: key });
    if (!botData) return res.status(403).json({ error: 'Key inválida' });

    // --- ATUALIZA O HEARTBEAT (O JOGO ESTÁ VIVO!) ---
    botData.lastHeartbeat = new Date();
    
    // Pega as ações pendentes
    const actions = botData.pendingGameActions;

    if (actions.length > 0) {
        const responseData = [...actions];
        botData.pendingGameActions = [];
        await botData.save();
        
        return res.json({ success: true, actions: responseData });
    }

    // Apenas salva o heartbeat se não tiver ações
    await botData.save();
    return res.json({ success: true, actions: [] });
});

function startApiServer() {
    const PORT = process.env.API_PORT || 3000;
    app.listen(PORT, () => {
        console.log(`🌐 API de Integração rodando na porta ${PORT}`);
    });
}

module.exports = startApiServer;