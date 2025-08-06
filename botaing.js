const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

// Inisialisasi client WhatsApp
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
});

// Konfigurasi bot
const config = {
    // ID grup yang akan dimonitor (optional - kosongkan untuk semua grup)
    targetGroups: [],
    
    // Welcome message template
    welcomeMessage: `🎮 Selamat datang {user} di grup *{groupName}*! 

🌟 Terima kasih telah bergabung dengan komunitas kami.

📋 *Peraturan Grup:*
• Perilaku toxic diperbolehkan dalam batas wajar
• Dilarang melakukan jomok (joke yang berlebihan)
• Grup ini khusus untuk main bersama (mabar)
• Dilarang membagikan link apapun - pelanggaran akan mengakibatkan kick otomatis
• Dilarang melakukan promosi dalam bentuk apapun
• Untuk jual-beli link jasa, item, atau akun, silakan gunakan grup JB
• Dilarang membuat drama atau konflik

🎯 Selamat bermain dan semoga dapat bersenang-senang bersama! 🚀`,

    // Goodbye message template
    goodbyeMessage: `👋 Selamat tinggal *{user}*!

Terima kasih sudah menjadi bagian dari grup *{groupName}*.
Semoga kita bisa bertemu lagi di masa depan! 

Good luck dan happy gaming! 🎮✨`,

    linkWarning: `⚠️ *PERINGATAN PELANGGARAN ATURAN* ⚠️

@{user}, membagikan link tidak diperbolehkan dalam grup ini.
Pesan Anda telah dihapus sesuai dengan peraturan grup.

🚨 *PERINGATAN PERTAMA* - Pelanggaran kedua akan mengakibatkan kick otomatis tanpa peringatan lebih lanjut.`,

    // Final warning before kick
    finalKick: `🚫 *PENGELUARAN OTOMATIS DARI GRUP* 

@{user} telah dikeluarkan dari grup karena melanggar peraturan untuk kedua kalinya.

Pelanggaran: Membagikan link yang tidak diperbolehkan dalam grup mabar ini.`,

    // Help untuk tidak bisa join PS
    helpGabisaJoinMessage: `🔧 *BANTUAN UNTUK MASALAH TIDAK DAPAT BERGABUNG KE PRIVATE SERVER* 

Jika Anda mengalami kesulitan bergabung ke Private Server, ikuti langkah-langkah berikut:

*Metode 1 - Reset Aplikasi:*
1️⃣ Keluar dari aplikasi Roblox sepenuhnya
2️⃣ Tutup aplikasi Roblox dari background/recent apps
3️⃣ Setelah aplikasi tertutup, klik kembali link Private Server yang dibagikan
4️⃣ Aplikasi akan terbuka otomatis dan join ke server

*Metode 2 - Persyaratan Akun (13+):*
⚠️ Akun Roblox harus berusia 13+ (tahun pembuatan akun di bawah 2010)

Cara mengubah tahun akun:
1️⃣ Buka aplikasi Roblox
2️⃣ Klik ikon titik tiga (⋯) di pojok kanan bawah
3️⃣ Pilih "Pengaturan" (Settings)
4️⃣ Pilih "Info Akun" (Account Info)
5️⃣ Ubah tanggal lahir ke tahun di bawah 2010

*Metode 3 - Membuat Akun Baru:*
Jika metode di atas memerlukan verifikasi KTP dan tidak dapat dilakukan, solusi paling efektif adalah membuat akun Roblox baru dengan tahun pembuatan di bawah 2010.

💡 Jika masih mengalami kesulitan, silakan hubungi admin grup.`,

    // Help untuk cara join PS
    helpJoinMessage: `🎮 *PANDUAN BERGABUNG KE PRIVATE SERVER ROBLOX*

Berikut adalah langkah-langkah untuk bergabung ke Private Server:

*Melalui Aplikasi Mobile:*
1️⃣ Pastikan aplikasi Roblox sudah terinstall
2️⃣ Salin (copy) link Private Server dari grup
3️⃣ Klik link tersebut atau paste di browser
4️⃣ Aplikasi Roblox akan terbuka otomatis
5️⃣ Tunggu hingga game memuat dan Anda masuk ke server

*Melalui Browser/PC:*
1️⃣ Pastikan sudah login ke akun Roblox di browser
2️⃣ Klik atau paste link Private Server
3️⃣ Klik tombol "Join Server" atau "Play"
4️⃣ Game akan dimuat melalui Roblox Player

*Tips Penting:*
• Pastikan koneksi internet stabil
• Jika server penuh, coba bergabung beberapa saat kemudian
• Pastikan akun Roblox Anda memenuhi persyaratan usia 13+

❓ Jika mengalami kendala, gunakan command /helpgabisajoin untuk troubleshooting.`
};

// Storage untuk warning (hanya perlu 1 warning sebelum kick)
let warnings = new Set();

// Daftar link Roblox Private Server yang diizinkan
const allowedRobloxLinks = [
    'https://www.roblox.com/share?code=0d0b24f63d07c945bc6fe95d2b195317&type=Server',
    'https://www.roblox.com/share?code=783531a80e979540bab8413f564fd0fc&type=Server',
    'https://www.roblox.com/share?code=1c66b587b4cc094d94fac00e2ded5931&type=Server'
];

