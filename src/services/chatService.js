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
  deleteDoc,
  updateDoc,
  getDocs
} from 'firebase/firestore';
import { db } from '../../config/firebaseConfig';
import logger from '../utils/logger';
import { getUserInfo } from './userService';

// Generate chat ID from two user IDs
export const generateChatId = (userId1, userId2) => {
  // Ensure we have valid user IDs
  if (!userId1 || !userId2) {
    throw new Error('Invalid user IDs for chat generation');
  }
  
  // Sort to ensure consistent chat ID regardless of order
  const sortedIds = [userId1, userId2].sort();
  const chatId = sortedIds.join('_');
  
  logger.log('Generated chat ID:', chatId, 'from users:', userId1, userId2);
  return chatId;
};

// Create or get existing chat
export const createOrGetChat = async (currentUserId, otherUserId, otherUserData) => {
  try {
    logger.log('Creating/getting chat between:', currentUserId, 'and', otherUserId);
    
    const chatId = generateChatId(currentUserId, otherUserId);
    const chatRef = doc(db, 'chats', chatId);
    const chatDoc = await getDoc(chatRef);

    if (!chatDoc.exists()) {
      logger.log('Creating new chat with ID:', chatId);
      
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
      logger.log('New chat created successfully:', chatId);
    } else {
      logger.log('Chat already exists:', chatId);
    }

    return chatId;
  } catch (error) {
    logger.error('Error creating/getting chat:', error);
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
      type: 'text',
      status: 'sent',
    });

    // Update chat's last message info
    await setDoc(chatRef, {
      lastMessage: messageText.trim(),
      lastMessageTime: serverTimestamp(),
      lastMessageSender: senderId
    }, { merge: true });

    logger.log('Message sent successfully');
  } catch (error) {
    logger.error('Error sending message:', error);
    throw error;
  }
};

// Mark messages as read
export const markMessagesAsRead = async (chatId, userId) => {
  try {
    const messagesRef = collection(db, 'chats', chatId, 'messages');
    const q = query(
      messagesRef,
      where('status', 'in', ['sent', 'delivered'])
    );
    const snap = await getDocs(q);
    const updates = snap.docs
      .filter(d => d.data().senderId !== userId)
      .map(d => updateDoc(d.ref, { status: 'read' }));
    await Promise.all(updates);
  } catch (error) {
    logger.error('markMessagesAsRead error:', error);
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
      
      logger.log('Messages updated:', messages.length);
      callback(messages);
    }, (error) => {
      logger.error('Error listening to messages:', error);
    });

    return unsubscribe;
  } catch (error) {
    logger.error('Error setting up message listener:', error);
    return null;
  }
};

// Get user's chat list - UPDATED FUNCTION
export const listenToUserChats = (userId, callback) => {
  if (!userId) {
    logger.log('No userId provided to listenToUserChats');
    return () => {};
  }
  
  try {
    logger.log('Setting up chat listener for user:', userId);
    const chatsRef = collection(db, 'chats');
    const q = query(
      chatsRef, 
      where('participants', 'array-contains', userId),
      orderBy('lastMessageTime', 'desc')
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      logger.log('Chat snapshot received:', snapshot.docs.length, 'docs');
      
      // Use Promise.all to handle asynchronous fetching of user profiles
      const chatPromises = snapshot.docs.map(async (docSnapshot) => {
        const data = docSnapshot.data();
        const chatId = docSnapshot.id;
        
        logger.log('Processing chat:', chatId, 'participants:', data.participants);
        
        // Find the other user's ID
        const otherUserId = data.participants.find(p => p !== userId);
        
        let otherUserInfo = {};
        if (otherUserId) {
          try {
            const userDoc = await getDoc(doc(db, 'users', otherUserId));
            if (userDoc.exists()) {
              otherUserInfo = userDoc.data();
              logger.log('Found other user info:', otherUserInfo.displayName || otherUserInfo.username);
            } else {
              logger.log('Other user document not found:', otherUserId);
            }
          } catch (e) {
            logger.error("Failed to fetch other user's info:", e);
          }
        } else {
          logger.log('Could not find other user ID in participants:', data.participants);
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
      
      logger.log('Chats updated with user info:', chats.length);
      callback(chats);

    }, (error) => {
      logger.error('Error listening to chats:', error);
      callback([]); // Return empty array on error
    });

    return unsubscribe;
  } catch (error) {
    logger.error('Error setting up chat listener:', error);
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
    logger.error('Error creating/getting chat with friend:', error);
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
    logger.error('Error getting chat with friend:', error);
    return null;
  }
};

// Delete chat and remove friend from both users' friends list
export const deleteChatAndRemoveFriend = async (currentUserId, friendId, chatId) => {
  try {
    // 1. Delete the chat document
    const chatRef = doc(db, 'chats', chatId);
    await deleteDoc(chatRef);
    logger.log('Chat deleted:', chatId);

    // 2. Remove friend from current user's friends list
    const currentUserFriendRef = doc(db, 'users', currentUserId, 'friends', friendId);
    await deleteDoc(currentUserFriendRef);
    logger.log('Removed friend from current user:', currentUserId);

    // 3. Remove current user from friend's friends list
    const friendUserFriendRef = doc(db, 'users', friendId, 'friends', currentUserId);
    await deleteDoc(friendUserFriendRef);
    logger.log('Removed current user from friend:', friendId);

    // 4. Delete any pending friend requests between them
    const requestDocId = [currentUserId, friendId].sort().join('_');
    const requestRef = doc(db, 'friend_requests', requestDocId);
    const requestDoc = await getDoc(requestRef);
    
    if (requestDoc.exists()) {
      await deleteDoc(requestRef);
      logger.log('Deleted friend request:', requestDocId);
    }

    return { success: true };
  } catch (error) {
    logger.error('Error deleting chat and removing friend:', error);
    throw error;
  }
};

// Delete chat only (without removing friend)
export const deleteChat = async (chatId) => {
  try {
    const chatRef = doc(db, 'chats', chatId);
    await deleteDoc(chatRef);
    logger.log('Chat deleted:', chatId);
    return { success: true };
  } catch (error) {
    logger.error('Error deleting chat:', error);
    throw error;
  }
};
