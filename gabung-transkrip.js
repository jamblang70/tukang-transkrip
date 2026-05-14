const ytpl = require('ytpl');
const { getSubtitles } = require('youtube-caption-extractor');
const fs = require('fs');

const playlistLink = process.argv[2];

// Fungsi buat bikin jeda biar nggak kena block
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function ambilSemuaTranskrip() {
    try {
        const playlist = await ytpl(playlistLink);
        const fileName = `transkrip_final_${Date.now()}.txt`;
        let finalContent = `PLAYLIST: ${playlist.title}\n\n`;

        console.log(`\n🚀 Memulai Jalur Pro buat Playlist: ${playlist.title}`);

        for (const [index, item] of playlist.items.entries()) {
            try {
                console.log(`[${index + 1}/${playlist.items.length}] Ngambil: ${item.title}`);
                
                // Kita coba ambil subtitle bahasa Indonesia ('id')
                const subtitles = await getSubtitles({ videoID: item.id, lang: 'id' });
                
                const text = subtitles.map(s => s.text).join(' ');
                finalContent += `=== VIDEO: ${item.title} ===\n${text}\n\n`;
                
                // Jeda 2 detik biar aman dari ban IP
                await sleep(2000); 

            } catch (err) {
                try {
                    // Kalau Indo gagal, coba Inggris ('en')
                    const subEn = await getSubtitles({ videoID: item.id, lang: 'en' });
                    const textEn = subEn.map(s => s.text).join(' ');
                    finalContent += `=== VIDEO: ${item.title} ===\n${textEn}\n\n`;
                } catch (errEn) {
                    console.log(`❌ GAGAL TOTAL: ${item.title} (Gak ada subtitle/di-block)`);
                }
            }
        }

        fs.writeFileSync(fileName, finalContent);
        console.log(`\n✅ BERES! Cek file: ${fileName}`);
        
    } catch (err) {
        console.error("Wah, ada masalah jaringan atau link nih, Rief:", err.message);
    }
}

ambilSemuaTranskrip();