// 한국어/일본어 UI 전환. 일본어 본문은 별도 라이선스 데이터가 필요합니다.
let appLanguage = 'ko';
const JP_BOOKS = Object.fromEntries([
['창세기','創世記'],['출애굽기','出エジプト記'],['레위기','レビ記'],['민수기','民数記'],['신명기','申命記'],['여호수아','ヨシュア記'],['사사기','士師記'],['룻기','ルツ記'],['사무엘상','サムエル記上'],['사무엘하','サムエル記下'],['열왕기상','列王記上'],['열왕기하','列王記下'],['역대상','歴代誌上'],['역대하','歴代誌下'],['에스라','エズラ記'],['느헤미야','ネヘミヤ記'],['에스더','エステル記'],['욥기','ヨブ記'],['시편','詩編'],['잠언','箴言'],['전도서','コヘレトの言葉'],['아가','雅歌'],['이사야','イザヤ書'],['예레미야','エレミヤ書'],['예레미야애가','哀歌'],['에스겔','エゼキエル書'],['다니엘','ダニエル書'],['호세아','ホセア書'],['요엘','ヨエル書'],['아모스','アモス書'],['오바댜','オバデヤ書'],['요나','ヨナ書'],['미가','ミカ書'],['나훔','ナホム書'],['하박국','ハバクク書'],['스바냐','ゼファニヤ書'],['학개','ハガイ書'],['스가랴','ゼカリヤ書'],['말라기','マラキ書'],['마태복음','マタイによる福音書'],['마가복음','マルコによる福音書'],['누가복음','ルカによる福音書'],['요한복음','ヨハネによる福音書'],['사도행전','使徒言行録'],['로마서','ローマの信徒への手紙'],['고린도전서','コリントの信徒への手紙一'],['고린도후서','コリントの信徒への手紙二'],['갈라디아서','ガラテヤの信徒への手紙'],['에베소서','エフェソの信徒への手紙'],['빌립보서','フィリピの信徒への手紙'],['골로새서','コロサイの信徒への手紙'],['데살로니가전서','テサロニケの信徒への手紙一'],['데살로니가후서','テサロニケの信徒への手紙二'],['디모데전서','テモテへの手紙一'],['디모데후서','テモテへの手紙二'],['디도서','テトスへの手紙'],['빌레몬서','フィレモンへの手紙'],['히브리서','ヘブライ人への手紙'],['야고보서','ヤコブの手紙'],['베드로전서','ペトロの手紙一'],['베드로후서','ペトロの手紙二'],['요한일서','ヨハネの手紙一'],['요한이서','ヨハネの手紙二'],['요한삼서','ヨハネの手紙三'],['유다서','ユダの手紙'],['요한계시록','ヨハネの黙示録']]);
function ui(ko, ja) { return appLanguage === 'ja' ? ja : ko; }
function localizeStaticUI() {
  document.documentElement.lang = appLanguage;
  document.querySelectorAll('[data-i18n-ko]').forEach(el => {
    const value=el.getAttribute('data-i18n-'+appLanguage);
    // 알림 상태처럼 내용이 바뀐 칸은 덮어쓰지 않음
    const changed=el.id==='push-status' && el.textContent!==el.getAttribute('data-i18n-ko') && el.textContent!==el.getAttribute('data-i18n-ja');
    if(value && !changed) el.textContent=value;
  });
  const select=document.getElementById('language-select');if(select)select.value=appLanguage;
  const btn=document.getElementById('user-name-btn');if(btn)btn.textContent='👤 '+(userName||ui('이름 설정','名前設定'));
  updateRecordingLabels();
}
// 언어를 바꿔도 녹음 버튼이 현재 상태를 유지하도록 다시 표시
function updateRecordingLabels() {
  const btn=document.getElementById('record-btn');
  const pauseBtn=document.getElementById('pause-btn');
  if(!btn||!pauseBtn)return;
  if(isRecording){
    btn.innerText=ui('⏹ 녹음 마치기','⏹ 録音終了');
    pauseBtn.innerText=isPaused?ui('▶ 이어서 녹음','▶ 録音再開'):ui('⏸ 잠깐 쉬기','⏸ 一時停止');
    updateTimerText();
  } else if(pendingRecording){
    btn.innerText=ui('🎙 새 녹음은 기존 녹음 처리 후 가능','🎙 保存中の録音を先に処理してください');
  } else if(btn.disabled){
    btn.innerText=ui('⏳ 녹음 저장 중...','⏳ 録音を保存中...');
  }
}
function getMyDeviceId() {
  let id = localStorage.getItem('ohc_device_id');
  if (!id) {
    id = 'dev_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
    localStorage.setItem('ohc_device_id', id);
  }
  return id;
}
async function deleteRecording(docId) {
  if (!confirm(ui('정말 이 녹음을 삭제하시겠습니까?', '本当にこの録音を削除しますか？'))) return;
  try {
    await db.collection('readings').doc(docId).delete();
    alert(ui('삭제되었습니다.', '削除されました。'));
  } catch (e) {
    alert(ui('삭제 실패: ', '削除失敗: ') + e.message);
  }
}




function setAppLanguage(lang) {
  appLanguage = lang === 'ja' ? 'ja' : 'ko';
  try {localStorage.setItem('ohc_language',appLanguage);}catch(_){}
  localizeStaticUI();
  renderPassage();
  refreshLocaleLabels();
  if (latestSnapshot) redrawSharing(latestSnapshot);
}
function refreshLocaleLabels() {
  if(appLanguage!=='ja')return;
  const replacements=[
    ['녹음 중','録音中'],['일시정지','一時停止'],['녹음방에 등록되었습니다','録音室に投稿しました'],
    ['업로드 실패','アップロード失敗'],['완독','通読完了'],['개근 중','連続通読中'],
    ['365일 상세 기록 보기','365日詳細を見る'],['녹음 보관기간(7일)이 종료되었습니다. 완독 기록은 유지됩니다.','録音の保存期間（7日）が終了しました。通読記録は保持されます。'],
    ['아직 올라온 녹음이 없습니다. 첫 번째로 말씀을 녹음해 올려보세요!','まだ録音がありません。最初の録音を投稿してください。'],
    ['녹음을 완료하면 성도님별 365일 완독 현황이 이곳에 자동으로 표시됩니다.','録音を完了すると、会員別の365日通読状況がここに表示されます。']
  ];
  ['sharing-list','status-list','upload-status','recording-notice','timer-display','church-summary-note'].forEach(id=>{
    const root=document.getElementById(id);if(!root)return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const n=walker.currentNode;
      let text=n.nodeValue;
      for(const [ko,ja] of replacements)text=text.replaceAll(ko,ja);
      if(text!==n.nodeValue)n.nodeValue=text;
    }
  });
}
function initAppLanguage() {
  try {appLanguage=localStorage.getItem('ohc_language')==='ja'?'ja':'ko';}catch(_){}
  localizeStaticUI();
}
function translatePassageTitle(title) {
  if(appLanguage!=='ja')return title;
  return title.replace(/창세기|출애굽기|레위기|민수기|신명기|여호수아|사사기|룻기|사무엘상|사무엘하|열왕기상|열왕기하|역대상|역대하|에스라|느헤미야|에스더|욥기|시편|잠언|전도서|아가|이사야|예레미야애가|예레미야|에스겔|다니엘|호세아|요엘|아모스|오바댜|요나|미가|나훔|하박국|스바냐|학개|스가랴|말라기|마태복음|마가복음|누가복음|요한복음|사도행전|로마서|고린도전서|고린도후서|갈라디아서|에베소서|빌립보서|골로새서|데살로니가전서|데살로니가후서|디모데전서|디모데후서|디도서|빌레몬서|히브리서|야고보서|베드로전서|베드로후서|요한일서|요한이서|요한삼서|유다서|요한계시록/g,m=>JP_BOOKS[m]||m).replace(/장/g,'章').replace(/편/g,'編');
}

