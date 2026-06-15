import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  SafeAreaView, Alert,
} from 'react-native';
import Avatar from '../components/Avatar';
import { ChatListSkeleton } from '../components/SkeletonLoader';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { getDefaultChat } from '../services/defaultChatService';
import {
  createOrGetChatWithFriend,
  listenToUserChats, formatMessageTime, deleteChatAndRemoveFriend,
} from '../services/chatService';
import { listenToUserFriends } from '../services/friendService';
import { Colors, Typography, Radius, Spacing } from '../constants/theme';

// Using shared Avatar component

const ChatItem = ({ item, onPress, isEditMode, onDelete }) => {
  const name = item.name || item.displayName || item.username || 'Unknown';
  const sub = item.lastMessage || 'Start a conversation...';
  const time = item.time || (item.lastMessageTime ? formatMessageTime(item.lastMessageTime) : '');

  return (
    <TouchableOpacity
      style={styles.chatItem}
      onPress={() => !isEditMode && onPress(item)}
      disabled={isEditMode}
      activeOpacity={0.7}
    >
      <Avatar 
        name={name} 
        imageUrl={item.avatar || item.profileImageUrl} 
        source={item.isDefault ? require('../../assets/chatmunmun.png') : undefined}
        size={50}
        containerStyle={item.isDefault ? { backgroundColor: Colors.primary50 } : undefined}
      />
      <View style={styles.chatContent}>
        <View style={styles.chatRow}>
          <Text style={styles.chatName} numberOfLines={1}>{name}</Text>
          <Text style={styles.chatTime}>{time}</Text>
        </View>
        <Text style={styles.chatSub} numberOfLines={1}>{sub}</Text>
      </View>
      {isEditMode && !item.isDefault && (
        <TouchableOpacity style={styles.deleteBtn} onPress={() => onDelete(item)}>
          <Ionicons name="trash-outline" size={18} color={Colors.danger} />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
};

const NavTab = ({ icon, iconActive, label, active, onPress, badge }) => (
  <TouchableOpacity style={styles.navTab} onPress={onPress}>
    <View>
      <Ionicons name={active ? iconActive : icon} size={24} color={active ? Colors.primary600 : Colors.borderMid} />
      {badge > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
    </View>
    <Text style={[styles.navLabel, active && styles.navLabelActive]}>{label}</Text>
  </TouchableOpacity>
);

export default function ChatListScreen({ navigation }) {
  const { user } = useAuth();
  const [isEditMode, setIsEditMode] = useState(false);
  const [chats, setChats] = useState([]);
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) return;
    const unsubFriends = listenToUserFriends(user.uid, setFriends);
    const unsubChats = listenToUserChats(user.uid, (list) => { setChats(list); setLoading(false); });
    return () => { unsubFriends(); unsubChats(); };
  }, [user?.uid]);

  const handlePress = async (item) => {
    try {
      if (item.isDefault) {
        navigation.navigate('Chat', { friendName: item.name, friendAvatar: item.avatar, friendId: 'default_chat_app', isDefaultChat: true });
        return;
      }
      let chatId = item.id;
      let friendId = item.id;
      if (item.isFriend) {
        chatId = await createOrGetChatWithFriend(user.uid, item.id);
      } else if (item.participants) {
        friendId = item.participants.find(p => p !== user.uid);
      }
      navigation.navigate('Chat', {
        friendName: item.name || item.displayName,
        friendAvatar: item.avatar || item.profileImageUrl,
        friendId, chatId, isDefaultChat: false,
      });
    } catch {
      Alert.alert('Error', 'Failed to start chat');
    }
  };

  const handleDelete = (chat) => {
    Alert.alert(
      'Remove friend',
      `Remove ${chat.name || chat.displayName} and delete this conversation?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove', style: 'destructive',
          onPress: async () => {
            try {
              const friendId = chat.participants ? chat.participants.find(p => p !== user.uid) : chat.id;
              if (friendId) await deleteChatAndRemoveFriend(user.uid, friendId, chat.id);
            } catch {
              Alert.alert('Error', 'Failed to delete chat');
            }
          },
        },
      ]
    );
  };

  const combinedList = () => {
    const def = getDefaultChat();
    const existing = chats.map(c => ({ ...c, isExistingChat: true }));
    const noChat = friends
      .filter(f => !chats.some(c => c.participants?.includes(f.id)))
      .map(f => ({
        ...f, isFriend: true,
        name: f.displayName || f.username || 'Unknown',
        lastMessage: 'Start a conversation...',
        avatar: f.profileImageUrl,
      }));
    return [def, ...existing, ...noChat];
  };


  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Messages</Text>
        <TouchableOpacity onPress={() => setIsEditMode(!isEditMode)}>
          <Ionicons
            name={isEditMode ? 'checkmark' : 'ellipsis-horizontal'}
            size={24}
            color={isEditMode ? Colors.primary600 : Colors.textPrimary}
          />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ChatListSkeleton />
      ) : (
        <FlatList
          data={combinedList()}
          renderItem={({ item }) => (
            <ChatItem item={item} onPress={handlePress} isEditMode={isEditMode} onDelete={handleDelete} />
          )}
          keyExtractor={(item) => item.id}
          style={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="chatbubbles-outline" size={48} color={Colors.border} />
              <Text style={styles.emptyTitle}>No conversations yet</Text>
              <Text style={styles.emptySub}>Add friends to start chatting</Text>
            </View>
          }
        />
      )}

      <View style={styles.bottomNav}>
        <NavTab icon="chatbubbles-outline" iconActive="chatbubbles" label="Chats" active onPress={() => {}} />
        <NavTab icon="people-outline" iconActive="people" label="Friends" active={false} onPress={() => navigation.navigate('AddFriend')} />
        <NavTab icon="person-outline" iconActive="person" label="Profile" active={false} onPress={() => navigation.navigate('Profile')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg,
    backgroundColor: Colors.bg,
  },
  headerTitle: { fontSize: Typography.xl, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.5 },
  list: { flex: 1, backgroundColor: Colors.bg },
  chatItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  chatContent: { flex: 1 },
  chatRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 },
  chatName: { fontSize: Typography.base, fontWeight: '600', color: Colors.textPrimary, flex: 1 },
  chatTime: { fontSize: Typography.xs, color: Colors.textSub, marginLeft: Spacing.sm },
  chatSub: { fontSize: Typography.sm, color: Colors.textSecondary },
  deleteBtn: {
    padding: Spacing.sm, borderRadius: Radius.full,
    backgroundColor: '#FAECE7',
  },
  bottomNav: {
    flexDirection: 'row', backgroundColor: Colors.bg,
    borderTopWidth: 1, borderTopColor: Colors.border, paddingVertical: Spacing.sm,
  },
  navTab: { flex: 1, alignItems: 'center', paddingVertical: Spacing.sm },
  navLabel: { fontSize: Typography.xs, color: Colors.borderMid, marginTop: 3 },
  navLabelActive: { color: Colors.primary600, fontWeight: '500' },
  badge: {
    position: 'absolute', top: -4, right: -6,
    backgroundColor: Colors.danger, borderRadius: Radius.full,
    width: 16, height: 16, justifyContent: 'center', alignItems: 'center',
  },
  badgeText: { color: Colors.white, fontSize: 10, fontWeight: '700' },
  empty: { alignItems: 'center', paddingVertical: 64 },
  emptyTitle: { fontSize: Typography.md, fontWeight: '600', color: Colors.textSecondary, marginTop: Spacing.lg },
  emptySub: { fontSize: Typography.sm, color: Colors.textMuted, marginTop: Spacing.xs },
});
