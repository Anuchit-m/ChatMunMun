# การตั้งค่าโปรเจค ChatMunMun

## ขั้นตอนการตั้งค่า

### 1. Clone โปรเจค
```bash
git clone https://github.com/yourusername/ChatMunMun.git
cd ChatMunMun
```

### 2. ติดตั้ง Dependencies
```bash
npm install
```

### 3. ตั้งค่า Firebase

#### 3.1 สร้างโปรเจค Firebase
1. ไปที่ [Firebase Console](https://console.firebase.google.com/)
2. คลิก "Create a project"
3. ตั้งชื่อโปรเจค (เช่น "chatmunmun")
4. เลือก region (แนะนำ asia-southeast1)
5. เปิดใช้งาน Google Analytics (ไม่บังคับ)

#### 3.2 เปิดใช้งาน Authentication
1. ไปที่ "Authentication" ในเมนูซ้าย
2. คลิก "Get started"
3. ไปที่แท็บ "Sign-in method"
4. เปิดใช้งาน "Email/Password"

#### 3.3 เปิดใช้งาน Firestore Database
1. ไปที่ "Firestore Database" ในเมนูซ้าย
2. คลิก "Create database"
3. เลือก "Start in test mode" (สำหรับการพัฒนา)
4. เลือก region (แนะนำ asia-southeast1)

#### 3.4 ตั้งค่า Firebase Config
1. ไปที่ "Project settings" (ไอคอนเฟือง)
2. เลื่อนลงไปที่ "Your apps"
3. คลิก "Web app" (ไอคอน </>)
4. ตั้งชื่อแอป (เช่น "ChatMunMun")
5. คัดลอก Firebase config

#### 3.5 แก้ไขไฟล์ Config
1. คัดลอกไฟล์ `config/firebaseConfig.example.js` เป็น `config/firebaseConfig.js`
2. เปิดไฟล์ `config/firebaseConfig.js`
3. แทนที่ข้อมูลใน `firebaseConfig` ด้วยข้อมูลจาก Firebase Console

```javascript
const firebaseConfig = {
  apiKey: "your-api-key-here",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.firebasestorage.app",
  messagingSenderId: "your-messaging-sender-id",
  appId: "your-app-id",
  measurementId: "your-measurement-id"
};
```

### 4. รันโปรเจค

#### 4.1 รันบน Expo Go
```bash
npm start
```
- เปิดแอป Expo Go บนมือถือ
- สแกน QR Code ที่แสดงใน terminal

#### 4.2 รันบน Android
```bash
npm run android
```
- ต้องมี Android Studio ติดตั้งไว้
- เปิด Android Emulator หรือเชื่อมต่อมือถือ Android

#### 4.3 รันบน iOS
```bash
npm run ios
```
- ต้องมี Xcode ติดตั้งไว้ (macOS เท่านั้น)
- เปิด iOS Simulator

#### 4.4 รันบน Web
```bash
npm run web
```
- เปิดเบราว์เซอร์ที่ http://localhost:19006

## การใช้งาน

1. เปิดแอปและสมัครสมาชิกใหม่
2. เข้าสู่ระบบด้วยบัญชีที่สร้าง
3. ไปที่ "Add Friends" เพื่อค้นหาเพื่อน
4. ส่งคำขอเป็นเพื่อน
5. เริ่มแชทกับเพื่อน

## หมายเหตุ

- ไฟล์ `config/firebaseConfig.js` จะไม่ถูกอัพโหลดขึ้น GitHub เพื่อความปลอดภัย
- ใช้ไฟล์ `config/firebaseConfig.example.js` เป็นตัวอย่างการตั้งค่า
- ข้อมูลจะถูกเก็บใน Firebase Firestore Database
