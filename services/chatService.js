import { 
  collection, 
  doc, 
  addDoc, 
  setDoc,
  getDoc,
  query, 
  orderBy, 
  onSnapshot,
  serverTimestamp,
  where,
  getDocs,
  updateDoc,
  deleteDoc
} from 'firebase/firestore';
import { db } from '../config/firebaseConfig';

// Generate chat ID from two user IDs
export const generateChatId = (userId1, userId2) => {
  // Ensure we have valid user IDs
  if (!userId1 || !userId2) {
    throw new Error('Invalid user IDs for chat generation');
  }
  
  // Sort to ensure consistent chat ID regardless of order
  const sortedIds = [userId1, userId2].sort();
  const chatId = sortedIds.join('_');
  
  console.log('Generated chat ID:', chatId, 'from users:', userId1, userId2);
  return chatId;
};

// Create or get existing chat
export const createOrGetChat = async (currentUserId, otherUserId, otherUserData) => {
  try {
    console.log('Creating/getting chat between:', currentUserId, 'and', otherUserId);
    
    const chatId = generateChatId(currentUserId, otherUserId);
    const chatRef = doc(db, 'chats', chatId);
    const chatDoc = await getDoc(chatRef);

    if (!chatDoc.exists()) {
      console.log('Creating new chat with ID:', chatId);
      
      // Create new chat
      await setDoc(chatRef, {
        participants: [currentUserId, otherUserId],
        participantsData: {
          [currentUserId]: {
            uid: currentUserId,
            lastSeen: serverTimestamp()
          },
          [otherUserId]: {
            uid: otherUserId,
            name: otherUserData?.displayName || otherUserData?.username || 'Unknown',
            lastSeen: serverTimestamp()
          }
        },
        lastMessage: null,
        lastMessageTime: null,
        lastMessageSender: null,
        createdAt: serverTimestamp()
      });
      console.log('New chat created successfully:', chatId);
    } else {
      console.log('Chat already exists:', chatId);
    }

    return chatId;
  } catch (error) {
    console.error('Error creating/getting chat:', error);
    throw error;
  }
};

// Send message
export const sendMessage = async (chatId, senderId, messageText) => {
  try {
    if (!messageText.trim()) return;

    const messagesRef = collection(db, 'chats', chatId, 'messages');
    const chatRef = doc(db, 'chats', chatId);

    // Add message to subcollection
    await addDoc(messagesRef, {
      text: messageText.trim(),
      senderId: senderId,
      timestamp: serverTimestamp(),
      type: 'text'
    });

    // Update chat's last message info
    await setDoc(chatRef, {
      lastMessage: messageText.trim(),
      lastMessageTime: serverTimestamp(),
      lastMessageSender: senderId
    }, { merge: true });

    console.log('Message sent successfully');
  } catch (error) {
    console.error('Error sending message:', error);
    throw error;
  }
};

// Listen to messages in real-time
export const listenToMessages = (chatId, callback) => {
  try {
    const messagesRef = collection(db, 'chats', chatId, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const messages = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        messages.push({
          id: doc.id,
          ...data,
          timestamp: data.timestamp?.toDate() || new Date()
        });
      });
      
      console.log('Messages updated:', messages.length);
      callback(messages);
    }, (error) => {
      console.error('Error listening to messages:', error);
    });

    return unsubscribe;
  } catch (error) {
    console.error('Error setting up message listener:', error);
    return null;
  }
};

