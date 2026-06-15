import { useState, useEffect } from 'react';
import { Alert } from 'react-native';
import { listenToUserChats, deleteChatAndRemoveFriend } from '../services/chatService';
import logger from '../utils/logger';

export const useUserChats = (user) => {
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) return;

    const unsubscribeChats = listenToUserChats(user.uid, (chatsList) => {
      setChats(chatsList);
      setLoading(false);
    });

    return () => unsubscribeChats();
  }, [user?.uid]);

  const handleDeleteChat = async (chat) => {
    if (chat.isDefault) {
      Alert.alert('Cannot Delete', 'The Chat App conversation cannot be deleted.');
      return;
    }

    Alert.alert(
      'Delete Chat',
      `Are you sure you want to delete your conversation with ${chat.name || chat.displayName}? This will also remove them from your friends list.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              let friendId = chat.id;
              if (chat.participants) {
                friendId = chat.participants.find(p => p !== user.uid);
              }
              
              if (friendId) {
                await deleteChatAndRemoveFriend(user.uid, friendId, chat.id);
                Alert.alert('Success', 'Chat deleted and friend removed');
              } else {
                Alert.alert('Error', 'Could not identify friend to remove');
              }
            } catch (error) {
              logger.error('Delete chat error:', error);
              Alert.alert('Error', 'Failed to delete chat');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const refreshData = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 1000);
  };

  return {
    chats,
    loading,
    handleDeleteChat,
    refreshData
  };
};