// 본문 글자 크기는 이 기기에 저장하며, 인터페이스 크기에는 영향을 주지 않습니다.
const BIBLE_FONT_MIN = 17;
const BIBLE_FONT_MAX = 39;
function applyBibleFontSize(value) {
  const size = Math.max(BIBLE_FONT_MIN, Math.min(BIBLE_FONT_MAX, value));
  document.documentElement.style.setProperty('--bible-font-size', size + 'px');
  const label = document.getElementById('font-size-indicator');
  if (label) label.textContent = size + 'px';
  try { localStorage.setItem('ohc_bible_font_size', String(size)); } catch (_) {}
}
function changeBibleFontSize(delta) {
  const current = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--bible-font-size'), 10) || 25;
  applyBibleFontSize(current + delta);
}
function initBibleFontSize() {
  let saved = 25;
  try { saved = Number(localStorage.getItem('ohc_bible_font_size')) || 25; } catch (_) {}
  applyBibleFontSize(Number.isFinite(saved) ? saved : 25);
}

// 1. Firebase 초기화
const firebaseConfig = {
  apiKey: "AIzaSyAM3a4pZyL3b9tzb2ciQ5srmfyfNcaVJBo",
  authDomain: ["ohc-bible-reading", "firebaseapp", "com"].join("."),
  projectId: "ohc-bible-reading",
  storageBucket: ["ohc-bible-reading", "firebasestorage", "app"].join("."),
  messagingSenderId: "215577869322",
  appId: "1:215577869322:web:4a2c4881aec04ada5733f3",
  measurementId: "G-TW2R012D0S"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// 2. Cloudinary 설정
const CLOUD_NAME = "wjeno2xh";
const UPLOAD_PRESET = "ohc_voice";

// 3. 성도 이름 관리 (최초 1회 입력 후 기기에 자동 저장)
let userName = localStorage.getItem("ohc_user_name") || "";
function checkUserName() {
  if (!userName) {
    const input = prompt(ui('성함과 직분을 입력해 주세요. (예: 김철수 장로)','お名前と役職を入力してください。'));
    if (input && input.trim()) {
      userName = input.trim();
      localStorage.setItem("ohc_user_name", userName);
    } else {
      userName = "익명 성도";
    }
  }
  document.getElementById("user-name-btn").innerText = "👤 " + userName;
}
function changeUserName() {
  const input = prompt(ui('변경할 성함과 직분을 입력해 주세요:','変更するお名前と役職を入力してください:'), userName);
  if (input && input.trim()) {
    userName = input.trim();
    localStorage.setItem("ohc_user_name", userName);
    document.getElementById("user-name-btn").innerText = "👤 " + userName;
  }
  if (localFcmToken) {
  db.collection('fcm_tokens').doc(localFcmToken).set({ userName: userName }, { merge: true }).catch(() => {});
}

}

// 4. 성경 본문 및 365일 계획표 표시
// 2027년 읽기 계획: 기기 현지시간 오전 6시에 새 일차 시작
const READING_YEAR = 2027;
const READING_DAY_START_HOUR = 6;
let currentDay = 1;
let activeReadingDateKey = '';
function getReadingDayInfo(now = new Date()) {
  // 오전 6시 이전에는 전날의 성경읽기 날짜를 사용합니다.
  const effective = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (now.getHours() < READING_DAY_START_HOUR) effective.setDate(effective.getDate() - 1);
  const key = effective.getFullYear() + '-' + String(effective.getMonth() + 1).padStart(2, '0') + '-' + String(effective.getDate()).padStart(2, '0');
  const yearStart = new Date(READING_YEAR, 0, 1);
  const days = Math.round((Date.UTC(effective.getFullYear(), effective.getMonth(), effective.getDate()) - Date.UTC(READING_YEAR, 0, 1)) / 86400000) + 1;
  return { key, day: Math.max(1, Math.min(365, days)), outOfYear: effective.getFullYear() !== READING_YEAR };
}
function syncReadingDay(force = false) {
  const info = getReadingDayInfo();
  if (force || info.key !== activeReadingDateKey) {
    activeReadingDateKey = info.key;
    saveReadingPosition();
    currentDay = info.day;
    renderPassage();
  }
}
function scheduleReadingDayCheck() {
  // 매 15초 확인: 브라우저가 열린 상태에서도 오전 6시가 지나면 자동 변경
  setInterval(() => syncReadingDay(), 15000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncReadingDay();
  });
  window.addEventListener('focus', () => syncReadingDay());
}

let currentPart = 0;
let wakeLock = null;

function updateTodayReadingSummary() {
  const el=document.getElementById('today-reading-books');
  if(!el)return;
  const plan=getPlanForDay(getReadingDayInfo().day);
  el.textContent=[plan.otTitle,plan.ntTitle,plan.psTitle].filter(Boolean).map(translatePassageTitle).join(' / ');
}
// --- 요미가나(후리가나) 변환기 설정 ---
let kuroshiroInstance = null;
let isKuroshiroReady = false;
let isYomiganaOn = localStorage.getItem('ohc_yomigana') === 'true';
let isKuroshiroLoading = false;

async function initKuroshiro() {
    if (isKuroshiroReady || isKuroshiroLoading || typeof Kuroshiro === 'undefined') return;
    isKuroshiroLoading = true;
    try {
        const KuroshiroClass = Kuroshiro.default || Kuroshiro;
        kuroshiroInstance = new KuroshiroClass();

        await kuroshiroInstance.init(new KuromojiAnalyzer({
            dicPath: "./node_modules/kuromoji/dict/",
            dictPath: "./node_modules/kuromoji/dict/"
        }));

        isKuroshiroReady = true;
        if (appLanguage === 'ja' && isYomiganaOn) {
            renderPassage();
        }
    } catch (e) {
        console.warn('요미가나 사전 로딩 실패:', e);
    } finally {
        isKuroshiroLoading = false;
    }
}

