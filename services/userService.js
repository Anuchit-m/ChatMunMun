import {doc, onSnapshot, updateDoc, serverTimestamp} from 'firebase/firestore';
import { db } from '../config/firebaseConfig';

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
                console.warn(`User profile not found for uid: ${uid}`);
                callback(null);
            }
        }, (error) => {
            console.error('Error listening to user profile:', error);
            callback(null);
        });
        return unsubscribe;
    } catch (error) {
        console.error('Error setting up user profile listener:', error);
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
        console.log('User profile updated successfully');
    }catch(error){
        console.error('Error updating user profile:', error);
        throw error;
    }
};

/**
 * อัปโหลดรูปภาพไปยัง ImgBB และส่งคืน URL
 * @param {string} imageUri - URl ภายในของรูปภาพที่จะอัปโหลด
 * @returns {Promise<string|null>} - URL ของรูปภาพที่อัปโหลด หรือ null ถ้าเกิดข้อผิดพลาด
 */
export const uploadImageToImgBB = async (imageUri) => {
// API
    const apiKey = 'a0aa47d9f4e214f369dbfb8760f5cd2c';

    if (apiKey === 'IMGBB_API_KEY') {
        console.error('ImgBB API key is not set');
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
            console.log('Image uploaded successfully to ImgBB',json.data.url);
            return json.data.url;
        }else{
            throw new Error(json.error.message || 'Failed to upload image to ImgBB');
        }
    }catch(error){
        console.error("ImgBB Upload Error:", error);
        alert('Image Upload Failed' + error.message);
        return null;
    }
};