// Get user's chat list - UPDATED FUNCTION
export const listenToUserChats = (userId, callback) => {
  if (!userId) {
    console.log('No userId provided to listenToUserChats');
    return () => {};
  }
  
  try {
    console.log('Setting up chat listener for user:', userId);
    const chatsRef = collection(db, 'chats');
    const q = query(
      chatsRef, 
      where('participants', 'array-contains', userId),
      orderBy('lastMessageTime', 'desc')
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      console.log('Chat snapshot received:', snapshot.docs.length, 'docs');
      
      // Use Promise.all to handle asynchronous fetching of user profiles
      const chatPromises = snapshot.docs.map(async (docSnapshot) => {
        const data = docSnapshot.data();
        const chatId = docSnapshot.id;
        
        console.log('Processing chat:', chatId, 'participants:', data.participants);
        
        // Find the other user's ID
        const otherUserId = data.participants.find(p => p !== userId);
        
        let otherUserInfo = {};
        if (otherUserId) {
          try {
            const userDoc = await getDoc(doc(db, 'users', otherUserId));
            if (userDoc.exists()) {
              otherUserInfo = userDoc.data();
              console.log('Found other user info:', otherUserInfo.displayName || otherUserInfo.username);
            } else {
              console.log('Other user document not found:', otherUserId);
            }
          } catch (e) {
            console.error("Failed to fetch other user's info:", e);
          }
        } else {
          console.log('Could not find other user ID in participants:', data.participants);
        }

        // Return a complete chat object with the other user's details
        return {
          id: chatId,
          ...data,
          // Add name and avatar for the ChatList to display
          name: otherUserInfo.displayName || otherUserInfo.username || 'Unknown User',
          profileImageUrl: otherUserInfo.profileImageUrl,
          lastMessageTime: data.lastMessageTime?.toDate() || new Date(0)
        };
      });
      
      const chats = await Promise.all(chatPromises);
      
      console.log('Chats updated with user info:', chats.length);
      callback(chats);

    }, (error) => {
      console.error('Error listening to chats:', error);
      callback([]); // Return empty array on error
    });

    return unsubscribe;
  } catch (error) {
    console.error('Error setting up chat listener:', error);
    return () => {}; // Return empty unsubscribe function
  }
};