function updateYomiganaUI() {
  const btn = document.getElementById('yomigana-btn');
  const body = document.getElementById('passage-body');
  if (btn) {
    btn.style.display = appLanguage === 'ja' ? 'inline-block' : 'none';
    btn.innerText = isYomiganaOn ? 'ふりがな ON' : 'ふりがな OFF';
    btn.style.background = isYomiganaOn ? '#dbeafe' : '#ffffff';
    btn.style.borderColor = isYomiganaOn ? '#3b82f6' : '#cbd5e1';
  }
  if (body) {
    body.classList.toggle('yomigana-on', appLanguage === 'ja' && isYomiganaOn);
  }
}

function toggleYomigana() {
  isYomiganaOn = !isYomiganaOn;
  try { localStorage.setItem('ohc_yomigana', String(isYomiganaOn)); } catch (_) {}
  updateYomiganaUI();
  if (isYomiganaOn) renderPassage();
}
// -------------------------------------

async function renderPassage() {
  updateTodayReadingSummary();
  updateYomiganaUI();

  const plan = getPlanForDay(currentDay);
  const dateObj = new Date(READING_YEAR, 0, currentDay);
  const dateStr = (dateObj.getMonth() + 1) + "월 " + dateObj.getDate() + "일";
  document.getElementById('day-indicator').innerText = appLanguage === 'ja' ? currentDay + '日目 (' + (dateObj.getMonth()+1) + '月' + dateObj.getDate() + '日)' : currentDay + '일차 (' + dateStr + ')';

  let title = "";
  let chapters = new Array();
  if (currentPart === 0) { title = plan.otTitle; chapters = plan.otChapters; }
  else if (currentPart === 1) { title = plan.ntTitle; chapters = plan.ntChapters; }
  else if (currentPart === 2) { title = plan.psTitle; chapters = plan.psChapters; }
  else if (currentPart === 3) {
    const entry = typeof DAILY_BIBLE_2027 !== 'undefined' ? DAILY_BIBLE_2027[currentDay] : null;
    title = entry ? (appLanguage === 'ja' ? translatePassageTitle(entry.reference) : entry.reference) : ui('매일성경', '毎日の聖書');
    if (entry) {
      for (let chapter = entry.startChapter; chapter <= entry.endChapter; chapter++) {
        chapters.push({book: entry.book, chapter: chapter,
          fromVerse: chapter === entry.startChapter ? entry.startVerse : 1,
          toVerse: chapter === entry.endChapter ? entry.endVerse : null});
      }
    }
  }
  else if (currentPart === 4) {
    initFullBibleControls();
    const book = document.getElementById('full-bible-book')?.value || '창세기';
    const chapter = parseInt(document.getElementById('full-bible-chapter')?.value || '1', 10);
    const displayBook = (appLanguage === 'ja' && typeof JP_BOOKS !== 'undefined' && JP_BOOKS[book]) ? JP_BOOKS[book] : book;
    title = `${displayBook} ${chapter}${ui('장', '章')}`;
    chapters.push({ book: book, chapter: chapter });
  }

  const fullControls = document.getElementById('full-bible-controls');
  if (fullControls) fullControls.style.display = (currentPart === 4) ? 'flex' : 'none';

  document.getElementById('passage-title').innerText = translatePassageTitle(title);

  let fullText = "";
  if (currentPart === 3 && chapters.length === 0) {
    fullText = ui('해당 날짜의 매일성경 본문이 아직 등록되지 않았습니다.', 'この日の聖書箇所はまだ登録されていません。');
  }
  if (currentPart < 3 && chapters.length === 0) {
    fullText = ui('이 날은 정해진 본문이 없습니다.', 'この日は指定の聖書箇所がありません。');
  }
  chapters.forEach(c => {
    const bookName = appLanguage === 'ja' ? (JP_BOOKS[c.book] || c.book) : c.book;
    fullText += '■ ' + bookName + ' ' + c.chapter + ui('장','章') + '\n\n';
    if (appLanguage === 'ja') {
      if (typeof BIBLE_DATA_JA !== 'undefined' && BIBLE_DATA_JA[c.book] && BIBLE_DATA_JA[c.book][c.chapter - 1]) {
        BIBLE_DATA_JA[c.book][c.chapter - 1].forEach((verse,idx)=>{if (idx+1 < (c.fromVerse || 1) || (c.toVerse && idx+1 > c.toVerse)) return; fullText += (idx+1)+' '+(String(verse).trim() ? verse : '【本文データ欠落：この節は表示できません】')+'\n\n';});
      } else {
        fullText += '日本語の聖書本文は準備中です。利用許諾済みの日本語聖書データが必要です。\n\n';
      }
    } else if (typeof BIBLE_DATA !== 'undefined' && BIBLE_DATA[c.book] && BIBLE_DATA[c.book][c.chapter - 1]) {
      BIBLE_DATA[c.book][c.chapter - 1].forEach((verse,idx)=>{if (idx+1 < (c.fromVerse || 1) || (c.toVerse && idx+1 > c.toVerse)) return; fullText += (idx+1)+' '+verse+'\n\n';});
    } else fullText += '성경 데이터를 불러오는 중입니다...\n\n';
  });

  const bodyEl = document.getElementById('passage-body');

      if (appLanguage === 'ja' && isYomiganaOn) {
        if (!isKuroshiroReady) {
            bodyEl.innerText = '요미가나 사전을 불러오는 중입니다... (최초 1회 약 5~10초 소요)\n\n' + fullText;
            initKuroshiro();
        } else {
            bodyEl.innerText = '요미가나를 변환하는 중입니다...\n\n' + fullText;
            setTimeout(async () => {
                const converted = await kuroshiroInstance.convert(fullText, { mode: "furigana", to: "hiragana" });
                bodyEl.innerHTML = converted.replace(/\n/g, '<br>');
            }, 50);
        }
    } else {
        bodyEl.innerText = fullText;
    }

  const area = document.getElementById('bible-scroll-area');
  const saved = Number(sessionStorage.getItem('ohc_scroll_' + currentDay + '_' + currentPart));
  area.scrollTop = Number.isFinite(saved) && saved >= 0 ? saved : 0;
}


function selectPart(partIdx, btn) {
  saveReadingPosition();
  currentPart = partIdx;
  document.querySelectorAll('.part-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderPassage();
}

function changeDay(delta) {
  saveReadingPosition();
  currentDay = Math.max(1, Math.min(365, currentDay + delta));
  renderPassage();
}

function saveReadingPosition() {
  const area = document.getElementById('bible-scroll-area');
  if (area) try { sessionStorage.setItem('ohc_scroll_' + currentDay + '_' + currentPart, String(area.scrollTop)); } catch (_) {}
}
// 5. 녹음 및 클라우드 업로드
let mediaRecorder, audioChunks = new Array(), isRecording = false, isPaused = false, seconds = 0, timerInterval;

async function requestWakeLock() {
  try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) {}
}

function updateTimerText() {
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  const prefix = isPaused ? ui('⏸ 일시정지','⏸ 一時停止') : ui('🔴 녹음 중','🔴 録音中');
  document.getElementById('timer-display').innerText = prefix + ': ' + mins + ':' + secs;
}

