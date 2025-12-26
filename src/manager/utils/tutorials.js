const { EmbedBuilder } = require('discord.js');

const getTutorialEmbed = () => {
    return new EmbedBuilder()
        .setTitle('📚 Tutorial de Configuração')
        .setColor(0x00FF00)
        .addFields(
            { 
                name: '1️⃣ Criando o Bot', 
                value: '1. Acesse o [Discord Developer Portal](https://discord.com/developers/applications).\n2. Clique em **New Application** e dê um nome.\n3. Vá em **Bot** (menu lateral) e clique em **Reset Token** para copiar seu Token (guarde-o).\n4. Desmarque "Public Bot" (se quiser privado).' 
            },
            { 
                name: '2️⃣ Ativando Intents (IMPORTANTE)', 
                value: 'Na mesma aba **Bot**, desça até "Privileged Gateway Intents".\n✅ **ATIVE AS 3 OPÇÕES:**\n- Presence Intent\n- Server Members Intent\n- Message Content Intent\n*Sem isso o bot NÃO funciona.*' 
            },
            { 
                name: '3️⃣ Convidando o Bot', 
                value: '1. Vá em **OAuth2** > **URL Generator**.\n2. Marque `bot` e `applications.commands`.\n3. Em "Bot Permissions", marque **Administrator**.\n4. Copie o link gerado e convide para seu servidor.' 
            },
            { 
                name: '4️⃣ Registrando no Sistema', 
                value: 'Volte aqui neste servidor e use:\n`/registrar token:SEU_TOKEN key:SUA_KEY`\n\nPronto! Agora use `/configurar` no seu servidor.' 
            }
        )
        .setFooter({ text: 'Siga a ordem exata para evitar erros.' });
};

module.exports = { getTutorialEmbed };