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
    const input = prompt("성함과 직분을 입력해 주세요. (예: 김철수 장로)");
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
  const input = prompt("변경할 성함과 직분을 입력해 주세요:", userName);
  if (input && input.trim()) {
    userName = input.trim();
    localStorage.setItem("ohc_user_name", userName);
    document.getElementById("user-name-btn").innerText = "👤 " + userName;
  }
}

// 4. 성경 본문 및 365일 계획표 표시
let currentDay = 1;
let currentPart = 0;
let wakeLock = null;

function renderPassage() {
  const plan = getPlanForDay(currentDay);
  const dateObj = new Date(2027, 0, currentDay);
  const dateStr = (dateObj.getMonth() + 1) + "월 " + dateObj.getDate() + "일";
  document.getElementById('day-indicator').innerText = currentDay + "일차 (" + dateStr + ")";

  let title = "";
  let chapters = new Array();
  if (currentPart === 0) { title = plan.otTitle; chapters = plan.otChapters; }
  else if (currentPart === 1) { title = plan.ntTitle; chapters = plan.ntChapters; }
  else { title = plan.psTitle; chapters = plan.psChapters; }

  document.getElementById('passage-title').innerText = title;

  let fullText = "";
  chapters.forEach(c => {
    fullText += "■ " + c.book + " " + c.chapter + "장\n\n";
    if (typeof BIBLE_DATA !== 'undefined' && BIBLE_DATA[c.book]) {
      const verses = BIBLE_DATA[c.book][c.chapter - 1];
      verses.forEach((vText, vIdx) => {
        fullText += (vIdx + 1) + " " + vText + "\n\n";
      });
    } else {
      fullText += "성경 데이터를 불러오는 중입니다...\n\n";
    }
  });

  document.getElementById('passage-body').innerText = fullText;
  document.getElementById('bible-scroll-area').scrollTop = 0;
}

function selectPart(partIdx, btn) {
  currentPart = partIdx;
  document.querySelectorAll('.part-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderPassage();
}

function changeDay(delta) {
  currentDay = Math.max(1, Math.min(365, currentDay + delta));
  renderPassage();
}

// 5. 녹음 및 클라우드 자동 업로드
let mediaRecorder, audioChunks = new Array(), isRecording = false, isPaused = false, seconds = 0, timerInterval;

async function requestWakeLock() {
  try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) {}
}

function updateTimerText() {
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  const prefix = isPaused ? '⏸ 일시정지' : '🔴 녹음 중';
  document.getElementById('timer-display').innerText = prefix + ': ' + mins + ':' + secs + ' (구약·신약·시편 전체)';
}

async function toggleRecord() {
  const btn = document.getElementById('record-btn');
  const pauseBtn = document.getElementById('pause-btn');
  const timerBar = document.getElementById('timer-display');
  const statusDiv = document.getElementById('upload-status');

  if (!isRecording) {
    checkUserName();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
      audioChunks = new Array();
      mediaRecorder.ondataavailable = e => audioChunks.push(e.data);
      mediaRecorder.onstop = async () => {
        if (wakeLock) wakeLock.release();
        const recordedDuration = seconds;
        const blob = new Blob(audioChunks, { type: 'audio/mp4' });
        await uploadRecording(blob, recordedDuration);
      };

      mediaRecorder.start();
      await requestWakeLock();
      isRecording = true;
      isPaused = false;
      seconds = 0;
      statusDiv.style.display = 'none';
      timerBar.style.display = 'block';
      pauseBtn.style.display = 'block';
      btn.innerText = '⏹ 녹음 끝내고 올리기';
      btn.classList.add('recording');
      timerInterval = setInterval(() => { if (!isPaused) { seconds++; updateTimerText(); } }, 1000);
    } catch (err) {
      alert('마이크 권한을 허용해 주세요.');
    }
  } else {
    mediaRecorder.stop();
    clearInterval(timerInterval);
    isRecording = false;
    pauseBtn.style.display = 'none';
    timerBar.style.display = 'none';
    btn.innerText = '⏳ 나눔방에 올리는 중...';
    btn.disabled = true;
    btn.classList.remove('recording');
  }
}

function togglePause() {
  const pauseBtn = document.getElementById('pause-btn');
  if (!isPaused) {
    mediaRecorder.pause();
    isPaused = true;
    pauseBtn.innerText = '▶ 이어서 녹음';
  } else {
    mediaRecorder.resume();
    isPaused = false;
    pauseBtn.innerText = '⏸ 잠깐 멈춤';
  }
  updateTimerText();
}

