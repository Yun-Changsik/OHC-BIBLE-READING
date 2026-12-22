const admin = require('firebase-admin');

// GitHub Secrets에 등록할 Firebase 서비스 계정 키 초기화
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();
const messaging = admin.messaging();

// 일본/한국 표준시(JST/KST, UTC+9) 기준 현재 시각 및 2027년 일차 계산
function getJstInfo() {
  const now = new Date();
  const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const hour = jst.getUTCHours();

  // 자정(0시) 실행 시에는 '방금 끝난 전날'의 미완료 여부를 체크해야 함
  const targetDate = new Date(jst);
  if (hour < 6) {
    targetDate.setUTCDate(targetDate.getUTCDate() - 1);
  }

  const yearStart = Date.UTC(2027, 0, 1);
  const currentDayStart = Date.UTC(targetDate.getUTCFullYear(), targetDate.getUTCMonth(), targetDate.getUTCDate());
  const day = Math.max(1, Math.min(365, Math.round((currentDayStart - yearStart) / 86400000) + 1));

  return { hour, day };
}

async function run() {
  const { hour, day } = getJstInfo();
  console.log(`실행 시각(JST): ${hour}시, 대상 일차: ${day}일차`);

  // 발송 시간대 판별 (6시, 20시, 0시)
  let slot = '';
  if (hour >= 5 && hour <= 7) slot = 'MORNING_6';
  else if (hour >= 19 && hour <= 21) slot = 'EVENING_20';
  else if (hour === 23 || hour === 0 || hour === 1) slot = 'MIDNIGHT_0';
  else {
    console.log('지정된 발송 시간대가 아닙니다. (수동 테스트 실행 시 EVENING_20 기준으로 동작)');
    slot = process.env.FORCE_SLOT || 'EVENING_20';
  }

  // 1. 해당 일차(또는 전날) 완독한 성도 명단 조회
  const targetDayToCheck = slot === 'MORNING_6' ? Math.max(1, day - 1) : day;
  const readingsSnap = await db.collection('readings').where('day', '==', targetDayToCheck).get();
  const completedUsers = new Set();
  readingsSnap.forEach(doc => {
    const data = doc.data();
    if (data.userName) completedUsers.add(data.userName.trim());
  });

  // 2. 알림 신청한 모든 교인 토큰 조회
  const tokensSnap = await db.collection('fcm_tokens').get();
  if (tokensSnap.empty) {
    console.log('등록된 알림 기기가 없습니다.');
    return;
  }

  let sentCount = 0;
  const invalidTokens = [];

  for (const doc of tokensSnap.docs) {
    const { token, userName } = doc.data();
    if (!token) continue;

    const isCompleted = userName && completedUsers.has(userName.trim());
    let title = 'OHC 성경통독';
    let body = '';

    if (slot === 'MORNING_6') {
      if (day === 1 || isCompleted) {
        body = '📖 성경 말씀이 업데이트되었습니다. 오늘 하루도 말씀으로 살아갑시다.';
      } else {
        body = '🌱 어제 성경 통독을 하지 않으셨습니다. 괜찮아요. 오늘 다시 시작합시다. 오늘의 말씀도 업데이트되었습니다.';
      }
    } else if (slot === 'EVENING_20') {
      if (isCompleted) continue; // 이미 오늘 읽었으면 밤 알림 생략
      body = '🌙 아직 성경 통독이 완료되지 않았습니다. 아직 늦지 않았어요. 하나님께 한 걸음 다가섭시다.';
    } else if (slot === 'MIDNIGHT_0') {
      if (isCompleted) continue; // 이미 오늘 읽었으면 자정 알림 생략
      body = '🙏 아직 성경 통독이 완료되지 않았습니다. 하나님의 일보다 우선되어야 할 일은 없습니다.';
    }

    try {
      await messaging.send({
        token: token,
        notification: { title, body },
        webpush: {
          fcmOptions: {
            link: 'https://github.io'
          }
        }
      });
      sentCount++;
    } catch (err) {
      console.error(`발송 실패 (${userName}):`, err.code);
      // 만료되거나 삭제된 토큰은 DB에서 자동 정리
      if (err.code === 'messaging/registration-token-not-registered' || err.code === 'messaging/invalid-registration-token') {
        invalidTokens.push(doc.ref.delete());
      }
    }
  }

  await Promise.all(invalidTokens);
  console.log(`총 ${sentCount}건 발송 완료 (만료 토큰 ${invalidTokens.length}건 정리)`);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