// 녹음은 업로드 전 IndexedDB에 임시 보관합니다. 브라우저 데이터 삭제 시 유실될 수 있습니다.
let pendingRecording = null, uploadBusy = false, reviewUrl = null, recordStartDay = 1, recordStartUser = '';
let recordingStartedAt = 0, pauseStartedAt = 0, pausedMillis = 0;
function openRecordingDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('이 브라우저는 기기 임시 저장을 지원하지 않습니다.'));
    const req = indexedDB.open('ohc_recording_backup', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('recordings');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function savePending() {
  const dbLocal = await openRecordingDB();
  try { await new Promise((resolve,reject) => {
    const tx = dbLocal.transaction('recordings','readwrite');
    tx.objectStore('recordings').put(pendingRecording,'pending');
    tx.oncomplete=resolve; tx.onerror=()=>reject(tx.error);
  }); } finally { dbLocal.close(); }
}
async function clearPending() {
  const dbLocal=await openRecordingDB();
  try { await new Promise((resolve,reject)=>{
    const tx=dbLocal.transaction('recordings','readwrite');
    tx.objectStore('recordings').delete('pending');
    tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);
  }); } finally {dbLocal.close();}
}
async function restorePending() {
  try {
    const dbLocal=await openRecordingDB();
    pendingRecording=await new Promise((resolve,reject)=>{
      const tx=dbLocal.transaction('recordings','readonly');
      const req=tx.objectStore('recordings').get('pending');
      req.onsuccess=()=>resolve(req.result || null);req.onerror=()=>reject(req.error);
    });
    dbLocal.close();
    if (pendingRecording) showReview('이전에 저장한 녹음을 복원했습니다.');
  } catch (err) { console.warn('녹음 복원 실패:',err); }
}
function showRecordingActions(show) { document.getElementById('review-panel').hidden = !show; }
function recordingExtension(type) {
  if ((type||'').includes('mp4')) return 'm4a';
  if ((type||'').includes('ogg')) return 'ogg';
  return 'webm';
}
function showReview(message) {
  showRecordingActions(true);
  if (reviewUrl) URL.revokeObjectURL(reviewUrl);
  reviewUrl=URL.createObjectURL(pendingRecording.blob);
  document.getElementById('review-audio').src=reviewUrl;
  const btn=document.getElementById('record-btn');
  btn.innerText=ui('🎙 새 녹음은 기존 녹음 처리 후 가능','🎙 保存中の録音を先に処理してください'); btn.disabled=true;
  const status=document.getElementById('upload-status');
  status.style.display='block';status.textContent=appLanguage==='ja'?'録音を確認してから録音室に投稿してください。':(message || '들어본 뒤 녹음방에 올려 주세요.');
}
function downloadRecording() {
  if (!pendingRecording) return;
  const url=URL.createObjectURL(pendingRecording.blob);
  const a=document.createElement('a');a.href=url;
  a.download='OHC_'+pendingRecording.day+'일차.'+recordingExtension(pendingRecording.blob.type);
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
async function discardRecording() {
  if (!pendingRecording || uploadBusy) return;
  if (!confirm('기존 녹음을 삭제하고 다시 녹음하시겠습니까? 파일을 저장하지 않았다면 복구할 수 없습니다.')) return;
  try {await clearPending();} catch(err) {alert('임시 저장 삭제 실패: '+err.message);return;}
  pendingRecording=null;
  if (reviewUrl) {URL.revokeObjectURL(reviewUrl);reviewUrl=null;}
  document.getElementById('review-audio').removeAttribute('src');
  showRecordingActions(false);
  const btn=document.getElementById('record-btn');btn.disabled=false;btn.innerText=ui('🎙 녹음 시작','🎙 録音開始');
  document.getElementById('upload-status').style.display='none';
}
function elapsedRecordingSeconds() {
  return Math.max(0,Math.floor((Date.now()-recordingStartedAt-pausedMillis-(isPaused?Date.now()-pauseStartedAt:0))/1000));
}
async function toggleRecord() {
  const btn=document.getElementById('record-btn');
  const pauseBtn=document.getElementById('pause-btn');
  const timerBar=document.getElementById('timer-display');
  const status=document.getElementById('upload-status');
  if (!isRecording) {
    if (pendingRecording || uploadBusy) {alert('먼저 보관 중인 녹음을 확인해 주세요.');return;}
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      alert('마이크 사용은 HTTPS 또는 localhost에서만 가능합니다.');return;
    }
    checkUserName();
    let stream;
    try {
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      mediaRecorder=new MediaRecorder(stream,{audioBitsPerSecond:32000});
      audioChunks=[];recordStartDay=currentDay;recordStartUser=userName;
      // 전화 등으로 마이크가 끊기면: 그때까지의 녹음을 저장하고 자동으로 올립니다.
      let interrupted=false, cutSeconds=0;
      const recorder=mediaRecorder;
      const handleInterrupt=()=>{
        if(!isRecording||interrupted||mediaRecorder!==recorder)return;
        interrupted=true;cutSeconds=elapsedRecordingSeconds();
        if(recorder.state!=='inactive')recorder.stop();
      };
      stream.getAudioTracks().forEach(t=>{t.onmute=handleInterrupt;t.onended=handleInterrupt;});
      mediaRecorder.ondataavailable=e=>{if(e.data?.size)audioChunks.push(e.data);};
      mediaRecorder.onerror=e=>{document.getElementById('recording-notice').textContent='녹음 오류가 발생했습니다. 녹음을 종료하고 저장 상태를 확인해 주세요.';};
      mediaRecorder.onstop=async()=>{
        // 버튼을 누르지 않았는데 끝난 경우도 '중간에 끊김'으로 처리합니다.
        if (isRecording && !interrupted) {interrupted=true;cutSeconds=elapsedRecordingSeconds();}
        if (isRecording) {
          btn.classList.remove('recording');
          seconds=cutSeconds;isRecording=false;clearInterval(timerInterval);
          document.getElementById('pause-btn').style.display='none';
          document.getElementById('timer-display').style.display='none';
          document.getElementById('recording-notice').textContent='녹음이 예상보다 일찍 종료되었습니다. 저장된 부분을 확인해 주세요.';
        }
        stream.getTracks().forEach(t=>t.stop());
        if(wakeLock){try{await wakeLock.release();}catch(_){}wakeLock=null;}
        const blob=new Blob(audioChunks,{type:mediaRecorder.mimeType||audioChunks[0]?.type||'audio/webm'});
        if (!blob.size) {status.textContent='녹음 데이터가 없습니다. 다시 시도해 주세요.';status.style.display='block';btn.disabled=false;btn.innerText=ui('🎙 녹음 시작','🎙 録音開始');return;}
        pendingRecording={blob,day:recordStartDay,user:recordStartUser,duration:seconds,recordedAt:new Date(recordingStartedAt),audioUrl:null,audioPublicId:null,partial:interrupted};
        try {await savePending();showReview('녹음이 기기에 임시 저장되었습니다. 들어본 뒤 올려 주세요.');}
        catch(err){showReview('⚠️ 기기 저장 실패: 반드시 파일 저장 버튼으로 백업하세요. '+err.message);}
        if (interrupted) await retryUploadRecording();
      };
      mediaRecorder.start(10000);
      isRecording=true;isPaused=false;seconds=0;pausedMillis=0;recordingStartedAt=Date.now();
      status.style.display='none';
      timerBar.style.display='block';pauseBtn.style.display='block';pauseBtn.innerText=ui('⏸ 잠깐 쉬기','⏸ 一時停止');
      btn.innerText=ui('⏹ 녹음 마치기','⏹ 録音終了');btn.classList.add('recording');
      document.getElementById('recording-notice').textContent='녹음 중입니다. 통화나 화면 잠금 시 중단될 수 있습니다.';
      timerInterval=setInterval(()=>{seconds=elapsedRecordingSeconds();updateTimerText();},1000);
      await requestWakeLock();
    } catch(err) {if(stream)stream.getTracks().forEach(t=>t.stop());alert('녹음 시작 실패: 마이크 권한과 브라우저 지원을 확인해 주세요.');}
  } else {
    seconds=elapsedRecordingSeconds();clearInterval(timerInterval);
    isRecording=false;pauseBtn.style.display='none';timerBar.style.display='none';
    btn.innerText=ui('⏳ 녹음 저장 중...','⏳ 録音を保存中...');btn.disabled=true;btn.classList.remove('recording');
    document.getElementById('recording-notice').textContent='';
    if(mediaRecorder.state!=='inactive')mediaRecorder.stop();
  }
}
function togglePause() {
  if(!isRecording||!mediaRecorder)return;
  const btn=document.getElementById('pause-btn');
  if(!isPaused){mediaRecorder.pause();isPaused=true;pauseStartedAt=Date.now();btn.innerText=ui('▶ 이어서 녹음','▶ 録音再開');}
  else{pausedMillis+=Date.now()-pauseStartedAt;mediaRecorder.resume();isPaused=false;btn.innerText=ui('⏸ 잠깐 쉬기','⏸ 一時停止');}
  seconds=elapsedRecordingSeconds();updateTimerText();
}
async function retryUploadRecording() {
  if(!pendingRecording||uploadBusy)return;
  uploadBusy=true;
  const uploadBtn=document.getElementById('retry-upload-btn');uploadBtn.disabled=true;
  const status=document.getElementById('upload-status');status.style.display='block';status.textContent='업로드 중입니다. 창을 닫지 마세요.';
  try {
    const item=pendingRecording;
    if(!item.audioUrl){
      const form=new FormData();form.append('file',item.blob,'reading.'+recordingExtension(item.blob.type));form.append('upload_preset',UPLOAD_PRESET);
      const res=await fetch('https://api.cloudinary.com/v1_1/'+CLOUD_NAME+'/video/upload',{method:'POST',body:form});
      if(!res.ok)throw new Error('Cloudinary HTTP '+res.status);
      const data=await res.json();if(!data.secure_url||!data.public_id)throw new Error('파일 정보가 없습니다.');
      item.audioUrl=data.secure_url;item.audioPublicId=data.public_id;
      await savePending();
    }
    // 재시도 때 동일한 Firestore 문서 ID를 사용하여 중복 기록을 줄입니다.
    if(!item.recordId){item.recordId='reading_'+Date.now()+'_'+Math.random().toString(36).slice(2);item.uploadCreatedAt=new Date();await savePending();}
      await db.collection('readings').doc(item.recordId).set({
      userName:item.user,day:item.day,audioUrl:item.audioUrl,audioPublicId:item.audioPublicId,
      deviceId: getMyDeviceId(),
      duration:Math.floor(item.duration/60)+'분 '+item.duration%60+'초',recordedAt:item.recordedAt || item.uploadCreatedAt || new Date(),amenCount:0,
      createdAt:item.uploadCreatedAt || new Date(),
      ...(item.partial ? {partial:true} : {})  // 끊긴 녹음에만 표시
    });

    try {await clearPending();} catch(err){console.warn('임시 녹음 정리 실패:',err);}
    pendingRecording=null;
    if(reviewUrl){URL.revokeObjectURL(reviewUrl);reviewUrl=null;}
    document.getElementById('review-audio').removeAttribute('src');
    showRecordingActions(false);
    const min=Math.floor(item.duration/60), sec=item.duration%60;
    status.textContent=item.partial
      ? ui('📵 녹음이 끊겨 '+min+'분 '+sec+'초까지 올렸습니다. 끊긴 부분부터 다시 녹음해 주세요.','📵 録音が中断されたため、'+min+'分'+sec+'秒まで投稿しました。続きから録音してください。')
      : ui('🎉 녹음방에 등록되었습니다!','🎉 録音室に投稿しました！');
    const btn=document.getElementById('record-btn');btn.disabled=false;btn.innerText=ui('🎙 녹음 시작','🎙 録音開始');
  } catch(err){status.textContent=ui('⚠️ 업로드 실패. 녹음은 기기에 임시 보관 중입니다. 재시도하거나 파일을 저장하세요.','⚠️ アップロードに失敗しました。録音は端末に一時保存されています。再試行またはファイルを保存してください。')+' ('+err.message+')';}
  finally{uploadBusy=false;uploadBtn.disabled=false;}
}
// 끊긴 녹음의 업로드가 실패했으면, 화면에 돌아오거나 인터넷이 연결될 때 다시 시도합니다.
function retryInterruptedUpload() {
  if (!document.hidden && pendingRecording?.partial) retryUploadRecording();
}
document.addEventListener('visibilitychange', retryInterruptedUpload);
window.addEventListener('online', retryInterruptedUpload);
window.addEventListener('beforeunload',event=>{
  if(isRecording||uploadBusy){event.preventDefault();event.returnValue='';}
});
document.addEventListener('visibilitychange',()=>{
  if(isRecording && !document.hidden && mediaRecorder?.state==='inactive'){
    document.getElementById('recording-notice').textContent='녹음이 중단되었습니다. 파일 저장 여부를 확인해 주세요.';
  }
});

