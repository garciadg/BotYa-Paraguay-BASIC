const baileys = require('@whiskeysockets/baileys');
const makeWASocket = baileys.default;
const { DisconnectReason } = baileys;
const { Boom } = require('@hapi/boom');
const fs = require('fs');
const { useSingleFileAuthState } = require('./authUtils');

(async () => {
  const { state, saveState } = await useSingleFileAuthState('./auth_info.json');

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: true,
  });

  sock.ev.on('creds.update', saveState);

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;

    const id = msg.key.remoteJid;
    const texto = msg.message.conversation || msg.message.extendedTextMessage?.text || '';

    console.log(`💬 Mensaje de ${id}: ${texto}`);

    if (texto.toLowerCase().includes('hola')) {
      const menu = `🤖 Bienvenido a BotYa Paraguay
1️⃣ Ver precios
2️⃣ Agendar cita
3️⃣ Hablar con asesor`;
      await sock.sendMessage(id, { text: menu });
    }
  });

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === 'close') {
      if ((lastDisconnect?.error)?.output?.statusCode !== DisconnectReason.loggedOut) {
        console.log('🔁 Reconectando...');
        process.exit(1);
      } else {
        console.log('❌ Sesión cerrada');
      }
    } else if (connection === 'open') {
      console.log('✅ Bot conectado correctamente');
    }
  });
})();
