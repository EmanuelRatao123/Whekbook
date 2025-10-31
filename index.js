// Carrega as variáveis de ambiente do arquivo .env
require('dotenv').config();

// Importa as classes necessárias da biblioteca discord.js
const { Client, GatewayIntentBits } = require('discord.js');

// Cria uma nova instância do Cliente (o seu bot)
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ]
});

// Define o prefixo para os comandos
const prefix = '!';

// Evento que é disparado quando o bot está pronto e online
client.on('ready', () => {
    console.log(`🤖 Bot ${client.user.tag} está online!`);
});

// Evento que é disparado toda vez que uma mensagem é criada em um canal
client.on('messageCreate', message => {
    // Ignora mensagens de outros bots para evitar loops
    if (message.author.bot) return;

    // Verifica se a mensagem começa com o prefixo definido
    if (message.content.startsWith(prefix)) {
        if (message.content === `${prefix}ping`) {
            message.reply('Pong! 🏓');
        }
    }
});

// Faz o login do bot no Discord usando o token do arquivo .env
client.login(process.env.DISCORD_TOKEN);