// scripts/setAdmin.mjs  管理者を決める（Firebase の手順書 9.）
// 使い方（Git Bash）：GOOGLE_APPLICATION_CREDENTIALS=~/Downloads/鍵のファイル.json node scripts/setAdmin.mjs メールアドレス
// 鍵のファイルは使い終わったらすぐに消す（パソコンからも Google Cloud からも）。このフォルダには置かない
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const email = process.argv[2];
if (!email) {
  console.error('メールアドレスを書いてください：node scripts/setAdmin.mjs kanri@example.com');
  process.exit(1);
}
initializeApp();
const user = await getAuth().getUserByEmail(email);
await getAuth().setCustomUserClaims(user.uid, { ...(user.customClaims ?? {}), admin: true });
console.log('管理者にしました', user.uid);
