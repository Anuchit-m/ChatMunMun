# ChatMunMun

โปรเจคแอปพลิเคชันแชท (ChatMunMun) ที่พัฒนาด้วย React Native และ Expo Framework สำหรับวิชา Cross-Platform Application Development with React Framework ปี 3

![ChatMunMun Screenshot](./Screenshot_1781496552.png)

---

## 🚀 What's New — Renovation & New Features

### 🏗️ Renovated: Project Architecture Restructure

โปรเจคถูก refactor ใหม่จาก flat structure ไปเป็น `src/` architecture เพื่อให้ scalable มากขึ้น:

**ก่อนหน้า (Old Structure)**
```
ChatMunMun/
├── screens/
├── contexts/
├── services/
└── assets/
```

**ใหม่ (New Structure)**
```
ChatMunMun/
├── src/
│   ├── screens/
│   ├── components/
│   ├── services/
│   ├── contexts/
│   ├── hooks/
│   ├── utils/
│   └── constants/
└── assets/
```

---

### ✨ New Features

#### 📹 Video Call Feature (WebRTC)
- เพิ่มระบบ **Video Call** แบบ Real-time ด้วย WebRTC (`react-native-webrtc`)
- รองรับ **Peer-to-Peer** connection ผ่าน TURN/STUN servers (Metered)
- หน้าจอ `CallScreen.js` ใหม่ทั้งหมด — รองรับโทรออก / รับสาย / วางสาย
- มีปุ่ม **Mute** ไมค์ และ **Toggle Camera** ได้
- รองรับ Permission Request สำหรับกล้องและไมค์บน Android
- กดปุ่ม 📹 ที่ header ของ ChatScreen เพื่อโทรหาเพื่อนได้เลย

#### 🎨 Design System — Theme Constants
- ไฟล์ใหม่ `src/constants/theme.js` รวบรวม Design Token ทั้งหมด:
  - `Colors` — ระบบสี Primary / Neutral / Semantic ที่สอดคล้องกันทั้งแอป
  - `Typography` — ขนาด font มาตรฐาน xs → xxl
  - `Radius` — ขนาด border radius มาตรฐาน
  - `Spacing` — ระยะห่างมาตรฐาน xs → xxl
- ทุก Screen และ Component ใช้ theme นี้แทนการ hardcode สี/ขนาด

#### 🧩 Shared Components
โฟลเดอร์ `src/components/` ใหม่ทั้งหมด:

| Component | คำอธิบาย |
|-----------|----------|
| `Avatar.js` | แสดงรูปโปรไฟล์พร้อม fallback เป็นตัวอักษรย่อ |
| `Button.js` | ปุ่มมาตรฐาน รองรับ loading state |
| `Input.js` | Text input มาตรฐาน |
| `LoadingSpinner.js` | Loading indicator |
| `MessageTick.js` | แสดงสถานะข้อความ ✓ (sent) / ✓✓ (delivered/read) |
| `SkeletonLoader.js` | Skeleton loading animation สำหรับรายการแชท |

#### 🪝 Custom React Hooks
โฟลเดอร์ `src/hooks/` ใหม่ทั้งหมด:

| Hook | คำอธิบาย |
|------|----------|
| `useFriends.js` | จัดการ state รายชื่อเพื่อน |
| `useMessages.js` | จัดการ state ข้อความใน Chat |
| `useUserChats.js` | จัดการ state รายการ Chat ทั้งหมด |

#### 🟢 Presence System (Online Status)
- `src/services/presenceService.js` ใหม่ทั้งหมด
- ระบบ **Online/Offline Status** แบบ Real-time
- แสดง **"typing..."** เมื่อเพื่อนกำลังพิมพ์ข้อความ
- แสดง **"last seen X ago"** เมื่อเพื่อนออฟไลน์
- ตรวจจับการพิมพ์อัตโนมัติด้วย debounce (1.5 วินาที)

#### 👫 Enhanced Friend System
- `src/services/friendService.js` ใหม่ — จัดการเพื่อนแบบครบวงจร:
  - ส่ง / ยกเลิก / ตอบรับ / ปฏิเสธ คำขอเป็นเพื่อน
  - ฟัง Real-time รายชื่อเพื่อน
  - ลบเพื่อนออกจากรายการ
- ลบเพื่อนพร้อมลบ Chat ได้พร้อมกัน (Delete Chat + Remove Friend)

#### 💬 Message Tick Status
- ข้อความที่ส่งแสดงสถานะ ✓ sent → ✓✓ delivered → ✓✓ read (สีฟ้า)
- ใช้ Component `MessageTick.js` ที่ใช้ซ้ำได้

