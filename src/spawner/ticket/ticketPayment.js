const { MercadoPagoConfig, Payment } = require('mercadopago');

async function generatePix(accessToken, amount, description, payerEmail) {
    if (!accessToken) return null;

    try {
        const client = new MercadoPagoConfig({ accessToken: accessToken });
        const payment = new Payment(client);

        const result = await payment.create({
            body: {
                transaction_amount: parseFloat(amount),
                description: description,
                payment_method_id: 'pix',
                payer: {
                    email: payerEmail || 'cliente@email.com'
                }
            }
        });

        return {
            id: result.id,
            qrCode: result.point_of_interaction.transaction_data.qr_code,
            qrCodeBase64: result.point_of_interaction.transaction_data.qr_code_base64,
            status: result.status,
            url: result.point_of_interaction.transaction_data.ticket_url
        };
    } catch (error) {
        console.error('[TicketPayment] Erro MP:', error);
        return null;
    }
}

module.exports = { generatePix };