// Event ketika QR code ready
client.on('qr', (qr) => {
    console.log('📱 Scan QR Code ini dengan WhatsApp Anda:');
    qrcode.generate(qr, {small: true});
});

// Event ketika bot ready
client.on('ready', () => {
    console.log('✅ Bot WhatsApp Roblox sudah siap!');
    console.log(`📞 Terhubung sebagai: ${client.info.pushname}`);
    console.log('🎮 Monitoring welcome, goodbye, dan anti-link...');
});

// Event ketika ada member baru join grup
client.on('group_join', async (notification) => {
    try {
        const chat = await notification.getChat();
        const contact = await notification.getContact();
        
        // Cek apakah grup dalam daftar target (jika ada)
        if (config.targetGroups.length > 0 && !config.targetGroups.includes(chat.id._serialized)) {
            return;
        }
        
        // Buat welcome message
        const welcomeMsg = config.welcomeMessage
            .replace('{user}', `@${contact.number}`)
            .replace('{groupName}', chat.name);
        
        // Kirim welcome message dengan mention
        await chat.sendMessage(welcomeMsg, {
            mentions: [contact]
        });
        
        console.log(`👋 Welcome message dikirim ke ${contact.pushname || contact.number} di grup ${chat.name}`);
        
    } catch (error) {
        console.error('❌ Error saat mengirim welcome message:', error);
    }
});

// Event ketika ada member leave grup
client.on('group_leave', async (notification) => {
    try {
        const chat = await notification.getChat();
        const contact = await notification.getContact();
        
        // Cek apakah grup dalam daftar target (jika ada)
        if (config.targetGroups.length > 0 && !config.targetGroups.includes(chat.id._serialized)) {
            return;
        }
        
        // Buat goodbye message
        const goodbyeMsg = config.goodbyeMessage
            .replace('{user}', contact.pushname || contact.number)
            .replace('{groupName}', chat.name);
        
        // Kirim goodbye message
        await chat.sendMessage(goodbyeMsg);
        
        // Hapus warning user yang leave (cleanup)
        const userId = contact.id._serialized;
        warnings.delete(userId);
        
        console.log(`👋 Goodbye message dikirim untuk ${contact.pushname || contact.number} di grup ${chat.name}`);
        
    } catch (error) {
        console.error('❌ Error saat mengirim goodbye message:', error);
    }
});

// Event untuk monitor pesan
client.on('message', async (message) => {
    try {
        const chat = await message.getChat();
        
        // Hanya proses pesan grup
        if (!chat.isGroup) return;
        
        // Cek apakah grup dalam daftar target (jika ada)
        if (config.targetGroups.length > 0 && !config.targetGroups.includes(chat.id._serialized)) {
            return;
        }
        
        // Handle command /helpgabisajoin
        if (message.body.toLowerCase().trim() === '/helpgabisajoin') {
            await message.reply(config.helpGabisaJoinMessage);
            console.log('🔧 Help gabisa join dikirim ke grup');
            return;
        }
        
        // Handle command /helpjoin
        if (message.body.toLowerCase().trim() === '/helpjoin') {
            await message.reply(config.helpJoinMessage);
            console.log('🔧 Help join dikirim ke grup');
            return;
        }
        
        // Cek apakah pengirim adalah admin
        const contact = await message.getContact();
        const groupChat = await message.getChat();
        const participant = groupChat.participants.find(p => p.id._serialized === contact.id._serialized);
        
        if (participant && (participant.isAdmin || participant.isSuperAdmin)) {
            return; // Skip admin
        }
        
        // Cek apakah pesan mengandung link yang tidak diizinkan
        if (containsDisallowedLink(message.body)) {
            console.log(`?? Link terlarang terdeteksi dari ${contact.pushname || contact.number}: ${message.body}`);
            
            // Hapus pesan
            await message.delete(true);
            
            const userId = contact.id._serialized;
            
            // Cek apakah user sudah pernah dapat warning
            if (warnings.has(userId)) {
                // Sudah pernah warning, langsung kick
                try {
                    await groupChat.removeParticipants([contact.id._serialized]);
                    console.log(`🚫 ${contact.pushname || contact.number} di-kick dari grup ${chat.name} (peringatan ke-2)`);
                    
                    // Hapus warning setelah kick
                    warnings.delete(userId);
                    
                    // Kirim notifikasi kick
                    const kickMsg = config.finalKick.replace('{user}', contact.number);
                    await chat.sendMessage(kickMsg, {
                        mentions: [contact]
                    });
                    
                } catch (kickError) {
                    console.error('❌ Error saat kick member:', kickError);
                    await chat.sendMessage('❌ Gagal kick member. Pastikan bot memiliki izin admin di grup ini.');
                }
            } else {
                // Pertama kali, kasih warning
                warnings.add(userId);
                
                const warningMsg = config.linkWarning.replace('{user}', contact.number);
                await chat.sendMessage(warningMsg, {
                    mentions: [contact]
                });
                
                console.log(`⚠️ Warning pertama diberikan ke ${contact.pushname || contact.number}`);
            }
        }
        
    } catch (error) {
        console.error('❌ Error saat memproses pesan:', error);
    }
});