// 6. 실시간 나눔방 및 365일 현황판 연동
var latestSnapshot, redrawSharing;  // 언어 전환 때 녹음방을 다시 그리기 위해 보관
db.collection("readings").orderBy("createdAt", "desc").onSnapshot(function drawSharing(snapshot) {
  latestSnapshot = snapshot; redrawSharing = drawSharing;
  const sharingList = document.getElementById("sharing-list");
  sharingList.innerHTML = "";

  const memberMap = {};

  snapshot.forEach(doc => {
    const item = doc.data();
    const docId = doc.id;

    const card = document.createElement("div");
    card.className = "card";

    const top = document.createElement("div");
    top.className = "card-top";

    const info = document.createElement("div");
    const nameEl = document.createElement("div");
    nameEl.className = "card-name";
    nameEl.innerText = item.userName;
    const subEl = document.createElement("div");
    subEl.className = "card-sub";
    const recordedDate = item.recordedAt?.toDate?.() || item.createdAt?.toDate?.();
      const recordedTime = recordedDate instanceof Date && !Number.isNaN(recordedDate.getTime())
        ? recordedDate.toLocaleTimeString(appLanguage === 'ja' ? 'ja-JP' : 'ko-KR', {hour:'numeric',minute:'2-digit'}) : '';
      const timeLabel = item.recordedAt ? ui('녹음 시각', '録音時刻') : ui('등록 시각', '投稿時刻');
      const durationLabel = item.duration ? ui('녹음 길이', '録音時間') + ': ' + item.duration : '';
      subEl.innerText = item.day + (item.partial ? ui('일차 일부 (녹음 중단)', '日目 一部（録音中断）') : ui('일차 전체 완료', '日目 全部完了')) + '\n' +
        [recordedTime ? timeLabel + ': ' + recordedTime : '', durationLabel].filter(Boolean).join(' · ');
      subEl.style.whiteSpace = 'pre-line';
    info.appendChild(nameEl);
    info.appendChild(subEl);

        const btnGroup = document.createElement("div");
    btnGroup.style.cssText = "display: flex; gap: 6px; align-items: center;";

    const amenBtn = document.createElement("button");
    amenBtn.className = "btn-amen";
    amenBtn.innerText = "🙏 " + (item.amenCount || 0);
    amenBtn.onclick = () => {
      db.collection("readings").doc(docId).update({
        amenCount: firebase.firestore.FieldValue.increment(1)
      });
    };
    btnGroup.appendChild(amenBtn);

    if (isAdminMode || (item.deviceId && item.deviceId === getMyDeviceId())) {

      const delBtn = document.createElement("button");
      delBtn.innerText = ui("삭제", "削除");
      delBtn.style.cssText = "background:#fee2e2; color:#dc2626; border:1px solid #fca5a5; border-radius:8px; padding:6px 10px; font-size:14px; font-weight:bold; cursor:pointer;";
      delBtn.onclick = () => deleteRecording(docId);
      btnGroup.appendChild(delBtn);
    }

    top.appendChild(info);
    top.appendChild(btnGroup);
    card.appendChild(top);

    const audio = document.createElement("audio");
    audio.controls = true;
    audio.src = item.audioUrl;
    audio.style.cssText = "width: 100%; height: 42px;";
    card.appendChild(audio);

    sharingList.appendChild(card);

    if (!memberMap[item.userName]) {
      memberMap[item.userName] = new Set();
    }
    if (!item.partial) memberMap[item.userName].add(item.day);  // 끊긴 녹음은 완료로 세지 않음
    // 녹음 길이("3분 20초") 합산
    const t = String(item.duration || '').match(/(\d+)분\s*(\d+)초/);
    if (t) {
      const set = memberMap[item.userName];
      set.totalSec = (set.totalSec || 0) + Number(t[1]) * 60 + Number(t[2]);
      set.recCount = (set.recCount || 0) + 1;
    }
  });

  if (snapshot.empty) {
    sharingList.innerHTML = "<p style='color:#64748b; font-size:18px;'>아직 올라온 녹음이 없습니다. 첫 번째로 말씀을 녹음해 올려보세요!</p>";
  }

  renderChurchSummary(memberMap);
  renderReal365Status(memberMap);
  refreshLocaleLabels();
});

