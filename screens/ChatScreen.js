import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { 
  createOrGetChat, 
  sendMessage, 
  listenToMessages 
} from '../services/chatService';
import { getDefaultChatMessages } from '../services/defaultChatService';

const ChatScreen = ({ route, navigation }) => {
  const { friendName = 'ฟื่น', friendAvatar, friendId, isDefaultChat = false } = route?.params || {};
  const { user } = useAuth();
  
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [chatId, setChatId] = useState(null);
  const [loading, setLoading] = useState(true);
  const flatListRef = useRef(null);
  const unsubscribeRef = useRef(null);

  // Initialize chat and setup real-time listener
  useEffect(() => {
    const initializeChat = async () => {
      if (!friendId) {
        setLoading(false);
        return;
      }

      try {
        if (isDefaultChat) {
          // Load default chat messages (static)
          const defaultMessages = getDefaultChatMessages();
          setMessages(defaultMessages);
          setChatId('default_chat_app');
          setLoading(false);
          
          // Auto scroll to bottom
          setTimeout(() => {
            flatListRef.current?.scrollToEnd({ animated: true });
          }, 100);
          
        } else {
          // Regular user chat with real-time functionality
          if (!user) {
            setLoading(false);
            return;
          }

          console.log('Initializing chat - FriendID:', friendId, 'ChatID:', route.params?.chatId);

          // Use provided chatId or create new one
          let newChatId = route.params?.chatId;
          
          if (!newChatId) {
            // Create or get existing chat
            newChatId = await createOrGetChat(user.uid, friendId, {
              name: friendName,
              avatar: friendAvatar
            });
          }
          
          setChatId(newChatId);
          console.log('Chat ID set to:', newChatId);

          // Setup real-time message listener
          const unsubscribe = listenToMessages(newChatId, (newMessages) => {
            console.log('Messages received:', newMessages.length);
            setMessages(newMessages);
            setLoading(false);
            // Auto scroll to bottom when new messages arrive
            setTimeout(() => {
              flatListRef.current?.scrollToEnd({ animated: true });
            }, 100);
          });

          unsubscribeRef.current = unsubscribe;
        }

      } catch (error) {
        console.error('Error initializing chat:', error);
        Alert.alert('Error', 'Failed to load chat');
        setLoading(false);
      }
    };

    initializeChat();

    // Cleanup listener on unmount
    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, [user, friendId, friendName, friendAvatar, isDefaultChat, route.params?.chatId]);

  const handleSendMessage = async () => {
    // Prevent sending messages in default chat
    if (isDefaultChat) {
      Alert.alert('Read Only', 'You cannot send messages to Chat App.');
      return;
    }

    if (!messageText.trim() || !chatId || !user) return;

    try {
      await sendMessage(chatId, user.uid, messageText.trim());
      setMessageText('');
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message');
    }
  };

  const renderMessage = ({ item }) => {
    const isMe = item.senderId === user?.uid;
    const isSystemMessage = item.senderId === 'system';
    
    return (
      <View style={[
        styles.messageContainer,
        isMe ? styles.myMessageContainer : styles.friendMessageContainer
      ]}>
        {!isMe && (
          <Image 
            source={
              isDefaultChat 
                ? require('../assets/chatmunmun.png') // Use local image for default chat
                : typeof friendAvatar === 'string' 
                  ? { uri: friendAvatar }
                  : { uri: `https://via.placeholder.com/32/FFA500/FFFFFF?text=${friendName.charAt(0)}` }
            } 
            style={styles.avatar}
          />
        )}
        
        <View style={[
          styles.messageBubble,
          isMe ? styles.myMessageBubble : styles.friendMessageBubble
        ]}>
          <Text style={[
            styles.messageText,
            isMe ? styles.myMessageText : styles.friendMessageText
          ]}>
            {item.text}
          </Text>
        </View>
        
        {isMe && (
          <Image 
            source={{
              uri: user?.photoURL || `https://via.placeholder.com/32/87CEEB/FFFFFF?text=${user?.displayName?.charAt(0) || 'M'}`
            }} 
            style={styles.avatar}
          />
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={24} color="#000" />
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>{friendName}</Text>
        
        <View style={styles.headerRight} />
      </View>

      {/* Messages List */}
      <KeyboardAvoidingView 
        style={styles.chatContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          style={styles.messagesList}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />

        {/* Message Input */}
        <View style={styles.inputContainer}>
          <TextInput
            style={[
              styles.textInput,
              isDefaultChat && styles.textInputDisabled
            ]}
            placeholder={isDefaultChat ? "Read-only chat" : "Message"}
            placeholderTextColor="#999"
            value={messageText}
            onChangeText={setMessageText}
            multiline
            maxLength={500}
            editable={!isDefaultChat}
          />
          
          <TouchableOpacity 
            onPress={handleSendMessage}
            style={styles.sendButton}
            disabled={!messageText.trim() || loading || isDefaultChat}
          >
            <Ionicons 
              name="send" 
              size={20} 
              color={messageText.trim() && !loading && !isDefaultChat ? "#007AFF" : "#999"} 
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F8F8',
  },
  
  // Header Styles
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  headerRight: {
    width: 32, 
  },
  
  // Chat Container
  chatContainer: {
    flex: 1,
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    paddingBottom: 8,
  },
  
  // Message Styles
  messageContainer: {
    flexDirection: 'row',
    marginVertical: 4,
    alignItems: 'flex-end',
  },
  myMessageContainer: {
    justifyContent: 'flex-end',
  },
  friendMessageContainer: {
    justifyContent: 'flex-start',
  },
  
  messageBubble: {
    maxWidth: '75%',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginHorizontal: 8,
  },
  myMessageBubble: {
    backgroundColor: '#000',
  },
  friendMessageBubble: {
    backgroundColor: '#E5E5E5',
  },
  
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  myMessageText: {
    color: '#FFF',
  },
  friendMessageText: {
    color: '#000',
  },
  
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  
  // Input Styles
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  textInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#F0F0F0',
    borderRadius: 20,
    fontSize: 16,
    textAlignVertical: 'center',
  },
  sendButton: {
    marginLeft: 12,
    padding: 8,
  },
  
  // Default chat styles
  textInputDisabled: {
    backgroundColor: '#F5F5F5',
    color: '#999',
  },
});

export default ChatScreen;
