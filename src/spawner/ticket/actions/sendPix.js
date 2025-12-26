// src/spawner/ticket/actions/sendPix.js
const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { generatePix } = require('../ticketPayment');

// Função para mostrar o Modal de Cobrança
async function ask(interaction) {
    const modal = new ModalBuilder().setCustomId('mod_tk_pix_generate').setTitle('Gerar Cobrança Pix');
    
    modal.addComponents(
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('p_val').setLabel('Valor (Ex: 15.90)').setStyle(TextInputStyle.Short).setRequired(true)),
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('p_prod').setLabel('Nome do Produto').setStyle(TextInputStyle.Short).setRequired(true)),
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('p_desc').setLabel('Descrição (Opcional)').setStyle(TextInputStyle.Paragraph).setRequired(false))
    );
    
    await interaction.showModal(modal);
}

// Função para processar o Modal e gerar o pagamento
async function process(interaction, dbData) {
    await interaction.deferReply();
    const config = dbData.ticketConfig;
    
    // Verifica se o token existe
    if (!config.mercadoPagoToken) {
        return interaction.editReply({ content: '❌ **Erro:** Token do Mercado Pago não configurado. Peça ao dono para configurar no painel (/personalizarticket > Config. Financeiro).' });
    }

    const valorInput = interaction.fields.getTextInputValue('p_val').replace(',', '.');
    const valor = parseFloat(valorInput);
    const produto = interaction.fields.getTextInputValue('p_prod');
    const desc = interaction.fields.getTextInputValue('p_desc') || `Pagamento via Discord - ${produto}`;

    if (isNaN(valor) || valor <= 0) {
        return interaction.editReply('❌ Valor inválido. Use apenas números e ponto (ex: 10.50).');
    }

    try {
        const pixData = await generatePix(config.mercadoPagoToken, valor, desc, 'cliente@ticket.com');

        if (!pixData) {
            return interaction.editReply('❌ Erro na API do Mercado Pago. Verifique o Token.');
        }

        const embed = new EmbedBuilder()
            .setTitle('💸 Pagamento Gerado')
            .setDescription(`**Produto:** ${produto}\n**Valor:** R$${valor.toFixed(2)}\n\n**Instruções:**\n1. Copie o código abaixo.\n2. Abra seu banco e escolha "Pix Copia e Cola".\n3. Aguarde a confirmação.`)
            .setColor(0x00FF00)
            .setFooter({ text: 'Pagamento Seguro via Mercado Pago' });
        
        let files = [];
        if (pixData.qrCodeBase64) {
            const buffer = Buffer.from(pixData.qrCodeBase64, 'base64');
            files.push({ attachment: buffer, name: 'qrcode.png' });
            embed.setImage('attachment://qrcode.png');
        }

        // Botão de Link Externo (Opcional, se a API retornar link web)
        const rows = [];
        if (pixData.url) {
            rows.push(new ActionRowBuilder().addComponents(
                new ButtonBuilder().setLabel('Pagar no Navegador').setStyle(ButtonStyle.Link).setURL(pixData.url)
            ));
        }

        await interaction.editReply({ embeds: [embed], files: files, components: rows });
        // Envia o código Pix separado para facilitar a cópia no celular
        await interaction.followUp({ content: `\`\`\`${pixData.qrCode}\`\`\`` });

    } catch (error) {
        console.error("Erro ao gerar Pix:", error);
        await interaction.editReply('❌ Ocorreu um erro interno ao gerar o pagamento.');
    }
}

module.exports = { ask, process };