// Cloudinary 음성 업로드 + Firestore 기록 저장
async function uploadRecording(blob, durationSec) {
  const btn = document.getElementById('record-btn');
  const statusDiv = document.getElementById('upload-status');

  try {
    const formData = new FormData();
    formData.append("file", blob, "reading.mp4");
    formData.append("upload_preset", UPLOAD_PRESET);

    const apiBase = ["https://api", "cloudinary", "com/v1_1/"].join(".");
    const uploadUrl = apiBase + CLOUD_NAME + "/video/upload";
    const res = await fetch(uploadUrl, { method: "POST", body: formData });
    const data = await res.json();

    if (!data.secure_url) throw new Error("업로드 실패");

    const mins = Math.floor(durationSec / 60);
    const secs = durationSec % 60;
    const durationText = mins + "분 " + secs + "초";

    await db.collection("readings").add({
      userName: userName,
      day: currentDay,
      audioUrl: data.secure_url,
      duration: durationText,
      amenCount: 0,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    statusDiv.innerText = "🎉 " + userName + "님 " + currentDay + "일차 완독이 나눔방과 365일 현황판에 등록되었습니다!";
    statusDiv.style.display = "block";
    btn.innerText = "🎙 추가로 다시 녹음하기";
    btn.disabled = false;
  } catch (err) {
    alert("업로드 중 오류가 발생했습니다: " + err.message);
    btn.innerText = "🎙 3파트 전체 녹음 시작";
    btn.disabled = false;
  }
}

// 6. 실시간 나눔방 및 365일 현황판 연동
db.collection("readings").orderBy("createdAt", "desc").onSnapshot(snapshot => {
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
    subEl.innerText = item.day + "일차 전체 완료 (" + (item.duration || "") + ")";
    info.appendChild(nameEl);
    info.appendChild(subEl);

    const amenBtn = document.createElement("button");
    amenBtn.className = "btn-amen";
    amenBtn.innerText = "🙏 " + (item.amenCount || 0);
    amenBtn.onclick = () => {
      db.collection("readings").doc(docId).update({
        amenCount: firebase.firestore.FieldValue.increment(1)
      });
    };

    top.appendChild(info);
    top.appendChild(amenBtn);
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
    memberMap[item.userName].add(item.day);
  });

  if (snapshot.empty) {
    sharingList.innerHTML = "<p style='color:#64748b; font-size:18px;'>아직 올라온 녹음이 없습니다. 첫 번째로 말씀을 녹음해 올려보세요!</p>";
  }

  renderReal365Status(memberMap);
});

function renderReal365Status(memberMap) {
  const container = document.getElementById("status-list");
  container.innerHTML = "";

  const names = Object.keys(memberMap);
  if (names.length === 0) {
    container.innerHTML = "<p style='color:#64748b; font-size:18px;'>녹음을 완료하면 성도님별 365일 완독 현황이 이곳에 자동으로 표시됩니다.</p>";
    return;
  }

  names.forEach(name => {
    const doneSet = memberMap[name];
    const doneCount = doneSet.size;
    const maxDay = Math.max(...Array.from(doneSet));
    let isPerfect = true;
    for (let d = 1; d <= maxDay; d++) {
      if (!doneSet.has(d)) { isPerfect = false; break; }
    }

    const percent = ((doneCount / 365) * 100).toFixed(1);

    const card = document.createElement("div");
    card.className = "member-card";

    const header = document.createElement("div");
    header.className = "member-header";

    const left = document.createElement("div");
    const nameSpan = document.createElement("span");
    nameSpan.style.cssText = "font-size: 20px; font-weight: bold;";
    nameSpan.innerText = name;
    left.appendChild(nameSpan);

    if (isPerfect) {
      const badge = document.createElement("span");
      badge.className = "badge-perfect";
      badge.innerText = "👑 개근 중";
      left.appendChild(badge);
    }

    const right = document.createElement("div");
    right.style.cssText = "font-size: 16px; font-weight: bold; color: #16a34a;";
right.innerText = doneCount + "일 / 365일 (" + percent + "%)";
header.appendChild(left);
header.appendChild(right);
card.appendChild(header);
const progBg = document.createElement("div");
progBg.className = "progress-bg";
const progFill = document.createElement("div");
progFill.className = "progress-fill";
progFill.style.width = percent + "%";
progBg.appendChild(progFill);
card.appendChild(progBg);
const grid = document.createElement("div");
grid.className = "grid-365";
for (let d = 1; d <= 365; d++) {
const cell = document.createElement("div");
cell.className = "day-cell";
cell.title = d + "일차";
if (doneSet.has(d)) {
cell.classList.add("done");
} else if (d < maxDay) {
cell.classList.add("missed");
}
grid.appendChild(cell);
}
card.appendChild(grid);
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
renderPassage();