function renderChurchSummary(memberMap) {
  latestMemberMap = memberMap;
  const day = getReadingDayInfo().day;
  const totalTarget = registeredMembers.length > 0 ? registeredMembers.length : dynamicExpectedMembers;
  const targetNames = registeredMembers.length > 0 ? registeredMembers : Object.keys(memberMap);
  const completed = targetNames.filter(name => memberMap[name] && memberMap[name].has(day)).length;
  const remaining = Math.max(0, totalTarget - completed);
  const pct = totalTarget > 0 ? Math.min(100, Math.round((completed / totalTarget) * 100)) : 0;
  document.getElementById('church-total').textContent = totalTarget;
  document.getElementById('church-completed').textContent = completed;
  document.getElementById('church-incomplete').textContent = remaining;
  document.getElementById('church-rate').textContent = pct + '%';
  document.getElementById('church-summary-bar').style.width = pct + '%';
}
  // FCM 수신 기기 준비 단계. 발송 서버/기기 매핑은 아직 연결하지 않았습니다.
  const PUSH_VAPID_PUBLIC_KEY = 'BLrsJ6BT1d9Gq05BJQ3k8C_rZ5EX4a1YyPuIHrEqjs_8RZO4pcKOkZM3w7IY6L86cMhIBa1iCQdJMdB-pBgN-cY';
  // 테스트 전용: FCM 토큰은 이 기기에서만 복사하며 서버에 저장하지 않습니다.
  let localFcmToken = null;
  // Only cache a registration after Firestore has accepted it.
  const PUSH_ENROLLMENT_KEY = 'ohc_push_enrollment_v2';
  function savedPushEnrollment() {
    try { return JSON.parse(localStorage.getItem(PUSH_ENROLLMENT_KEY) || 'null'); }
    catch (_) { return null; }
  }
  function rememberPushEnrollment(token) {
    try { localStorage.setItem(PUSH_ENROLLMENT_KEY, JSON.stringify({token, savedAt:Date.now()})); }
    catch (_) {}
  }
  function showPushEnrolled(status, button) {
    button.style.display = 'none';
    status.textContent = ui('🟢 현재 알림을 받고 계십니다.', '🟢 現在通知を受信する設定です。');
  }

  async function copyTestFcmToken() {
    const status = document.getElementById('token-copy-status');
    const btn = document.getElementById('copy-fcm-token-btn');
    btn.disabled = true;
    try {
      if (Notification.permission !== 'granted') {
        status.textContent = ui('먼저 내 휴대폰 알림 신청을 눌러 권한을 허용해 주세요.', '先に通知を有効にしてください。');
        return;
      }
      if (!('serviceWorker' in navigator) || !firebase.messaging) throw new Error('FCM을 사용할 수 없는 브라우저입니다.');
      const registration = await navigator.serviceWorker.register('./firebase-messaging-sw.js', {scope:'./fcm-push/'});
      const token = localFcmToken || await firebase.messaging().getToken({vapidKey:PUSH_VAPID_PUBLIC_KEY,serviceWorkerRegistration:registration});
      if (!token) throw new Error('FCM 토큰을 발급받지 못했습니다.');
      localFcmToken = token;
      await navigator.clipboard.writeText(token);
      status.textContent = ui('✅ 테스트용 토큰을 복사했습니다. Firebase 콘솔의 테스트 기기 입력란에 붙여 넣으세요. 다른 사람에게 공유하지 마세요.', '✅ テスト用トークンをコピーしました。Firebaseコンソールに貼り付けてください。共有しないでください。');
    } catch(err) {
      status.textContent = ui('토큰 복사 실패: ', 'トークンのコピーに失敗: ') + (err.message || String(err));
    } finally {btn.disabled = false;}
  }
  async function enableReadingNotifications() {
    const status = document.getElementById('push-status');
    const button = document.getElementById('enable-push-btn');
    if (!('serviceWorker' in navigator) || !('Notification' in window) || !('PushManager' in window) || !firebase.messaging) {
      status.textContent = ui('이 기기에서는 웹 푸시 알림을 지원하지 않습니다. iPhone은 홈 화면에 앱을 추가한 뒤 실행해 주세요.', 'この端末ではWebプッシュに対応していません。iPhoneはホーム画面からアプリを開いてください。');
      return;
    }
    checkUserName();
    button.disabled = true;
    status.textContent = ui('알림 권한을 확인하는 중입니다...', '通知の許可を確認中...');
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        status.textContent = ui('알림 권한이 허용되지 않았습니다. 기기 설정에서 허용해 주세요.', '通知が許可されていません。端末の設定を確認してください。');
        return;
      }
      const registration = await navigator.serviceWorker.register('./firebase-messaging-sw.js', {scope:'./fcm-push/'});
      const messaging = firebase.messaging();
      const token = await messaging.getToken({vapidKey:PUSH_VAPID_PUBLIC_KEY,serviceWorkerRegistration:registration});
      if (!token) throw new Error('FCM registration token was not returned');
      localFcmToken = token;

      // Firestore의 fcm_tokens 컬렉션에 성도 이름과 토큰 자동 저장
      await db.collection('fcm_tokens').doc(token).set({
        token: token,
        userName: userName || '익명 성도',
        language: appLanguage || 'ko',
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });

        rememberPushEnrollment(token);
        showPushEnrolled(status, button);
    } catch (err) {
      console.error('FCM setup failed:', err);
      status.textContent = ui('알림 등록 실패: ', '通知登録失敗: ') + (err.message || String(err));
    } finally { button.disabled = false; }
  }

    // Restore a previously confirmed registration without treating a transient
    // network/Firestore read error as an unregistered device.
    let checkingPushEnrollment = false;
    async function refreshPushEnrollmentStatus() {
      if (checkingPushEnrollment) return;
      const status = document.getElementById('push-status');
      const button = document.getElementById('enable-push-btn');
      if (!status || !button) return;
      checkingPushEnrollment = true;
      try {
        if (!('Notification' in window) || !('serviceWorker' in navigator) ||
            !('PushManager' in window) || !firebase.messaging ||
            Notification.permission !== 'granted') {
          button.style.display = '';
          status.textContent = ui('알림을 받으려면 내 휴대폰 알림 신청을 눌러주세요.', '通知を受け取るには通知登録を押してください。');
          return;
        }
        // Do not report successful enrollment from localStorage alone.
        status.textContent = ui('알림 등록 상태를 확인하는 중입니다...', '通知登録状態を確認しています...');
        const cached = savedPushEnrollment();
        const registration = await navigator.serviceWorker.register('./firebase-messaging-sw.js', {scope:'./fcm-push/'});
        const token = await firebase.messaging().getToken({
          vapidKey: PUSH_VAPID_PUBLIC_KEY, serviceWorkerRegistration: registration
        });
        if (!token) throw new Error('FCM 토큰 없음');
        localFcmToken = token;
        const tokenRef = db.collection('fcm_tokens').doc(token);
        const tokenDoc = await tokenRef.get();
        if (tokenDoc.exists) {
          rememberPushEnrollment(token);
          showPushEnrolled(status, button);
          return;
        }
        // Auto-register only devices that previously completed enrollment.
        // A new device must still use the explicit notification signup button.
        if (cached && cached.token) {
          checkUserName();
          await tokenRef.set({
            token: token,
            userName: userName || '익명 성도',
            language: appLanguage || 'ko',
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true });
          rememberPushEnrollment(token);
          showPushEnrolled(status, button);
        } else {
          button.style.display = '';
          status.textContent = ui('알림 신청을 완료해 주세요.', '通知登録を完了してください。');
        }
      } catch (err) {
        console.warn('Push enrollment status check:', err);
        button.style.display = '';
        status.textContent = ui('알림 등록 상태를 확인할 수 없습니다. 알림 신청을 눌러 다시 등록해 주세요.', '通知登録状態を確認できません。再登録してください。');
      } finally { checkingPushEnrollment = false; }
    }
    window.addEventListener('load', () => { refreshPushEnrollmentStatus(); });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refreshPushEnrollmentStatus();
    });
