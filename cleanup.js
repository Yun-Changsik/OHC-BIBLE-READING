const admin = require("firebase-admin");
const cloudinary = require("cloudinary").v2;

// 1. Firebase 관리자 초기화
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});
const db = admin.firestore();

// 2. Cloudinary 관리자 초기화
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function cleanupOldAudios() {
  // 현재 시간으로부터 정확히 7일 전 기준 계산
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  console.log("삭제 기준 시각 (7일 전):", sevenDaysAgo.toISOString());

  // 7일이 지났고 아직 오디오가 남아있는 기록 조회
  const snapshot = await db
    .collection("readings")
    .where("createdAt", "<=", sevenDaysAgo)
    .get();

  let deletedCount = 0;

  for (const doc of snapshot.docs) {
    const data = doc.data();

    // 이미 삭제된 기록은 건너뜀
    if (!data.audioPublicId || !data.audioUrl) continue;

    try {
      // Cloudinary에서 실제 음성 파일 삭제 (오디오는 video 타입으로 저장됨)
      const result = await cloudinary.uploader.destroy(data.audioPublicId, {
        resource_type: "video",
      });
      console.log(`Cloudinary 삭제 [${doc.id}]:`, result);

      // Firebase 기록(출석/개근/진도)은 유지하고 오디오 주소만 비움
      await doc.ref.update({
        audioUrl: "",
        audioPublicId: "",
        audioExpired: true,
      });

      deletedCount++;
    } catch (err) {
      console.error(`삭제 실패 [${doc.id}]:`, err);
    }
  }

  console.log(`총 ${deletedCount}개의 오래된 음성 파일 정리 완료!`);
}

cleanupOldAudios();
