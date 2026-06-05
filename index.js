const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const cron = require('node-cron');
const dotenv = require('dotenv');
const fs = require('fs');

dotenv.config();

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
});

client.on('qr', qr => {
    console.log('Scannez ce QR code avec WhatsApp sur votre téléphone :');
    qrcode.generate(qr, { small: true });
});

// Fonction pour envoyer un message
async function sendReminder(phone, name, current, target, progress, dashboardUrl) {
    const phoneId = `${phone}@c.us`;
    const message = `🌟 BONJOUR ${name} !

📊 Épargne TONTINE.BJ :
💰 ${current} / ${target} FCFA (${progress}%)

👉 Voir ma jauge :
${dashboardUrl}

👉 Payer : MTN/Moov 97XXXXXX
(dis-moi quand c'est fait)`;

    try {
        const result = await client.sendMessage(phoneId, message);
        console.log(`✅ Message envoyé à ${name} (${phone}) - ID: ${result.id.id}`);
        return true;
    } catch (error) {
        console.error(`❌ Erreur pour ${name}:`, error.message);
        return false;
    }
}

// Lire les utilisateurs depuis users.json
function getUsers() {
    try {
        const data = fs.readFileSync('users.json', 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error('❌ Erreur lecture users.json:', err);
        return [];
    }
}

client.on('ready', async () => {
    console.log('✅ WhatsApp Bot connecté et prêt !');
    console.log('📅 Les rappels seront envoyés à 8h00 chaque matin');
    console.log('⏰ Heure actuelle du serveur:', new Date().toLocaleString());
    
    // Planifier l'envoi à 8h00 chaque jour
    cron.schedule('0 8 * * *', async () => {
        console.log('⏰ 8h00 - Envoi des rappels...');
        const users = getUsers();
        
        if (users.length === 0) {
            console.log('⚠️ Aucun utilisateur dans users.json');
            return;
        }
        
        for (const user of users) {
            await sendReminder(
                user.phone,
                user.name,
                user.current,
                user.target,
                user.progress,
                user.dashboard_url
            );
            // Attendre 2s entre chaque message
            await new Promise(r => setTimeout(r, 2000));
        }
        
        console.log('📨 Tous les rappels ont été envoyés !');
    });
    
    console.log('✅ Planification activée - Le bot tourne en arrière-plan');
});

client.initialize();
console.log('🚀 Démarrage du bot WhatsApp...');
console.log('⏳ En attente du scan du QR code...');