const openMembers = new Set();  // 펼쳐 둔 이름 기억
function renderReal365Status(memberMap) {
  const container = document.getElementById("status-list");
  container.innerHTML = "";
  const names = Object.keys(memberMap);
  if (names.length === 0) {
    container.innerHTML = "<p style='color:#64748b; font-size:18px;'>" + ui('녹음을 완료하면 성도님별 365일 완독 현황이 이곳에 자동으로 표시됩니다.','録音を完了すると、会員別の365日通読状況がここに表示されます。') + "</p>";
    return;
  }
  const info = getReadingDayInfo();
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const timeText = sec => sec >= 3600
    ? Math.floor(sec / 3600) + ui('시간 ','時間') + Math.floor(sec % 3600 / 60) + ui('분','分')
    : Math.floor(sec / 60) + ui('분 ','分') + (sec % 60) + ui('초','秒');

  names.forEach(name => {
    const done = memberMap[name];
    const percent = ((done.size / 365) * 100).toFixed(1);
    const card = el('div', 'member-card');
    const details = el('details');
    details.open = openMembers.has(name);
    details.ontoggle = () => details.open ? openMembers.add(name) : openMembers.delete(name);

    const summary = el('summary');
    summary.append(el('b', '', name), ' · ' + done.size + ui('일 / 365일 (','日 / 365日 (') + percent + '%)');
    const progBg = el('div', 'progress-bg');
    const progFill = el('div', 'progress-fill');
    progFill.style.width = percent + '%';
    progBg.appendChild(progFill);

    const stats = el('div', 'member-stats');
    [[ui('총 녹음 시간','合計録音時間'), done.totalSec ? timeText(done.totalSec) : '-'],
     [ui('평균 녹음 시간','平均録音時間'), done.recCount ? timeText(Math.round(done.totalSec / done.recCount)) : '-']
    ].forEach(([label, value]) => {
      const box = el('div');
      box.append(el('small', '', label), el('strong', '', value));
      stats.appendChild(box);
    });

    const picked = el('p', 'progress-summary', ui('칸을 누르면 날짜가 나와요','マスを押すと日付が出ます'));
    details.append(summary, stats);
    let day = 1;
    for (let month = 0; month < 12; month++) {
      const row = el('div', 'month-row');
      row.appendChild(el('span', '', (month + 1) + ui('월','月')));
      const length = new Date(READING_YEAR, month + 1, 0).getDate();
      for (let date = 1; date <= length; date++, day++) {
        const state = done.has(day) ? 'done' : (!info.outOfYear && day < info.day) ? 'missed' : '';
        const cell = el('i', state);
        const label = (month + 1) + ui('월 ','月') + date + ui('일 · ','日・')
          + (state === 'done' ? ui('완료','完了') : state === 'missed' ? ui('안 함','未完了') : ui('예정','予定'));
        cell.onclick = () => { picked.textContent = label; };
        row.appendChild(cell);
      }
      details.appendChild(row);
    }
    details.append(picked);
    card.append(details, progBg);
    container.appendChild(card);
  });
}
function switchTab(index, el) {
document.querySelectorAll('.tab-content').forEach(t => {
t.classList.remove('active');
if (t.id === 'tab-0') t.style.display = 'none';
});
document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
const target = document.getElementById('tab-' + index);
target.classList.add('active');
if (index === 0) target.style.display = 'flex';
el.classList.add('active');
}
checkUserName();
initBibleFontSize();
initAppLanguage();
restorePending();
syncReadingDay(true);
scheduleReadingDayCheck();
setInterval(saveReadingPosition, 3000);

