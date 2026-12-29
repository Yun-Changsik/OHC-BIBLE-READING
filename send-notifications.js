const admin = require('firebase-admin');
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();
const messaging = admin.messaging();
const APP_URL = 'https://yun-changsik.github.io/OHC-BIBLE-READING/';

// 외부(cron-job.org)의 slot 이름 또는 기존 예약값으로 알림 종류를 결정
const SLOTS = {
  MORNING_6:  { slot: 'MORNING_6',  utcHour: 21 }, // 오전 6시
  EVENING_17: { slot: 'EVENING_17', utcHour: 8 },  // 오후 5시
  NIGHT_21:   { slot: 'NIGHT_21',   utcHour: 12 }, // 오후 9시
  // 기존 GitHub 예약 (전환이 끝날 때까지 유지)
  '0 21 * * *': { slot: 'MORNING_6',  utcHour: 21 },
  '0 11 * * *': { slot: 'EVENING_17', utcHour: 11 },
  '0 15 * * *': { slot: 'NIGHT_21',   utcHour: 15 },
};

const TEXT = {
  ko: {
    title: 'OHC 성경통독',
    updated: '📖 성경 말씀이 업데이트되었습니다. 오늘 하루도 말씀으로 살아갑시다.',
    missed: '🌱 어제 성경 통독을 하지 않으셨습니다. 괜찮아요. 오늘 다시 시작합시다. 오늘의 말씀도 업데이트되었습니다.',
    EVENING_17: '🌙 아직 성경 통독이 완료되지 않았습니다. 아직 늦지 않았어요. 하나님께 한 걸음 다가섭시다.',
    NIGHT_21: '🙏 아직 성경 통독이 완료되지 않았습니다. 하나님의 일보다 우선되어야 할 일은 없습니다.',
  },
  ja: {
    title: 'OHC 聖書通読',
    updated: '📖 今日のみことばが更新されました。今日もみことばと共に歩みましょう。',
    missed: '🌱 昨日は通読ができませんでしたね。大丈夫です。今日また始めましょう。今日のみことばも更新されました。',
    EVENING_17: '🌙 今日の通読がまだ終わっていません。まだ間に合います。神様に一歩近づきましょう。',
    NIGHT_21: '🙏 通読がまだ終わっていません。神様のことより優先すべきことはありません。',
  },
};

// 예약됐던 시각을 기준으로 통독 일차 계산 (오전 6시에 새 일차 시작)
function getDay(utcHour) {
  const now = new Date();
  const scheduled = new Date(now);
  scheduled.setUTCHours(utcHour, 0, 0, 0);
  if (scheduled > now) scheduled.setUTCDate(scheduled.getUTCDate() - 1);
  // JST(+9시간)에서 6시간을 빼면 +3시간
  const readingDate = new Date(scheduled.getTime() + 3 * 60 * 60 * 1000);
  const day = Math.floor((readingDate.getTime() - Date.UTC(2027, 0, 1)) / 86400000) + 1;
  return Math.max(1, Math.min(365, day));
}

async function run() {
  const tokensSnap = await db.collection('fcm_tokens').get();
  const schedule = SLOTS[process.env.SCHEDULE];
  if (!schedule) {
    console.log(`예약 정보 없음: 등록 기기 ${tokensSnap.size}대. 발송하지 않았습니다.`);
    return;
  }

  const { slot, utcHour } = schedule;
  const day = getDay(utcHour);
  const targetDayToCheck = slot === 'MORNING_6' ? Math.max(1, day - 1) : day;
  console.log(`알림 종류: ${slot}, 대상 일차: ${day}일차`);

  const readingsSnap = await db.collection('readings').where('day', '==', targetDayToCheck).get();
  const completedUsers = new Set();
  readingsSnap.forEach(doc => {
    const { userName, partial } = doc.data();
    if (userName && !partial) completedUsers.add(userName.trim());
  });

  let sentCount = 0;
  let failCount = 0;
  let removedCount = 0;

  for (const doc of tokensSnap.docs) {
    const { token, userName, language } = doc.data();
    if (!token) continue;
    const isCompleted = Boolean(userName) && completedUsers.has(userName.trim());
    const text = TEXT[language === 'ja' ? 'ja' : 'ko'];

    let body;
    if (slot === 'MORNING_6') {
      body = (day === 1 || isCompleted) ? text.updated : text.missed;
    } else {
      if (isCompleted) continue;
      body = text[slot];
    }

    try {
      await messaging.send({
        token,
        notification: { title: text.title, body },
        webpush: { fcmOptions: { link: APP_URL } },
      });
      sentCount++;
    } catch (err) {
      failCount++;
      console.error('발송 실패:', err.code);
      if (err.code === 'messaging/registration-token-not-registered' ||
          err.code === 'messaging/invalid-registration-token') {
        await doc.ref.delete();
        removedCount++;
      }
    }
  }

  console.log(`성공 ${sentCount}건, 실패 ${failCount}건, 만료 토큰 ${removedCount}건 정리`);
}

run().catch(err => { console.error(err); process.exit(1); });
