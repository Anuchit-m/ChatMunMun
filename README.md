# ChatMunMun

โปรเจคแอปพลิเคชันแชท (ChatMunMun) ที่พัฒนาด้วย React Native และ Expo Framework สำหรับวิชา Cross-Platform Application Development with React Framework ปี 3

## ภาพรวมโปรเจค

โปรเจคนี้เป็นแอปพลิเคชันแชทที่ใช้

- **React Native** - Framework หลักสำหรับพัฒนาแอปพลิเคชันมือถือ
- **Expo** - Platform สำหรับพัฒนาและ deploy แอป React Native
- **Firebase** - Backend-as-a-Service สำหรับ Authentication และ Database
- **Firestore** - NoSQL Database สำหรับเก็บข้อมูลผู้ใช้และข้อความ
- **React Navigation** - สำหรับจัดการ Navigation ระหว่างหน้าจอ
- **AsyncStorage** - สำหรับเก็บข้อมูลในเครื่อง

## ฟีเจอร์หลัก

🔐 **ระบบล็อกอิน/สมัครสมาชิก** - หน้าจอเข้าสู่ระบบและสมัครสมาชิกด้วย Firebase Authentication

💬 **ระบบแชท** - ส่งและรับข้อความแบบ Real-time กับเพื่อน

👥 **ระบบเพื่อน** - ค้นหาเพื่อน ส่งคำขอเป็นเพื่อน และจัดการรายชื่อเพื่อน

📱 **UI/UX ที่สวยงาม** - ใช้ React Native Components และ Custom Styling

🔄 **Real-time Updates** - ข้อมูลอัพเดทแบบ Real-time ด้วย Firestore

📸 **Profile Management** - จัดการโปรไฟล์ผู้ใช้และรูปภาพ

## โครงสร้างโปรเจค

```
ChatMunMun/
├── App.js                    # ไฟล์หลักของแอปพลิเคชัน
├── app.json                  # การตั้งค่า Expo
├── package.json              # Dependencies และ Scripts
├── config/
│   └── firebaseConfig.js     # การตั้งค่า Firebase
├── contexts/
│   └── AuthContext.js        # Context สำหรับจัดการ Authentication
├── screens/
│   ├── WelcomeScreen.js      # หน้าจอต้อนรับ
│   ├── LoginScreen.js        # หน้าจอเข้าสู่ระบบ
│   ├── SignupScreen.js       # หน้าจอสมัครสมาชิก
│   ├── ChatListScreen.js     # หน้าจอรายการแชท
│   ├── ChatScreen.js         # หน้าจอแชท
│   ├── AddFriendScreen.js    # หน้าจอเพิ่มเพื่อน
│   └── ProfileScreen.js      # หน้าจอโปรไฟล์
├── services/
│   ├── chatService.js        # Service สำหรับจัดการแชท
│   ├── defaultChatService.js # Service สำหรับแชทเริ่มต้น
│   └── userService.js        # Service สำหรับจัดการผู้ใช้
└── assets/
    ├── chatmunmun.png        # รูปภาพโลโก้
    └── favicon.png           # รูปภาพไอคอน
```

## การติดตั้งและรันโปรแกรม

### ข้อกำหนดระบบ

- Node.js 16.x หรือสูงกว่า
- npm หรือ yarn
- Expo CLI
- Android Studio (สำหรับ Android) หรือ Xcode (สำหรับ iOS)
- Firebase Account

### วิธีการติดตั้ง

1. **Clone repository นี้**
   ```bash
   git clone https://github.com/yourusername/ChatMunMun.git
   cd ChatMunMun
   ```

2. **ติดตั้ง dependencies**
   ```bash
   npm install
   ```

