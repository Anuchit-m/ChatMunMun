import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { getDefaultChat } from '../services/defaultChatService';
import { 
  listenToUserFriends, 
  createOrGetChatWithFriend,
  getChatWithFriend,
  listenToUserChats,
  formatMessageTime,
  deleteChatAndRemoveFriend // เพิ่มฟังก์ชันใหม่
} from '../services/chatService';

const ChatItem = ({ item, onPress, isEditMode, onDelete }) => {
  const getInitials = (name) => {
    if (typeof name !== 'string' || !name) {
      return '?';
    }
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  const getAvatarColor = (name) => {
    if (typeof name !== 'string' || !name) {
      return '#cccccc';
    }
    const colors = ['#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c'];
    const index = name.length % colors.length;
    return colors[index];
  };

  const getImageSource = (item) => {
    // Handle default chat app image
    if (item.isDefault) {
      return require('../assets/chatmunmun.png');
    }
    
    const imageUrl = item.avatar || item.profileImageUrl;
    if (imageUrl && typeof imageUrl === 'string' && imageUrl.startsWith('http')) {
      return { uri: imageUrl };
    }
    return null;
  };

  const getDisplayName = (item) => {
    return item.name || item.displayName || item.username || 'Unknown User';
  };

  return (
    <TouchableOpacity 
      style={styles.chatItem} 
      onPress={() => !isEditMode && onPress(item)}
      disabled={isEditMode}
    >
      <View style={styles.avatarContainer}>
        {getImageSource(item) ? (
          <Image 
            source={getImageSource(item)} 
            style={styles.avatar}
            onError={() => {
              console.log('Failed to load avatar image');
            }}
          />
        ) : (
          <View style={[styles.avatarPlaceholder, { backgroundColor: getAvatarColor(getDisplayName(item)) }]}>
            <Text style={styles.avatarText}>{getInitials(getDisplayName(item))}</Text>
          </View>
        )}
      </View>
      
      <View style={styles.chatContent}>
        <View style={styles.chatHeader}>
          <Text style={styles.chatName}>{getDisplayName(item)}</Text>
          <Text style={styles.chatTime}>
            {item.time || (item.lastMessageTime ? formatMessageTime(item.lastMessageTime) : '')}
          </Text>
        </View>
        <Text style={styles.lastMessage} numberOfLines={1}>
          {item.lastMessage || 'Start a conversation...'}
        </Text>
      </View>

      {/* Edit Mode Actions */}
      {isEditMode && !item.isDefault && (
        <View style={styles.editActions}>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => onDelete(item)}
          >
            <Ionicons name="trash" size={18} color="#FF3B30" />
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );
};

const BottomTab = ({ icon, label, active, onPress }) => (
  <TouchableOpacity style={styles.tabItem} onPress={onPress}>
    <Ionicons 
      name={icon} 
      size={24} 
      color={active ? '#3498db' : '#95a5a6'} 
    />
    <Text style={[styles.tabLabel, { color: active ? '#3498db' : '#95a5a6' }]}>
      {label}
    </Text>
  </TouchableOpacity>
);

export default function ChatListScreen({ navigation }) {
  const { user, userProfile } = useAuth();
  const [isEditMode, setIsEditMode] = useState(false);
  const [chats, setChats] = useState([]);
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load friends and chats
  useEffect(() => {
    if (!user?.uid) return;

    console.log('Loading friends and chats for user:', user.uid);

    let unsubscribeFriends = () => {};
    let unsubscribeChats = () => {};

    // Load friends
    unsubscribeFriends = listenToUserFriends(user.uid, (friendsList) => {
      console.log('=== FRIENDS LOADED ===');
      console.log('Friends count:', friendsList.length);
      console.log('Friends data:', friendsList);
      setFriends(friendsList);
    });

    // Load existing chats
    unsubscribeChats = listenToUserChats(user.uid, (chatsList) => {
      console.log('=== CHATS LOADED ===');
      console.log('Chats count:', chatsList.length);
      console.log('Chats data:', chatsList);
      setChats(chatsList);
      setLoading(false);
    });

    return () => {
      if (unsubscribeFriends) unsubscribeFriends();
      if (unsubscribeChats) unsubscribeChats();
    };
  }, [user?.uid]);

  const handleChatPress = async (item) => {
    try {
      console.log('Starting chat with:', item);
      
      if (item.isDefault) {
        // Navigate to default chat
        navigation.navigate('Chat', {
          friendName: item.name,
          friendAvatar: item.avatar,
          friendId: 'default_chat_app',
          isDefaultChat: true
        });
        return;
      }

      // For regular chats, use the existing chat ID
      let chatId = item.id;
      let friendId = item.id;
      
      // If it's a friend without existing chat, create new chat
      if (item.isFriend) {
        friendId = item.id;
        chatId = await createOrGetChatWithFriend(user.uid, friendId);
      } else if (item.participants) {
        // If it's an existing chat, find the other participant
        friendId = item.participants.find(p => p !== user.uid);
      }

      console.log('Navigating to chat - ChatID:', chatId, 'FriendID:', friendId);

      // Navigate to chat
      navigation.navigate('Chat', {
        friendName: item.name || item.displayName,
        friendAvatar: item.avatar || item.profileImageUrl,
        friendId: friendId,
        chatId: chatId,
        isDefaultChat: false
      });
    } catch (error) {
      console.error('Error starting chat:', error);
      Alert.alert('Error', 'Failed to start chat');
    }
  };

  const handleEditPress = () => {
    setIsEditMode(!isEditMode);
  };

  const handleDeleteChat = async (chat) => {
    // Prevent deleting default chat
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
              
              // Get the friend's ID
              let friendId = chat.id;
              if (chat.participants) {
                // If it's an existing chat, find the other participant
                friendId = chat.participants.find(p => p !== user.uid);
              }
              
              if (friendId) {
                // Delete chat and remove friend
                await deleteChatAndRemoveFriend(user.uid, friendId, chat.id);
                Alert.alert('Success', 'Chat deleted and friend removed');
              } else {
                Alert.alert('Error', 'Could not identify friend to remove');
              }
            } catch (error) {
              console.error('Delete chat error:', error);
              Alert.alert('Error', 'Failed to delete chat');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const renderChatItem = ({ item }) => (
    <ChatItem 
      item={item} 
      onPress={handleChatPress}
      isEditMode={isEditMode}
      onDelete={handleDeleteChat}
    />
  );

  // Combine default chat, existing chats, and friends without chats
  const getCombinedList = () => {
    const defaultChat = getDefaultChat();
    const existingChats = (chats || []).map(chat => ({ ...chat, isExistingChat: true }));
    
    // Get friends who don't have existing chats
    const friendsWithoutChats = (friends || []).filter(friend => 
      !(chats || []).some(chat => 
        chat.participants && chat.participants.includes(friend.id)
      )
    ).map(friend => ({ 
      ...friend, 
      isFriend: true,
      name: friend.displayName || friend.username || 'Unknown User',
      lastMessage: 'Start a conversation...',
      time: '',
      // Add proper avatar handling
      avatar: friend.profileImageUrl,
      profileImageUrl: friend.profileImageUrl
    }));

    console.log('=== COMBINED LIST ===');
    console.log('Default chat:', defaultChat);
    console.log('Existing chats:', existingChats.length);
    console.log('Friends without chats:', friendsWithoutChats.length);
    console.log('Total friends:', (friends || []).length);
    console.log('Final list:', [defaultChat, ...existingChats, ...friendsWithoutChats]);

    return [defaultChat, ...existingChats, ...friendsWithoutChats];
  };

  // เพิ่ม refresh function
  const refreshData = () => {
    console.log('Refreshing data...');
    setLoading(true);
    // The useEffect will automatically reload when loading state changes
    setTimeout(() => setLoading(false), 1000);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3498db" />
          <Text style={styles.loadingText}>Loading chats...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Chats</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={refreshData} style={styles.refreshButton}>
            <Ionicons name="refresh" size={24} color="#2c3e50" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleEditPress}>
            <Ionicons 
              name={isEditMode ? "checkmark" : "pencil-outline"} 
              size={24} 
              color={isEditMode ? "#007AFF" : "#2c3e50"} 
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Chat List */}
      <FlatList
        data={getCombinedList()}
        renderItem={renderChatItem}
        keyExtractor={(item) => item.id}
        style={styles.chatList}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="chatbubbles-outline" size={48} color="#CCC" />
            <Text style={styles.emptyStateText}>No chats yet</Text>
            <Text style={styles.emptyStateSubtext}>Add friends to start chatting</Text>
            <TouchableOpacity 
              style={styles.refreshButton}
              onPress={refreshData}
            >
              <Text style={styles.refreshButtonText}>Refresh</Text>
            </TouchableOpacity>
          </View>
        }
        refreshing={loading}
        onRefresh={refreshData}
      />

      {/* Bottom Navigation */}
      <View style={styles.bottomNavigation}>
        <BottomTab 
          icon="chatbubbles" 
          label="Chats" 
          active={true}
          onPress={() => {}}
        />
        <BottomTab 
          icon="people-outline" 
          label="Friends" 
          active={false}
          onPress={() => navigation.navigate('AddFriend')}
        />
        <BottomTab 
          icon="person-outline" 
          label="Profile" 
          active={false}
          onPress={() => navigation.navigate('Profile')}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  refreshButton: {
    marginRight: 15,
  },
  refreshButtonText: {
    fontSize: 14,
    color: '#2c3e50',
  },
  chatList: {
    flex: 1,
    backgroundColor: '#fff',
  },
  chatItem: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f8f9fa',
  },
  avatarContainer: {
    marginRight: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  chatContent: {
    flex: 1,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  chatName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  chatTime: {
    fontSize: 12,
    color: '#95a5a6',
  },
  lastMessage: {
    fontSize: 14,
    color: '#7f8c8d',
    lineHeight: 18,
  },
  bottomNavigation: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#ecf0f1',
    paddingVertical: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  tabLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  editActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  deleteButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#FFE4E1',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 32,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
});
