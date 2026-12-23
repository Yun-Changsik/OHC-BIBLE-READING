const admin = require('firebase-admin');
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();
const messaging = admin.messaging();
const APP_URL = 'https://yun-changsik.github.io/OHC-BIBLE-READING/';

function getJstInfo() {
  const now = new Date();
  const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const hour = jst.getUTCHours();
  const targetDate = new Date(jst);
  if (hour < 6) targetDate.setUTCDate(targetDate.getUTCDate() - 1);
  const yearStart = Date.UTC(2027, 0, 1);
  const currentDayStart = Date.UTC(targetDate.getUTCFullYear(), targetDate.getUTCMonth(), targetDate.getUTCDate());
  const day = Math.max(1, Math.min(365, Math.round((currentDayStart - yearStart) / 86400000) + 1));
  return { hour, day };
}

async function run() {
  const { hour, day } = getJstInfo();
  console.log(`실행 시각(JST): ${hour}시, 대상 일차: ${day}일차`);
  let slot = '';
  if (hour >= 5 && hour <= 7) slot = 'MORNING_6';
  else if (hour >= 19 && hour <= 21) slot = 'EVENING_20';
  else if (hour === 23 || hour === 0 || hour === 1) slot = 'MIDNIGHT_0';
  else slot = process.env.FORCE_SLOT || 'EVENING_20';
  const targetDayToCheck = slot === 'MORNING_6' ? Math.max(1, day - 1) : day;
  const readingsSnap = await db.collection('readings').where('day', '==', targetDayToCheck).get();
  const completedUsers = new Set();
  readingsSnap.forEach(doc => {
    const data = doc.data();
    if (data.userName) completedUsers.add(data.userName.trim());
  });
  const tokensSnap = await db.collection('fcm_tokens').get();
  if (tokensSnap.empty) { console.log('등록된 알림 기기가 없습니다.'); return; }
  let sentCount = 0;
  const invalidTokens = [];
  for (const doc of tokensSnap.docs) {
    const { token, userName } = doc.data();
    if (!token) continue;
    const isCompleted = userName && completedUsers.has(userName.trim());
    const title = 'OHC 성경통독';
    let body = '';
    if (slot === 'MORNING_6') {
      body = (day === 1 || isCompleted)
        ? '📖 성경 말씀이 업데이트되었습니다. 오늘 하루도 말씀으로 살아갑시다.'
        : '🌱 어제 성경 통독을 하지 않으셨습니다. 괜찮아요. 오늘 다시 시작합시다. 오늘의 말씀도 업데이트되었습니다.';
    } else if (slot === 'EVENING_20') {
      if (isCompleted) continue;
      body = '🌙 아직 성경 통독이 완료되지 않았습니다. 아직 늦지 않았어요. 하나님께 한 걸음 다가섭시다.';
    } else {
      if (isCompleted) continue;
      body = '🙏 아직 성경 통독이 완료되지 않았습니다. 하나님의 일보다 우선되어야 할 일은 없습니다.';
    }
    try {
      await messaging.send({
        token,
        notification: { title, body },
        webpush: { fcmOptions: { link: APP_URL } }
      });
      sentCount++;
    } catch (err) {
      console.error(`발송 실패 (${userName}):`, err.code);
      if (err.code === 'messaging/registration-token-not-registered' || err.code === 'messaging/invalid-registration-token') {
        invalidTokens.push(doc.ref.delete());
      }
    }
  }
  await Promise.all(invalidTokens);
  console.log(`총 ${sentCount}건 발송 완료 (만료 토큰 ${invalidTokens.length}건 정리)`);
}
run().catch(err => { console.error(err); process.exit(1); });
