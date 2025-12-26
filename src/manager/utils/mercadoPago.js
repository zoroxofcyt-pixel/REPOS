const { MercadoPagoConfig, Preference, Payment } = require('mercadopago');

const client = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN });
const preference = new Preference(client);
const paymentClient = new Payment(client);

// 1. Cria o Link de Pagamento (Cartão + PIX)
async function createCheckout(amount, description, referenceId, userEmail) {
    try {
        const result = await preference.create({
            body: {
                items: [
                    {
                        title: description,
                        quantity: 1,
                        unit_price: parseFloat(amount),
                        currency_id: 'BRL'
                    }
                ],
                payer: {
                    email: userEmail || 'cliente@email.com'
                },
                external_reference: referenceId, // Identificador ÚNICO (ID do Canal)
                back_urls: {
                    success: "https://discord.com",
                    failure: "https://discord.com",
                    pending: "https://discord.com"
                },
                auto_return: "approved"
            }
        });

        return {
            url: result.init_point, // Link para pagar
            id: result.id
        };
    } catch (error) {
        console.error('Erro MP Checkout:', error);
        return null;
    }
}

// 2. Verifica se alguém pagou aquele Link (Busca pela Referência)
async function checkPaymentByReference(referenceId) {
    try {
        // Busca pagamentos com essa referência externa
        const filters = {
            sort: 'date_created',
            criteria: 'desc',
            external_reference: referenceId
        };
        
        const searchResult = await paymentClient.search({ options: filters });

        if (searchResult.results && searchResult.results.length > 0) {
            // Pega o pagamento mais recente
            const latestPayment = searchResult.results[0];
            return latestPayment.status; // approved, pending, rejected
        }
        
        return 'pending';
    } catch (error) {
        console.error('Erro Check MP:', error);
        return null;
    }
}

module.exports = { createCheckout, checkPaymentByReference };