3. **ตั้งค่า Firebase**
   - สร้างโปรเจคใหม่ใน [Firebase Console](https://console.firebase.google.com/)
   - เปิดใช้งาน Authentication และ Firestore Database
   - คัดลอก Firebase config ไปใส่ใน `config/firebaseConfig.js`

4. **รันโปรเจค**
   ```bash
   # รันบน Expo Go
   npm start
   
   # รันบน Android
   npm run android
   
   # รันบน iOS
   npm run ios
   
   # รันบน Web
   npm run web
   ```

## วิธีการใช้งาน

### 1. เริ่มต้นใช้งาน
- เปิดแอปและสมัครสมาชิกใหม่หรือเข้าสู่ระบบ
- กรอกข้อมูลอีเมล รหัสผ่าน และชื่อผู้ใช้

### 2. จัดการเพื่อน
- ไปที่หน้าจอ "Add Friends"
- ค้นหาเพื่อนด้วยชื่อผู้ใช้
- ส่งคำขอเป็นเพื่อนหรือตอบรับคำขอที่ได้รับ

### 3. แชทกับเพื่อน
- ไปที่หน้าจอ "Chats"
- เลือกเพื่อนที่ต้องการแชท
- ส่งข้อความและรับข้อความแบบ Real-time

### 4. จัดการโปรไฟล์
- ไปที่หน้าจอ "Profile"
- แก้ไขข้อมูลส่วนตัวและรูปโปรไฟล์

## Dependencies หลัก

```json
{
  "expo": "^54.0.7",
  "react": "19.1.0",
  "react-native": "0.81.4",
  "firebase": "^12.1.0",
  "@react-navigation/native": "^7.1.17",
  "@react-navigation/stack": "^7.4.7",
  "@react-native-async-storage/async-storage": "2.2.0",
  "expo-image-picker": "~17.0.8"
}
```

## ฟีเจอร์ที่พัฒนาแล้ว

### ✅ Authentication
- ระบบสมัครสมาชิก
- ระบบเข้าสู่ระบบ
- ระบบออกจากระบบ
- จัดการ Session

### ✅ Chat System
- ส่งข้อความแบบ Real-time
- รับข้อความแบบ Real-time
- แสดงประวัติการแชท
- UI แชทที่สวยงาม

### ✅ Friend Management
- ค้นหาเพื่อนด้วยชื่อผู้ใช้
- ส่งคำขอเป็นเพื่อน
- ตอบรับ/ปฏิเสธคำขอเป็นเพื่อน
- จัดการรายชื่อเพื่อน

### ✅ User Interface
- หน้าจอต้อนรับ
- หน้าจอเข้าสู่ระบบ/สมัครสมาชิก
- หน้าจอรายการแชท
- หน้าจอแชท
- หน้าจอเพิ่มเพื่อน
- หน้าจอโปรไฟล์

## การพัฒนา

โปรเจคนี้พัฒนาขึ้นในปีการศึกษา 2568 สำหรับวิชา **Cross-Platform Application Development with React Framework** ปี 3 โดยใช้ความรู้พื้นฐานในการเขียนโปรแกรม JavaScript และการพัฒนา Mobile Application ด้วย React Native และ Expo Framework

### เทคโนโลยีที่ใช้
- **Frontend**: React Native, Expo
- **Backend**: Firebase (Authentication, Firestore)
- **State Management**: React Context API
- **Navigation**: React Navigation
- **Styling**: React Native StyleSheet

## หมายเหตุ

- โปรเจคนี้เป็นโปรเจคการศึกษา ไม่ได้ออกแบบสำหรับการใช้งานจริงในองค์กร
- ข้อมูลที่บันทึกจะถูกเก็บใน Firebase Firestore database
- ระบบล็อกอินใช้ Firebase Authentication
- รองรับการอัพโหลดรูปภาพโปรไฟล์
- ใช้ Expo สำหรับการพัฒนาและ deploy

## ผู้พัฒนา

**นาย.อนุชิต มูลทองคำ**  
ปีการศึกษา: 2568  
มหาวิทยาลัยเทคโนโลยีมหานคร  
วิชา: Cross-Platform Application Development with React Framework

## License

MIT License - ดูรายละเอียดในไฟล์ [LICENSE](LICENSE)

---

*โปรเจคนี้สร้างขึ้นเพื่อการศึกษาและเรียนรู้การพัฒนาแอปพลิเคชันมือถือด้วย React Native*