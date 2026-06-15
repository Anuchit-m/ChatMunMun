import { 
  collection, 
  doc, 
  setDoc,
  getDoc,
  query, 
  orderBy, 
  onSnapshot,
  serverTimestamp,
  where,
  updateDoc,
  deleteDoc
} from 'firebase/firestore';
import { db } from '../../config/firebaseConfig';
import logger from '../utils/logger';
import { getUserInfo } from './userService';

// Send friend request
export const sendFriendRequest = async (fromUserId, toUserId) => {
  try {
    const requestDocId = [fromUserId, toUserId].sort().join('_');
    const requestRef = doc(db, 'friend_requests', requestDocId);

    await setDoc(requestRef, {
      fromUserId,
      toUserId,
      status: 'pending',
      createdAt: serverTimestamp(),
    });

    logger.log('Friend request sent:', requestDocId);
    return { success: true };
  } catch (error) {
    logger.error('Error sending friend request:', error);
    throw error;
  }
};

// Get friend requests
export const listenToFriendRequests = (userId, callback) => {
  try {
    const requestsRef = collection(db, 'friend_requests');
    const q = query(
      requestsRef,
      where('toUserId', '==', userId),
      where('status', '==', 'pending'),
      orderBy('createdAt', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
      const requests = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        requests.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date()
        });
      });
      callback(requests);
    }, (error) => {
      logger.error('Error listening to friend requests:', error);
    });
  } catch (error) {
    logger.error('Error setting up friend requests listener:', error);
    return () => {};
  }
};

// Accept friend request
export const acceptFriendRequest = async (requestId, fromUserId, toUserId) => {
  try {
    // 1. Update request status to 'accepted'
    const requestRef = doc(db, 'friend_requests', requestId);
    await updateDoc(requestRef, { status: 'accepted' });

    // 2. Add each user to the other's friends list
    const user1FriendsRef = doc(db, 'users', fromUserId, 'friends', toUserId);
    const user2FriendsRef = doc(db, 'users', toUserId, 'friends', fromUserId);

    await setDoc(user1FriendsRef, {
      friendSince: serverTimestamp(),
    });

    await setDoc(user2FriendsRef, {
      friendSince: serverTimestamp(),
    });

    logger.log('Friend request accepted');
    return { success: true };
  } catch (error) {
    logger.error('Error accepting friend request:', error);
    throw error;
  }
};

// Check if users are already friends
export const checkFriendship = async (userId1, userId2) => {
  try {
    const friendRef = doc(db, 'users', userId1, 'friends', userId2);
    const friendDoc = await getDoc(friendRef);
    return friendDoc.exists();
  } catch (error) {
    logger.error('Error checking friendship:', error);
    return false;
  }
};

// Check if friend request already exists
export const checkFriendRequest = async (fromUserId, toUserId) => {
  try {
    const requestDocId = [fromUserId, toUserId].sort().join('_');
    const requestRef = doc(db, 'friend_requests', requestDocId);
    const requestDoc = await getDoc(requestRef);
    
    if (requestDoc.exists()) {
      const data = requestDoc.data();
      return {
        exists: true,
        status: data.status,
        fromUserId: data.fromUserId
      };
    }
    return { exists: false };
  } catch (error) {
    logger.error('Error checking friend request:', error);
    return { exists: false };
  }
};

// Get sent friend requests (คำขอที่ส่งไปแล้ว)
export const listenToSentFriendRequests = (userId, callback) => {
  try {
    const requestsRef = collection(db, 'friend_requests');
    const q = query(
      requestsRef,
      where('fromUserId', '==', userId),
      where('status', '==', 'pending'),
      orderBy('createdAt', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
      const requests = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        requests.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date()
        });
      });
      callback(requests);
    }, (error) => {
      logger.error('Error listening to sent friend requests:', error);
    });
  } catch (error) {
    logger.error('Error setting up sent friend requests listener:', error);
    return () => {};
  }
};

// Get received friend requests (คำขอที่ได้รับมา)
export const listenToReceivedFriendRequests = (userId, callback) => {
  try {
    const requestsRef = collection(db, 'friend_requests');
    const q = query(
      requestsRef,
      where('toUserId', '==', userId),
      where('status', '==', 'pending'),
      orderBy('createdAt', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
      const requests = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        requests.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date()
        });
      });
      callback(requests);
    }, (error) => {
      logger.error('Error listening to received friend requests:', error);
    });
  } catch (error) {
    logger.error('Error setting up received friend requests listener:', error);
    return () => {};
  }
};

// Cancel friend request
export const cancelFriendRequest = async (requestId) => {
  try {
    const requestRef = doc(db, 'friend_requests', requestId);
    await updateDoc(requestRef, { status: 'cancelled' });
    logger.log('Friend request cancelled');
    return { success: true };
  } catch (error) {
    logger.error('Error cancelling friend request:', error);
    throw error;
  }
};

// Reject friend request
export const rejectFriendRequest = async (requestId) => {
  try {
    const requestRef = doc(db, 'friend_requests', requestId);
    await updateDoc(requestRef, { status: 'rejected' });
    logger.log('Friend request rejected');
    return { success: true };
  } catch (error) {
    logger.error('Error rejecting friend request:', error);
    throw error;
  }
};

// Get user's friends list
export const listenToUserFriends = (userId, callback) => {
  try {
    logger.log('Setting up friends listener for user:', userId);
    const friendsRef = collection(db, 'users', userId, 'friends');
    const q = query(friendsRef, orderBy('friendSince', 'desc'));

    return onSnapshot(q, async (snapshot) => {
      logger.log('Friends snapshot received:', snapshot.docs.length, 'docs');
      const friends = [];
      
      for (const doc of snapshot.docs) {
        const friendData = doc.data();
        const friendId = doc.id;
        
        logger.log('Processing friend:', friendId, friendData);
        
        // Get friend's user info
        const userInfo = await getUserInfo(friendId);
        if (userInfo) {
          friends.push({
            id: friendId,
            ...userInfo,
            friendSince: friendData.friendSince?.toDate() || new Date()
          });
          logger.log('Added friend to list:', userInfo.displayName || userInfo.username);
        } else {
          logger.log('Failed to get user info for friend:', friendId);
        }
      }
      
      logger.log('Final friends list:', friends);
      callback(friends);
    }, (error) => {
      logger.error('Error listening to friends:', error);
      callback([]);
    });
  } catch (error) {
    logger.error('Error setting up friends listener:', error);
    return () => {};
  }
};

// Remove friend only (without deleting chat)
export const removeFriend = async (currentUserId, friendId) => {
  try {
    // Remove friend from current user's friends list
    const currentUserFriendRef = doc(db, 'users', currentUserId, 'friends', friendId);
    await deleteDoc(currentUserFriendRef);
    logger.log('Removed friend from current user:', currentUserId);

    // Remove current user from friend's friends list
    const friendUserFriendRef = doc(db, 'users', friendId, 'friends', currentUserId);
    await deleteDoc(friendUserFriendRef);
    logger.log('Removed current user from friend:', friendId);

    return { success: true };
  } catch (error) {
    logger.error('Error removing friend:', error);
    throw error;
  }
};