// Helper function to format timestamp
export const formatMessageTime = (timestamp) => {
  if (!timestamp) return '';
  
  const now = new Date();
  const messageDate = new Date(timestamp);
  const diffInMinutes = Math.floor((now - messageDate) / (1000 * 60));
  
  if (diffInMinutes < 1) return 'now';
  if (diffInMinutes < 60) return `${diffInMinutes}m`;
  if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h`;
  return `${Math.floor(diffInMinutes / 1440)}d`;
}; 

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

  console.log('Friend request sent:', requestDocId);
    return { success: true };
  } catch (error) {
    console.error('Error sending friend request:', error);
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
      console.error('Error listening to friend requests:', error);
    });
  } catch (error) {
    console.error('Error setting up friend requests listener:', error);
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

    console.log('Friend request accepted');
    return { success: true };
  } catch (error) {
    console.error('Error accepting friend request:', error);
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
    console.error('Error checking friendship:', error);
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
    console.error('Error checking friend request:', error);
    return { exists: false };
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
    console.error('Error searching users:', error);
    return [];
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
      console.error('Error listening to sent friend requests:', error);
    });
  } catch (error) {
    console.error('Error setting up sent friend requests listener:', error);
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
      console.error('Error listening to received friend requests:', error);
    });
  } catch (error) {
    console.error('Error setting up received friend requests listener:', error);
    return () => {};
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
    console.error('Error getting user info:', error);
    return null;
  }
};

// Cancel friend request
export const cancelFriendRequest = async (requestId) => {
  try {
    const requestRef = doc(db, 'friend_requests', requestId);
    await updateDoc(requestRef, { status: 'cancelled' });
    console.log('Friend request cancelled');
    return { success: true };
  } catch (error) {
    console.error('Error cancelling friend request:', error);
    throw error;
  }
};

// Reject friend request
export const rejectFriendRequest = async (requestId) => {
  try {
    const requestRef = doc(db, 'friend_requests', requestId);
    await updateDoc(requestRef, { status: 'rejected' });
    console.log('Friend request rejected');
    return { success: true };
  } catch (error) {
    console.error('Error rejecting friend request:', error);
    throw error;
  }
};

// Get user's friends list
export const listenToUserFriends = (userId, callback) => {
  try {
    console.log('Setting up friends listener for user:', userId);
    const friendsRef = collection(db, 'users', userId, 'friends');
    const q = query(friendsRef, orderBy('friendSince', 'desc'));

    return onSnapshot(q, async (snapshot) => {
      console.log('Friends snapshot received:', snapshot.docs.length, 'docs');
      const friends = [];
      
      for (const doc of snapshot.docs) {
        const friendData = doc.data();
        const friendId = doc.id;
        
        console.log('Processing friend:', friendId, friendData);
        
        // Get friend's user info
        const userInfo = await getUserInfo(friendId);
        if (userInfo) {
          friends.push({
            id: friendId,
            ...userInfo,
            friendSince: friendData.friendSince?.toDate() || new Date()
          });
          console.log('Added friend to list:', userInfo.displayName || userInfo.username);
        } else {
          console.log('Failed to get user info for friend:', friendId);
        }
      }
      
      console.log('Final friends list:', friends);
      callback(friends);
    }, (error) => {
      console.error('Error listening to friends:', error);
      callback([]);
    });
  } catch (error) {
    console.error('Error setting up friends listener:', error);
    return () => {};
  }
};

// Create or get chat with friend
export const createOrGetChatWithFriend = async (currentUserId, friendId) => {
  try {
    // Get friend info
    const friendInfo = await getUserInfo(friendId);
    if (!friendInfo) {
      throw new Error('Friend not found');
    }

    // Create or get chat
    const chatId = await createOrGetChat(currentUserId, friendId, friendInfo);
    return chatId;
  } catch (error) {
    console.error('Error creating/getting chat with friend:', error);
    throw error;
  }
};

// Get chat with specific friend
export const getChatWithFriend = async (currentUserId, friendId) => {
  try {
    const chatId = generateChatId(currentUserId, friendId);
    const chatRef = doc(db, 'chats', chatId);
    const chatDoc = await getDoc(chatRef);
    
    if (chatDoc.exists()) {
      return {
        id: chatDoc.id,
        ...chatDoc.data(),
        lastMessageTime: chatDoc.data().lastMessageTime?.toDate() || new Date()
      };
    }
    return null;
  } catch (error) {
    console.error('Error getting chat with friend:', error);
    return null;
  }
};

// Delete chat and remove friend from both users' friends list
export const deleteChatAndRemoveFriend = async (currentUserId, friendId, chatId) => {
  try {
    // 1. Delete the chat document
    const chatRef = doc(db, 'chats', chatId);
    await deleteDoc(chatRef);
    console.log('Chat deleted:', chatId);

    // 2. Remove friend from current user's friends list
    const currentUserFriendRef = doc(db, 'users', currentUserId, 'friends', friendId);
    await deleteDoc(currentUserFriendRef);
    console.log('Removed friend from current user:', currentUserId);

    // 3. Remove current user from friend's friends list
    const friendUserFriendRef = doc(db, 'users', friendId, 'friends', currentUserId);
    await deleteDoc(friendUserFriendRef);
    console.log('Removed current user from friend:', friendId);

    // 4. Delete any pending friend requests between them
    const requestDocId = [currentUserId, friendId].sort().join('_');
    const requestRef = doc(db, 'friend_requests', requestDocId);
    const requestDoc = await getDoc(requestRef);
    
    if (requestDoc.exists()) {
      await deleteDoc(requestRef);
      console.log('Deleted friend request:', requestDocId);
    }

    return { success: true };
  } catch (error) {
    console.error('Error deleting chat and removing friend:', error);
    throw error;
  }
};

// Delete chat only (without removing friend)
export const deleteChat = async (chatId) => {
  try {
    const chatRef = doc(db, 'chats', chatId);
    await deleteDoc(chatRef);
    console.log('Chat deleted:', chatId);
    return { success: true };
  } catch (error) {
    console.error('Error deleting chat:', error);
    throw error;
  }
};

// Remove friend only (without deleting chat)
export const removeFriend = async (currentUserId, friendId) => {
  try {
    // Remove friend from current user's friends list
    const currentUserFriendRef = doc(db, 'users', currentUserId, 'friends', friendId);
    await deleteDoc(currentUserFriendRef);
    console.log('Removed friend from current user:', currentUserId);

    // Remove current user from friend's friends list
    const friendUserFriendRef = doc(db, 'users', friendId, 'friends', currentUserId);
    await deleteDoc(friendUserFriendRef);
    console.log('Removed current user from friend:', friendId);

    return { success: true };
  } catch (error) {
    console.error('Error removing friend:', error);
    throw error;
  }
};