#### 🦴 Skeleton Loading
- แทน spinner แบบเดิม ด้วย Skeleton animation บน ChatList
- UX ดูเป็น professional มากขึ้น

#### 🗑️ Edit Mode — Delete Chat
- กดปุ่ม `···` ที่ header ของ ChatList เพื่อเข้า Edit Mode
- ลบแชทและลบเพื่อนออกได้พร้อมกัน

---

## ภาพรวมโปรเจค

โปรเจคนี้เป็นแอปพลิเคชันแชทที่ใช้

- **React Native** - Framework หลักสำหรับพัฒนาแอปพลิเคชันมือถือ
- **Expo** - Platform สำหรับพัฒนาและ deploy แอป React Native
- **Firebase** - Backend-as-a-Service สำหรับ Authentication และ Database
- **Firestore** - NoSQL Database สำหรับเก็บข้อมูลผู้ใช้และข้อความ
- **React Navigation** - สำหรับจัดการ Navigation ระหว่างหน้าจอ
- **AsyncStorage** - สำหรับเก็บข้อมูลในเครื่อง
- **WebRTC** - สำหรับ Video Call แบบ Peer-to-Peer (**ใหม่**)

---

## ฟีเจอร์หลัก

🔐 **ระบบล็อกอิน/สมัครสมาชิก** - หน้าจอเข้าสู่ระบบและสมัครสมาชิกด้วย Firebase Authentication

💬 **ระบบแชท** - ส่งและรับข้อความแบบ Real-time กับเพื่อน

📹 **Video Call** - โทรวิดีโอ Real-time ด้วย WebRTC (**ใหม่**)

🟢 **Online / Typing Status** - เห็นสถานะเพื่อนแบบ Real-time (**ใหม่**)

✅ **Message Tick** - สถานะข้อความ sent/delivered/read (**ใหม่**)

👥 **ระบบเพื่อน** - ค้นหาเพื่อน ส่งคำขอ จัดการรายชื่อเพื่อน ลบเพื่อนได้

📱 **UI/UX ที่สวยงาม** - Design System ที่สอดคล้องกันทั้งแอป (**ปรับปรุงใหม่**)

🦴 **Skeleton Loading** - Loading animation สวยงาม (**ใหม่**)

🔄 **Real-time Updates** - ข้อมูลอัพเดทแบบ Real-time ด้วย Firestore

📸 **Profile Management** - จัดการโปรไฟล์ผู้ใช้และรูปภาพ

---

## โครงสร้างโปรเจค

```
ChatMunMun/
├── App.js                        # ไฟล์หลัก — Navigation + Auth routing
├── index.js                      # Entry point
├── package.json                  # Dependencies
├── app.json                      # Expo config
├── config/
│   └── firebaseConfig.js         # Firebase config (ไม่ include ใน repo)
├── src/
│   ├── screens/
│   │   ├── WelcomeScreen.js      # หน้าต้อนรับ
│   │   ├── LoginScreen.js        # เข้าสู่ระบบ
│   │   ├── SignupScreen.js       # สมัครสมาชิก
│   │   ├── ChatListScreen.js     # รายการแชท + Bottom Nav
│   │   ├── ChatScreen.js         # หน้าแชท + Presence + Video Call button
│   │   ├── CallScreen.js         # Video Call (ใหม่)
│   │   ├── AddFriendScreen.js    # ค้นหา/เพิ่มเพื่อน
│   │   └── ProfileScreen.js      # โปรไฟล์ผู้ใช้
│   ├── components/               # (ใหม่ทั้งหมด)
│   │   ├── Avatar.js
│   │   ├── Button.js
│   │   ├── Input.js
│   │   ├── LoadingSpinner.js
│   │   ├── MessageTick.js
│   │   └── SkeletonLoader.js
│   ├── services/
│   │   ├── chatService.js        # Real-time chat + read receipts
│   │   ├── defaultChatService.js # Default chat (app intro)
│   │   ├── userService.js        # User profile management
│   │   ├── friendService.js      # Friend system (ใหม่)
│   │   ├── presenceService.js    # Online/Typing status (ใหม่)
│   │   └── callService.js        # WebRTC Video Call (ใหม่)
│   ├── contexts/
│   │   └── AuthContext.js        # Firebase Auth context
│   ├── hooks/                    # (ใหม่ทั้งหมด)
│   │   ├── useFriends.js
│   │   ├── useMessages.js
│   │   └── useUserChats.js
│   ├── utils/
│   │   └── logger.js             # Dev logger utility
│   └── constants/
│       └── theme.js              # Design tokens (ใหม่)
└── assets/
    ├── chatmunmun.png            # App logo
    └── favicon.png               # App icon
```

