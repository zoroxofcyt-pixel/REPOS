const mongoose = require('mongoose');

async function connectDB() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('🍃 MongoDB Conectado com Sucesso!');
    } catch (error) {
        console.error('❌ Erro no MongoDB:', error);
        process.exit(1);
    }
}

module.exports = connectDB;