// ==========================================
// 7. 관리자 모드 및 설정 동기화
// ==========================================
let isAdminMode = sessionStorage.getItem('ohc_admin_mode') === 'true';
let dynamicExpectedMembers = 30;
let registeredMembers = [];
let latestMemberMap = {};

function updateAdminUI() {
  const panel = document.getElementById('admin-panel');
  const btn = document.getElementById('admin-login-btn');
  if (!panel || !btn) return;
  if (isAdminMode) {
    panel.style.display = 'block';
    btn.innerText = '🔓';
    btn.style.background = '#fef3c7';
    btn.style.color = '#b45309';
  } else {
    panel.style.display = 'none';
    btn.innerText = '🔒';
    btn.style.background = 'rgba(255,255,255,0.2)';
    btn.style.color = 'inherit';
  }
}


function toggleAdminMode() {
  if (isAdminMode) {
    isAdminMode = false;
    sessionStorage.removeItem('ohc_admin_mode');
    updateAdminUI();
    location.reload();
    return;
  }
  const pw = prompt('관리자 비밀번호를 입력하세요:');
  if (pw === 'OHC1234') {
    isAdminMode = true;
    sessionStorage.setItem('ohc_admin_mode', 'true');
    updateAdminUI();
    alert('관리자 모드가 활성화되었습니다. 모든 녹음 삭제 및 명단 관리가 가능합니다.');
    location.reload();
  } else if (pw !== null) {
    alert('비밀번호가 일치하지 않습니다.');
  }
}

db.collection('settings').doc('church').onSnapshot(doc => {
  if (doc.exists) {
    const data = doc.data();
    if (data.expectedMembers) dynamicExpectedMembers = Number(data.expectedMembers);
    if (Array.isArray(data.members)) registeredMembers = data.members;
  }
  const expInput = document.getElementById('admin-expected-input');
  const memInput = document.getElementById('admin-members-input');
  if (expInput) expInput.value = dynamicExpectedMembers;
  if (memInput) memInput.value = registeredMembers.join(', ');

  renderChurchSummary(latestMemberMap);
});

async function saveAdminSettings() {
  const expVal = Number(document.getElementById('admin-expected-input').value) || 30;
  const memText = document.getElementById('admin-members-input').value || '';
  const memList = memText.split(',').map(s => s.trim()).filter(Boolean);

  try {
    await db.collection('settings').doc('church').set({
      expectedMembers: expVal,
      members: memList,
      updatedAt: new Date()
    }, { merge: true });
    alert('교회 목표 인원 및 명단 설정이 저장되었습니다.');
  } catch (e) {
    alert('설정 저장 실패: ' + e.message);
  }
}

function downloadReadingsCSV() {
  let csv = '\uFEFF이름,완료일수,달성률(%),완료한일차목록\n';
  const allNames = new Set([...registeredMembers, ...Object.keys(latestMemberMap)]);

  allNames.forEach(name => {
    const days = latestMemberMap[name] ? Array.from(latestMemberMap[name]).sort((a, b) => a - b) : [];
    const count = days.length;
    const pct = Math.round((count / 365) * 1000) / 10;
    csv += `"${name}",${count},${pct}%,"${days.join(', ')}"\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `OHC_성경통독현황_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

document.addEventListener('DOMContentLoaded', updateAdminUI);
function initFullBibleControls() {
  const bookSel = document.getElementById('full-bible-book');
  const chapSel = document.getElementById('full-bible-chapter');
  if (!bookSel || !chapSel || typeof BIBLE_DATA === 'undefined') return;

  const books = Object.keys(BIBLE_DATA);
  const prevBook = bookSel.value || books[0];
  bookSel.innerHTML = books.map(b => {
    const label = (appLanguage === 'ja' && typeof JP_BOOKS !== 'undefined' && JP_BOOKS[b]) ? JP_BOOKS[b] : b;
    return `<option value="${b}">${label}</option>`;
  }).join('');
  bookSel.value = books.includes(prevBook) ? prevBook : books[0];

  const totalChaps = (BIBLE_DATA[bookSel.value] || []).length || 1;
  const prevChap = parseInt(chapSel.value || '1', 10);
  let opts = '';
  for (let i = 1; i <= totalChaps; i++) {
    opts += `<option value="${i}">${i}${ui('장', '章')}</option>`;
  }
  chapSel.innerHTML = opts;
  chapSel.value = (prevChap >= 1 && prevChap <= totalChaps) ? String(prevChap) : '1';
}

function onFullBibleBookChange() {
  const chapSel = document.getElementById('full-bible-chapter');
  if (chapSel) chapSel.value = '1';
  renderPassage();
}

function moveFullBibleChapter(delta) {
  const bookSel = document.getElementById('full-bible-book');
  const chapSel = document.getElementById('full-bible-chapter');
  if (!bookSel || !chapSel || typeof BIBLE_DATA === 'undefined') return;

  const books = Object.keys(BIBLE_DATA);
  let bIdx = books.indexOf(bookSel.value);
  let cNum = parseInt(chapSel.value, 10) + delta;
  const maxChap = (BIBLE_DATA[bookSel.value] || []).length;

  if (cNum < 1 && bIdx > 0) {
    bookSel.value = books[bIdx - 1];
    initFullBibleControls();
    chapSel.value = String(BIBLE_DATA[bookSel.value].length);
  } else if (cNum > maxChap && bIdx < books.length - 1) {
    bookSel.value = books[bIdx + 1];
    initFullBibleControls();
    chapSel.value = '1';
  } else if (cNum >= 1 && cNum <= maxChap) {
    chapSel.value = String(cNum);
  }
  renderPassage();
}

// 앱을 열어둔 상태에서도 알림 표시
try {
  if (firebase.messaging && 'serviceWorker' in navigator && 'Notification' in window) {
    firebase.messaging().onMessage(async (payload) => {
      const { title, body } = payload.notification || {};
      if (!title || Notification.permission !== 'granted') return;
      const registration = await navigator.serviceWorker.getRegistration('./fcm-push/');
      if (registration) registration.showNotification(title, { body });
    });
  }
} catch (error) {
  console.warn('알림 수신 설정 실패:', error);
}
