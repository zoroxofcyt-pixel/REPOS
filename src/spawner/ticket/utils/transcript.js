const { AttachmentBuilder } = require('discord.js');

async function createTranscript(channel, messages) {
    // Ordena mensagens da mais antiga para a mais nova
    const sortedMessages = Array.from(messages.values()).reverse();

    let html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Transcript - ${channel.name}</title>
        <style>
            body { background-color: #313338; color: #dbdee1; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 16px; margin: 0; padding: 20px; }
            .header { border-bottom: 1px solid #26272d; padding-bottom: 20px; margin-bottom: 20px; }
            .header h1 { margin: 0; color: #f2f3f5; }
            .header p { color: #949ba4; margin: 5px 0; }
            .message { display: flex; margin-bottom: 20px; }
            .avatar { width: 40px; height: 40px; border-radius: 50%; margin-right: 15px; }
            .content { flex: 1; }
            .username { color: #f2f3f5; font-weight: 600; margin-right: 8px; }
            .timestamp { color: #949ba4; font-size: 12px; }
            .text { color: #dbdee1; white-space: pre-wrap; margin-top: 4px; line-height: 1.375rem; }
            .image-attachment { max-width: 400px; max-height: 400px; border-radius: 8px; margin-top: 10px; display: block; }
            .embed { background-color: #2b2d31; border-left: 4px solid #1e1f22; padding: 10px; border-radius: 4px; margin-top: 5px; max-width: 500px; }
            .bot-tag { background-color: #5865F2; color: white; font-size: 10px; padding: 2px 5px; border-radius: 3px; vertical-align: middle; margin-left: 5px; }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>📄 Transcript: ${channel.name}</h1>
            <p>ID do Canal: ${channel.id}</p>
            <p>Gerado em: ${new Date().toLocaleString('pt-BR')}</p>
            <p>Total de Mensagens: ${sortedMessages.length}</p>
        </div>
        <div class="chat-container">
    `;

    for (const msg of sortedMessages) {
        const author = msg.author;
        const avatarUrl = author.displayAvatarURL({ extension: 'png', size: 128 });
        const date = msg.createdAt.toLocaleString('pt-BR');
        const isBot = author.bot ? '<span class="bot-tag">BOT</span>' : '';
        
        let contentHtml = `<div class="text">${msg.content || ''}</div>`;

        // Tratamento de Imagens
        if (msg.attachments.size > 0) {
            msg.attachments.forEach(att => {
                if (att.contentType && att.contentType.startsWith('image/')) {
                    contentHtml += `<a href="${att.url}" target="_blank"><img src="${att.url}" class="image-attachment"></a>`;
                } else {
                    contentHtml += `<div class="text">[Arquivo: <a href="${att.url}" style="color: #00a8fc;">${att.name}</a>]</div>`;
                }
            });
        }

        // Tratamento de Embeds
        if (msg.embeds.length > 0) {
            msg.embeds.forEach(embed => {
                let embedContent = '';
                if(embed.title) embedContent += `<strong>${embed.title}</strong><br>`;
                if(embed.description) embedContent += `${embed.description}<br>`;
                contentHtml += `<div class="embed" style="border-left-color: ${embed.hexColor || '#1e1f22'}">${embedContent}</div>`;
            });
        }

        html += `
            <div class="message">
                <img src="${avatarUrl}" class="avatar" onerror="this.src='https://cdn.discordapp.com/embed/avatars/0.png'">
                <div class="content">
                    <div>
                        <span class="username">${author.username}</span>
                        ${isBot}
                        <span class="timestamp">${date}</span>
                    </div>
                    ${contentHtml}
                </div>
            </div>
        `;
    }

    html += `
        </div>
    </body>
    </html>
    `;

    const buffer = Buffer.from(html, 'utf-8');
    return new AttachmentBuilder(buffer, { name: `transcript-${channel.name}.html` });
}

module.exports = { createTranscript };