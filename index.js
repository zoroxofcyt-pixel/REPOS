require('dotenv').config();
const connectDB = require('./src/database/connect');
const initManager = require('./src/manager/index'); // <--- APONTANDO PARA O INDEX NOVO
const { loadAllBots } = require('./src/spawner/engine');
const startApiServer = require('./src/api/apiServer');

async function main() {
    await connectDB();
    
    // 1. API
    startApiServer();

    // 2. Manager (Admin)
    initManager(); 

    console.log("⏳ Iniciando sistemas...");
    
    // 3. Clientes (Delay para garantir que o Logger do Manager esteja pronto)
    setTimeout(() => {
        loadAllBots(); 
    }, 5000);
}

main();