// Fungsi untuk deteksi link yang tidak diizinkan
function containsDisallowedLink(text) {
    // Cek apakah ada link Roblox Private Server yang diizinkan
    const hasAllowedRobloxLink = allowedRobloxLinks.some(allowedLink => 
        text.includes(allowedLink)
    );
    
    // Jika ada link Roblox yang diizinkan, skip pemeriksaan
    if (hasAllowedRobloxLink) {
        return false;
    }
    
    // Pattern untuk mendeteksi link umum
    const linkPatterns = [
        // HTTP/HTTPS URLs
        /https?:\/\/[^\s]+/gi,
        // www URLs
        /www\.[^\s]+/gi,
        // Domain dengan TLD umum
        /[a-zA-Z0-9-]+\.(com|org|net|edu|gov|mil|int|co|id|me|io|app|ly|to|cc|tv|fm|tk|ml|ga|cf)[^\s]*/gi,
        // WhatsApp invite links
        /chat\.whatsapp\.com\/[^\s]+/gi,
        // Telegram links
        /t\.me\/[^\s]+/gi,
        // Discord invite
        /discord\.gg\/[^\s]+/gi,
        // Short links
        /(bit\.ly|tinyurl\.com|goo\.gl|t\.co|short\.link)\/[^\s]+/gi
    ];
    
    return linkPatterns.some(pattern => pattern.test(text));
}

// Command handler untuk admin
client.on('message', async (message) => {
    const chat = await message.getChat();
    if (!chat.isGroup) return;
    
    const contact = await message.getContact();
    const groupChat = await message.getChat();
    const participant = groupChat.participants.find(p => p.id._serialized === contact.id._serialized);
    
    // Hanya admin yang bisa menggunakan command
    if (!participant || (!participant.isAdmin && !participant.isSuperAdmin)) {
        return;
    }
    
    const command = message.body.toLowerCase().trim();
    
    // Command untuk reset warning
    if (command.startsWith('!reset ')) {
        const mentionedNumbers = message.mentionedIds.map(id => id._serialized);
        mentionedNumbers.forEach(userId => {
            warnings.delete(userId);
        });
        await message.reply(`✅ Warning direset untuk ${mentionedNumbers.length} user.`);
    }
    
    // Command untuk cek warning
    if (command === '!warnings') {
        let warningList = '📊 *Daftar Warning Aktif:*\n\n';
        if (warnings.size === 0) {
            warningList += 'Tidak ada warning aktif saat ini.';
        } else {
            let count = 1;
            warnings.forEach(userId => {
                const user = userId.split('@')[0];
                warningList += `${count}. +${user}: 1/1 warning (kick next time)\n`;
                count++;
            });
        }
        await message.reply(warningList);
    }
    
    // Command untuk status bot
    if (command === '!status') {
        const status = `🤖 *Status Bot Roblox:*
        
✅ Bot aktif dan berjalan
👋 Welcome & Goodbye: Aktif
🚫 Anti-Link: Aktif (kecuali Roblox PS)
📊 Users dengan warning: ${warnings.size}
👥 Monitoring grup: ${chat.name}
⚡ Uptime: ${Math.floor(process.uptime() / 60)} menit

🎮 *Link Roblox PS Diizinkan:*
• Server 1: ...0d0b24f6... ✅
• Server 2: ...783531a8... ✅  
• Server 3: ...1c66b587... ✅`;
        
        await message.reply(status);
    }
    
    // Command untuk tambah link Roblox yang diizinkan
    if (command.startsWith('!addlink ')) {
        const newLink = message.body.substring(9).trim();
        if (newLink.includes('roblox.com/share') && newLink.includes('type=Server')) {
            allowedRobloxLinks.push(newLink);
            await message.reply(`✅ Link Roblox PS baru ditambahkan:\n${newLink}`);
        } else {
            await message.reply('❌ Link harus berupa Roblox Private Server yang valid!');
        }
    }
    
    // Command untuk lihat semua link yang diizinkan
    if (command === '!links') {
        let linkList = '🎮 *Daftar Link Roblox PS yang Diizinkan:*\n\n';
        allowedRobloxLinks.forEach((link, index) => {
            const shortCode = link.match(/code=([a-f0-9]+)/)[1].substring(0, 8);
            linkList += `${index + 1}. Server ${shortCode}...\n`;
        });
        await message.reply(linkList);
    }
});

// Error handling
client.on('auth_failure', () => {
    console.error('❌ Autentikasi gagal!');
});

client.on('disconnected', (reason) => {
    console.log('📱 Client terputus:', reason);
});

process.on('SIGINT', async () => {
    console.log('\n🛑 Menghentikan bot...');
    await client.destroy();
    process.exit(0);
});

// Mulai bot
console.log('🚀 Memulai bot WhatsApp Roblox...');
console.log('🎮 Fitur: Welcome, Goodbye, Anti-Link, /helpjoin, /helpgabisajoin');
client.initialize();