---

## การติดตั้งและรันโปรแกรม

### ข้อกำหนดระบบ

- Node.js 18.x หรือสูงกว่า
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

   # รันบน Android (ต้องใช้ dev client สำหรับ WebRTC)
   npm run android

   # รันบน iOS
   npm run ios
   ```

> **หมายเหตุ:** ฟีเจอร์ Video Call ต้องใช้ **Expo Dev Client** (ไม่รองรับบน Expo Go เพราะใช้ native module WebRTC)

---

## Dependencies หลัก

```json
{
  "expo": "~54.0.35",
  "react": "19.1.0",
  "react-native": "^0.81.5",
  "firebase": "^12.1.0",
  "@react-navigation/native": "^7.1.17",
  "@react-navigation/stack": "^7.4.7",
  "@react-native-async-storage/async-storage": "2.2.0",
  "@expo/vector-icons": "^15.0.3",
  "expo-image-picker": "~17.0.11",
  "react-native-webrtc": "^124.0.7",
  "@config-plugins/react-native-webrtc": "^15.0.1",
  "expo-dev-client": "~6.0.21"
}
```

---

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
- **Message Tick Status** (sent / delivered / read) ✨ ใหม่
- Mark as Read อัตโนมัติเมื่อเปิด Chat ✨ ใหม่

### ✅ Video Call (ใหม่)
- โทรวิดีโอ Real-time ด้วย WebRTC
- Peer-to-Peer via TURN/STUN servers
- Mute / Unmute ไมค์
- Toggle Camera on/off
- รองรับรับสาย/วางสาย

### ✅ Presence System (ใหม่)
- แสดงสถานะ Online/Offline Real-time
- แสดง "typing..." เมื่อเพื่อนพิมพ์
- แสดง "last seen X ago"

### ✅ Friend Management
- ค้นหาเพื่อนด้วยชื่อผู้ใช้
- ส่งคำขอเป็นเพื่อน
- ตอบรับ/ปฏิเสธ/ยกเลิกคำขอ
- **ลบเพื่อนพร้อมลบ Chat** ✨ ใหม่

### ✅ User Interface (ปรับปรุงใหม่)
- Design System ด้วย Theme Constants
- Skeleton Loading Animation
- Shared Components (Avatar, Button, Input, MessageTick)
- Bottom Navigation Bar
- Edit Mode สำหรับลบแชท

---

## การพัฒนา

โปรเจคนี้พัฒนาขึ้นในปีการศึกษา 2568 สำหรับวิชา **Cross-Platform Application Development with React Framework** ปี 3 โดยใช้ความรู้พื้นฐานในการเขียนโปรแกรม JavaScript และการพัฒนา Mobile Application ด้วย React Native และ Expo Framework

### เทคโนโลยีที่ใช้
- **Frontend**: React Native, Expo
- **Backend**: Firebase (Authentication, Firestore)
- **Real-time Communication**: WebRTC (react-native-webrtc)
- **State Management**: React Context API + Custom Hooks
- **Navigation**: React Navigation
- **Styling**: React Native StyleSheet + Design Token System

---

## หมายเหตุ

- โปรเจคนี้เป็นโปรเจคการศึกษา ไม่ได้ออกแบบสำหรับการใช้งานจริงในองค์กร
- ข้อมูลที่บันทึกจะถูกเก็บใน Firebase Firestore database
- ระบบล็อกอินใช้ Firebase Authentication
- รองรับการอัพโหลดรูปภาพโปรไฟล์
- ใช้ Expo Dev Client (ไม่ใช่ Expo Go) สำหรับฟีเจอร์ Video Call
- ไม่ include ไฟล์ `config/firebaseConfig.js` ใน repository (ต้องตั้งค่าเอง)

---

## ผู้พัฒนา

**นาย.อนุชิต มูลทองคำ**  
ปีการศึกษา: 2568  
มหาวิทยาลัยเทคโนโลยีมหานคร  
วิชา: Cross-Platform Application Development with React Framework

---

## License

MIT License - ดูรายละเอียดในไฟล์ [LICENSE](LICENSE)

---

*โปรเจคนี้สร้างขึ้นเพื่อการศึกษาและเรียนรู้การพัฒนาแอปพลิเคชันมือถือด้วย React Native*