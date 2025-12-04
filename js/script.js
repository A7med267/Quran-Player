const reciterSelect = document.getElementById("chooseReciter");
const surahSelect   = document.getElementById("chooseSurah");
const moshafSelect  = document.getElementById("chooseMoshaf");
const audioPlayer   = document.getElementById("quranPlayer");

// تحميل السور
async function loadSuwar() {
    try {
        const res = await fetch("https://mp3quran.net/api/v3/suwar");
        const data = await res.json();

        surahSelect.innerHTML = '<option selected disabled>اختر السورة</option>';
        
        data.suwar.forEach(surah => {
            surahSelect.innerHTML += `
                <option value="${surah.id}">
                    ${surah.name}
                </option>
            `;
        });
        
        console.log("✅ تم تحميل السور");
    } catch (err) {
        console.error("❌ خطأ تحميل السور:", err);
    }
}

// تحميل القراء
async function loadReciters() {
    try {
        const res = await fetch("https://mp3quran.net/api/v3/reciters?language=ar");
        const data = await res.json();

        reciterSelect.innerHTML = '<option selected disabled>اختر القارئ</option>';
        
        data.reciters.forEach(reciter => {
            reciterSelect.innerHTML += `
                <option value="${reciter.id}">${reciter.name}</option>
            `;
        });
        
        console.log("✅ تم تحميل القراء");
    } catch (err) {
        console.error("❌ خطأ تحميل القرّاء:", err);
    }
}

// عند اختيار قارئ جديد
reciterSelect.addEventListener("change", async function () {
    const reciterId = this.value;
    
    // إعادة تعيين المصاحف والسور
    moshafSelect.innerHTML = '<option selected disabled>اختر الرواية</option>';
    surahSelect.value = "اختر السورة";
    audioPlayer.pause();
    audioPlayer.src = "";

    try {
        const res = await fetch(`https://mp3quran.net/api/v3/reciters?language=ar&reciter=${reciterId}`);
        const data = await res.json();

        if (data.reciters && data.reciters[0] && data.reciters[0].moshaf) {
            data.reciters[0].moshaf.forEach((moshaf, index) => {
                const surahCount = moshaf.surah_list ? moshaf.surah_list.split(',').length : 114;
                moshafSelect.innerHTML += `
                    <option value="${index}" 
                            data-server="${moshaf.server}"
                            data-surah-list="${moshaf.surah_list || ''}">
                        ${moshaf.name} (${surahCount} سورة)
                    </option>
                `;
            });
            
            console.log("✅ تم تحميل الروايات");
        }
    } catch (err) {
        console.error("❌ خطأ تحميل المصاحف:", err);
        alert("حدث خطأ في تحميل الروايات");
    }
});

// عند اختيار رواية جديدة
moshafSelect.addEventListener("change", function() {
    audioPlayer.pause();
    audioPlayer.src = "";
    console.log("✅ تم اختيار الرواية");
});

// تشغيل السورة
function playSurah() {
    const surahId = surahSelect.value;
    const reciterId = reciterSelect.value;
    const selectedMoshaf = moshafSelect.selectedOptions[0];
    
    // التحقق من الاختيارات
    if (!surahId || surahId === "اختر السورة") {
        console.log("⚠️ لم يتم اختيار سورة");
        return;
    }
    
    if (!reciterId || reciterId === "اختر القارئ") {
        alert("⚠️ الرجاء اختيار القارئ أولاً");
        surahSelect.value = "اختر السورة";
        return;
    }
    
    if (!selectedMoshaf || selectedMoshaf.value === "اختر الرواية") {
        alert("⚠️ الرجاء اختيار الرواية أولاً");
        surahSelect.value = "اختر السورة";
        return;
    }

    // التحقق من توفر السورة في الرواية
    const surahList = selectedMoshaf.getAttribute("data-surah-list");
    if (surahList && surahList !== "") {
        const availableSurahs = surahList.split(',');
        if (!availableSurahs.includes(surahId)) {
            const surahName = surahSelect.selectedOptions[0].text;
            alert(`⚠️ عذراً، ${surahName} غير متوفرة في هذه الرواية\nالرجاء اختيار رواية أخرى`);
            surahSelect.value = "اختر السورة";
            return;
        }
    }

    // بناء رابط الصوت
    const moshafServer = selectedMoshaf.getAttribute("data-server");
    const surahNumber = String(surahId).padStart(3, '0'); // تنسيق الرقم: 001, 002, 003
    const audioSrc = `${moshafServer}${surahNumber}.mp3`;

    console.log("🎵 جاري التشغيل...");
    console.log("📻 السورة:", surahSelect.selectedOptions[0].text);
    console.log("🔗 الرابط:", audioSrc);

    // تشغيل الصوت
    audioPlayer.src = audioSrc;
    audioPlayer.load();
    
    audioPlayer.play()
        .then(() => {
            console.log("✅ تم بدء التشغيل بنجاح");
        })
        .catch(err => {
            console.error("❌ خطأ في التشغيل:", err);
            
            // محاولة بدون أصفار
            const altSrc = `${moshafServer}${surahId}.mp3`;
            console.log("🔄 محاولة رابط بديل:", altSrc);
            
            audioPlayer.src = altSrc;
            audioPlayer.load();
            audioPlayer.play()
                .catch(altErr => {
                    console.error("❌ فشل الرابط البديل:", altErr);
                    alert("⚠️ عذراً، لا يمكن تشغيل هذه السورة\nالرجاء اختيار سورة أخرى");
                });
        });
}

// الاستماع لاختيار السورة والرواية
surahSelect.addEventListener("change", playSurah);
moshafSelect.addEventListener("change", () => {
    if (surahSelect.value && surahSelect.value !== "اختر السورة") {
        playSurah();
    }
});

// استماع لأخطاء الصوت
audioPlayer.addEventListener('error', function(e) {
    console.error("❌ خطأ في الملف الصوتي");
});

audioPlayer.addEventListener('loadstart', function() {
    console.log("⏳ جاري التحميل...");
});

audioPlayer.addEventListener('canplay', function() {
    console.log("✅ جاهز للتشغيل");
});

// تحميل البيانات عند فتح الصفحة
loadSuwar();
loadReciters();