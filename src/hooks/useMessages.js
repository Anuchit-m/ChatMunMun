import { useState, useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import { createOrGetChat, sendMessage, listenToMessages } from '../services/chatService';
import { getDefaultChatMessages } from '../services/defaultChatService';
import logger from '../utils/logger';

export const useMessages = (user, friendId, friendName, friendAvatar, isDefaultChat, routeChatId) => {
  const [messages, setMessages] = useState([]);
  const [chatId, setChatId] = useState(null);
  const [loading, setLoading] = useState(true);
  const flatListRef = useRef(null);
  const unsubscribeRef = useRef(null);

  useEffect(() => {
    const initializeChat = async () => {
      if (!friendId) {
        setLoading(false);
        return;
      }

      try {
        if (isDefaultChat) {
          const defaultMessages = getDefaultChatMessages();
          setMessages(defaultMessages);
          setChatId('default_chat_app');
          setLoading(false);
          
          setTimeout(() => {
            flatListRef.current?.scrollToEnd({ animated: true });
          }, 100);
          
        } else {
          if (!user) {
            setLoading(false);
            return;
          }

          let newChatId = routeChatId;
          
          if (!newChatId) {
            newChatId = await createOrGetChat(user.uid, friendId, {
              name: friendName,
              avatar: friendAvatar
            });
          }
          
          setChatId(newChatId);

          const unsubscribe = listenToMessages(newChatId, (newMessages) => {
            setMessages(newMessages);
            setLoading(false);
            setTimeout(() => {
              flatListRef.current?.scrollToEnd({ animated: true });
            }, 100);
          });

          unsubscribeRef.current = unsubscribe;
        }

      } catch (error) {
        logger.error('Error initializing chat:', error);
        Alert.alert('Error', 'Failed to load chat');
        setLoading(false);
      }
    };

    initializeChat();

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, [user, friendId, friendName, friendAvatar, isDefaultChat, routeChatId]);

  const handleSendMessage = async (messageText) => {
    if (isDefaultChat) {
      Alert.alert('Read Only', 'You cannot send messages to Chat App.');
      return false;
    }

    if (!messageText.trim() || !chatId || !user) return false;

    try {
      await sendMessage(chatId, user.uid, messageText.trim());
      return true;
    } catch (error) {
      logger.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message');
      return false;
    }
  };

  return {
    messages,
    chatId,
    loading,
    flatListRef,
    handleSendMessage
  };
};
