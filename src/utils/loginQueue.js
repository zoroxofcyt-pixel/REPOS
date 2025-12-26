class LoginQueue {
    constructor() {
        this.queue = [];
        this.processing = false;
        this.delay = 6000; // 6 segundos entre logins (segurança)
    }

    add(fn) {
        this.queue.push(fn);
        this.processNext();
    }

    async processNext() {
        if (this.processing || this.queue.length === 0) return;

        this.processing = true;
        const loginFunction = this.queue.shift();

        try {
            await loginFunction();
        } catch (err) {
            console.error('Erro na fila de login:', err.message);
        }

        // Espera X segundos antes de liberar o próximo
        setTimeout(() => {
            this.processing = false;
            this.processNext();
        }, this.delay);
    }
}

module.exports = new LoginQueue();