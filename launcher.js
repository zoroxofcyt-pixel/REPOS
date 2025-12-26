require('dotenv').config();
const path = require('path');

// Importa a função diretamente
const initManager = require('./src/manager/index.js');

console.log("[LAUNCHER] 🚀 Inicializando Bot Farm Enterprise...");

// Executa a função
try {
    initManager();
} catch (error) {
    console.error("[ERRO CRÍTICO] Falha ao iniciar:", error);
}