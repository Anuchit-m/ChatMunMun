import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
  TextInput, FlatList, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import Avatar from '../components/Avatar';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { createOrGetChat, sendMessage, listenToMessages, markMessagesAsRead } from '../services/chatService';
import { getDefaultChatMessages } from '../services/defaultChatService';
import { listenToPresence, setTyping, formatLastSeen } from '../services/presenceService';
import { MessageTick } from '../components/MessageTick';
import { Colors, Typography, Radius, Spacing } from '../constants/theme';

// Using shared Avatar component

export default function ChatScreen({ route, navigation }) {
  const { friendName = 'Friend', friendAvatar, friendId, isDefaultChat = false } = route?.params || {};
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [chatId, setChatId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [presence, setPresence] = useState({ isOnline: false, isTyping: false });
  const flatListRef = useRef(null);
  const unsubscribeRef = useRef(null);
  const typingTimeout = useRef(null);

  useEffect(() => {
    const init = async () => {
      if (!friendId) { setLoading(false); return; }
      try {
        if (isDefaultChat) {
          setMessages(getDefaultChatMessages());
          setChatId('default_chat_app');
          setLoading(false);
          setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
        } else {
          if (!user) { setLoading(false); return; }
          let id = route.params?.chatId;
          if (!id) id = await createOrGetChat(user.uid, friendId, { name: friendName, avatar: friendAvatar });
          setChatId(id);
          const unsub = listenToMessages(id, (msgs) => {
            setMessages(msgs);
            setLoading(false);
            setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
          });
          unsubscribeRef.current = unsub;
        }
      } catch {
        Alert.alert('Error', 'Failed to load chat');
        setLoading(false);
      }
    };
    init();
    return () => { if (unsubscribeRef.current) unsubscribeRef.current(); };
  }, [user, friendId]);

  useEffect(() => {
    if (chatId && user && !isDefaultChat) {
      markMessagesAsRead(chatId, user.uid);
    }
  }, [chatId, user, isDefaultChat]);

  useEffect(() => {
    if (!friendId || isDefaultChat) return;
    const unsub = listenToPresence(friendId, setPresence);
    return () => unsub();
  }, [friendId, isDefaultChat]);

  const handleSend = async () => {
    if (isDefaultChat) { Alert.alert('Read only', 'You cannot send messages here.'); return; }
    if (!messageText.trim() || !chatId || !user) return;
    try {
      await sendMessage(chatId, user.uid, messageText.trim());
      setMessageText('');
    } catch {
      Alert.alert('Error', 'Failed to send message');
    }
  };

  const handleTyping = (text) => {
    setMessageText(text);
    if (!user || isDefaultChat) return;

    setTyping(user.uid, true);
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      setTyping(user.uid, false);
    }, 1500);
  };

  const renderMessage = ({ item, index }) => {
    const isMe = item.senderId === user?.uid;
    const prevItem = messages[index - 1];
    const showAvatar = !isMe && (!prevItem || prevItem.senderId !== item.senderId);
    const timeStr = item.timestamp
      ? new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '';

    return (
      <View style={[styles.msgRow, isMe ? styles.msgRowMe : styles.msgRowThem]}>
        {!isMe && (
          <View style={[styles.avatarSlot, { opacity: showAvatar ? 1 : 0 }]}>
            <Avatar 
              name={friendName} 
              imageUrl={(!isDefaultChat && typeof friendAvatar === 'string') ? friendAvatar : undefined} 
              source={isDefaultChat ? require('../../assets/chatmunmun.png') : undefined}
              size={32}
              containerStyle={isDefaultChat ? { backgroundColor: Colors.primary50 } : undefined}
            />
          </View>
        )}
        <View style={styles.bubbleWrap}>
          <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem]}>
            <Text style={[styles.bubbleText, isMe ? styles.bubbleTextMe : styles.bubbleTextThem]}>
              {item.text}
            </Text>
          </View>
          <View style={[styles.metaRow, isMe && styles.metaRowMe]}>
            <Text style={styles.timestamp}>{timeStr}</Text>
            {isMe && <MessageTick status={item.status || 'sent'} />}
          </View>
        </View>
      </View>
    );
  };

  const statusText = presence.isTyping
    ? 'typing...'
    : presence.isOnline
      ? 'online'
      : presence.lastSeen
        ? `last seen ${formatLastSeen(presence.lastSeen)}`
        : '';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerName}>{friendName}</Text>
          {statusText ? (
            <Text style={styles.headerStatus}>{statusText}</Text>
          ) : null}
        </View>
        <TouchableOpacity
          onPress={() => navigation.navigate('Call', {
            friendId,
            friendName,
            userId: user.uid,
            isIncoming: false,
          })}
        >
          <Ionicons name="videocam-outline" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />

        <View style={styles.inputBar}>
          <TextInput
            style={[styles.input, isDefaultChat && styles.inputDisabled]}
            placeholder={isDefaultChat ? 'Read-only chat' : 'Message...'}
            placeholderTextColor={Colors.textMuted}
            value={messageText}
            onChangeText={handleTyping}
            multiline
            maxLength={500}
            editable={!isDefaultChat}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!messageText.trim() || isDefaultChat) && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!messageText.trim() || isDefaultChat}
          >
            <Ionicons name="arrow-up" size={18} color={messageText.trim() && !isDefaultChat ? Colors.textPrimary : Colors.textMuted} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
    backgroundColor: Colors.bg, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  backBtn: { padding: Spacing.xs, width: 40 },
  headerInfo: { flex: 1, alignItems: 'center' },
  headerName: { fontSize: Typography.base, fontWeight: '600', color: Colors.textPrimary },
  headerStatus: { fontSize: Typography.xs, color: Colors.textMuted, marginTop: 1 },
  list: { flex: 1 },
  listContent: { padding: Spacing.lg, paddingBottom: Spacing.sm },
  msgRow: { flexDirection: 'row', marginVertical: 3, alignItems: 'flex-end' },
  msgRowMe: { justifyContent: 'flex-end', marginLeft: Spacing.xxl },
  msgRowThem: { justifyContent: 'flex-start', marginRight: Spacing.xxl },
  avatarSlot: { width: 32, marginRight: Spacing.sm, justifyContent: 'flex-end' },
  bubbleWrap: { maxWidth: '72%' },
  bubble: { borderRadius: Radius.lg, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  bubbleMe: { backgroundColor: Colors.primary400, borderBottomRightRadius: Radius.sm },
  bubbleThem: { backgroundColor: Colors.white, borderBottomLeftRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border },
  bubbleText: { fontSize: Typography.base, lineHeight: 21 },
  bubbleTextMe: { color: Colors.textPrimary },
  bubbleTextThem: { color: Colors.textPrimary },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3, marginLeft: 2 },
  metaRowMe: { justifyContent: 'flex-end', marginRight: 2 },
  timestamp: { fontSize: 10, color: Colors.textSub },
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end',
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
    backgroundColor: Colors.bg, borderTopWidth: 1, borderTopColor: Colors.border,
    gap: Spacing.sm,
  },
  input: {
    flex: 1, minHeight: 40, maxHeight: 100,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    backgroundColor: Colors.surface, borderRadius: Radius.full,
    fontSize: Typography.base, color: Colors.textPrimary,
    borderWidth: 1, borderColor: Colors.border,
  },
  inputDisabled: { color: Colors.textMuted },
  sendBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: Colors.primary400,
    justifyContent: 'center', alignItems: 'center',
  },
  sendBtnDisabled: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
});
