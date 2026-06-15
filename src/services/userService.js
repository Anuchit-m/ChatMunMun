import {doc, onSnapshot, updateDoc, serverTimestamp, getDoc, collection, query, where, getDocs} from 'firebase/firestore';
import { db } from '../../config/firebaseConfig';
import logger from '../utils/logger';

/**
 * อัปเดตแบบะเรียลไทม์ไปยังโปรไฟล์ของผู้ใช้
 * @param {string} userId - รหัสผู้ใช้งาน
 * @param {function} callback - ฟังก์ชั่นเรียกใช้ด้วยโปรไฟล์ของผู้ใช้
 * @returns {function} - ฟังก์ชั่นที่ต้องการยกเลิกการฟัง
 */
export const listenToUserProfile = (uid, callback) => {
    if (!uid) return () => {};

    try {
        const userRef = doc(db, 'users', uid);
        const unsubscribe = onSnapshot(userRef, (doc) => {
            if (doc.exists()) {
                callback({id: doc.id, ...doc.data()});
            } else {
                logger.warn(`User profile not found for uid: ${uid}`);
                callback(null);
            }
        }, (error) => {
            logger.error('Error listening to user profile:', error);
            callback(null);
        });
        return unsubscribe;
    } catch (error) {
        logger.error('Error setting up user profile listener:', error);
        return () => {};
    }
};

/**
 * อัปเดตข้อมูลโปรไฟล์ของผู้ใช้ใน Firestore
 * @param {string} uid - ID ชื่อผู้ใช้งาน
 * @param {object} data - object ที่มี Field ต้องการอัพเดต
 */
export const updateUserProfile = async (uid, data) => {
    if (!uid) throw new Error('User ID is required to update profile');

    try{
        const userRef = doc(db, 'users', uid);
        await updateDoc(userRef, data);
        logger.log('User profile updated successfully');
    }catch(error){
        logger.error('Error updating user profile:', error);
        throw error;
    }
};

/**
 * อัปโหลดรูปภาพไปยัง ImgBB และส่งคืน URL
 * @param {string} imageUri - URl ภายในของรูปภาพที่จะอัปโหลด
 * @returns {Promise<string|null>} - URL ของรูปภาพที่อัปโหลด หรือ null ถ้าเกิดข้อผิดพลาด
 */
export const uploadImageToImgBB = async (imageUri) => {
// ⚠️ Replace with your own ImgBB API key from https://imgbb.com/
// Do NOT commit your real API key to a public repository
    const apiKey = 'YOUR_IMGBB_API_KEY_HERE';

    if (apiKey === 'YOUR_IMGBB_API_KEY_HERE') {
        logger.error('ImgBB API key is not set');
        alert('ImgBB API key is not set');
        return null;
    }
    
    const formData = new FormData();

    formData.append('image',{
        uri: imageUri,
        type: 'image/jpeg',
        name: 'profile.jpg',
    });

    try {
        const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
            method: 'POST',
            body: formData,
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });

        const json = await response.json();

        if(json.success && json.data && json.data.url){
            logger.log('Image uploaded successfully to ImgBB',json.data.url);
            return json.data.url;
        }else{
            throw new Error(json.error.message || 'Failed to upload image to ImgBB');
        }
    }catch(error){
        logger.error("ImgBB Upload Error:", error);
        alert('Image Upload Failed' + error.message);
        return null;
    }
};

// Search users by username
export const searchUsersByUsername = async (username, currentUserId) => {
  try {
    const usersRef = collection(db, 'users');
    const q = query(
      usersRef,
      where('username', '>=', username),
      where('username', '<=', username + '\uf8ff')
    );

    const snapshot = await getDocs(q);
    const users = [];
    
    snapshot.forEach((doc) => {
      const userData = doc.data();
      // ไม่แสดงตัวเองในผลการค้นหา
      if (doc.id !== currentUserId) {
        users.push({
          id: doc.id,
          uid: doc.id,
          username: userData.username,
          displayName: userData.displayName,
          profileImageUrl: userData.profileImageUrl,
          email: userData.email
        });
      }
    });

    return users;
  } catch (error) {
    logger.error('Error searching users:', error);
    return [];
  }
};

// Get user info by ID
export const getUserInfo = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    
    if (userDoc.exists()) {
      return {
        id: userDoc.id,
        ...userDoc.data()
      };
    }
    return null;
  } catch (error) {
    logger.error('Error getting user info:', error);
    return null;
  }
};
