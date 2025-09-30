import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  FlatList,
  Image,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { 
  searchUsersByUsername, 
  sendFriendRequest, 
  listenToSentFriendRequests,
  listenToReceivedFriendRequests,
  acceptFriendRequest,
  cancelFriendRequest,
  rejectFriendRequest,
  checkFriendship,
  checkFriendRequest,
  getUserInfo
} from '../services/chatService';

const AddFriendScreen = ({ navigation }) => {
  const { user, userProfile } = useAuth();
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [sentRequests, setSentRequests] = useState([]); // คำขอที่ส่งไปแล้ว
  const [receivedRequests, setReceivedRequests] = useState([]); // คำขอที่ได้รับมา
  const [suggestedFriends, setSuggestedFriends] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('search'); // 'search', 'sent', 'received'

  // Load sent friend requests
  useEffect(() => {
    if (!user?.uid) return;

    const unsubscribeSent = listenToSentFriendRequests(user.uid, async (requests) => {
      // Get user info for each request
      const requestsWithUserInfo = await Promise.all(
        requests.map(async (request) => {
          const userInfo = await getUserInfo(request.toUserId);
          return {
            ...request,
            userInfo
          };
        })
      );
      setSentRequests(requestsWithUserInfo);
    });

    return () => {
      if (unsubscribeSent) unsubscribeSent();
    };
  }, [user?.uid]);

  // Load received friend requests
  useEffect(() => {
    if (!user?.uid) return;

    const unsubscribeReceived = listenToReceivedFriendRequests(user.uid, async (requests) => {
      // Get user info for each request
      const requestsWithUserInfo = await Promise.all(
        requests.map(async (request) => {
          const userInfo = await getUserInfo(request.fromUserId);
          return {
            ...request,
            userInfo
          };
        })
      );
      setReceivedRequests(requestsWithUserInfo);
    });

    return () => {
      if (unsubscribeReceived) unsubscribeReceived();
    };
  }, [user?.uid]);

  const handleAcceptFriend = async (request) => {
    try {
      setLoading(true);
      await acceptFriendRequest(request.id, request.fromUserId, user.uid);
      Alert.alert('Success', 'Friend request accepted!');
    } catch (error) {
      Alert.alert('Error', 'Failed to accept friend request');
      console.error('Accept friend error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRejectFriend = async (request) => {
    try {
      setLoading(true);
      await rejectFriendRequest(request.id);
      Alert.alert('Success', 'Friend request rejected');
    } catch (error) {
      Alert.alert('Error', 'Failed to reject friend request');
      console.error('Reject friend error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRequest = async (request) => {
    try {
      setLoading(true);
      await cancelFriendRequest(request.id);
      Alert.alert('Success', 'Friend request cancelled');
    } catch (error) {
      Alert.alert('Error', 'Failed to cancel friend request');
      console.error('Cancel request error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddFriend = async (friendId) => {
    setSuggestedFriends(prev => prev.filter(friend => friend.id !== friendId));
  };

  // ฟังก์ชันสำหรับค้นหาเมื่อพิมพ์
  const handleSearch = async (text) => {
    setSearchText(text);
    if (text.trim().length > 2) {
      try {
        const results = await searchUsersByUsername(text.trim(), user.uid);
        setSearchResults(results);
      } catch (error) {
        console.error('Search error:', error);
        setSearchResults([]);
      }
    } else {
      setSearchResults([]);
    }
  };

  const handleAddSearchResult = async (targetUser) => {
    try {
      setLoading(true);
      
      // Check if already friends
      const areFriends = await checkFriendship(user.uid, targetUser.uid);
      if (areFriends) {
        Alert.alert('Already Friends', 'You are already friends with this user');
        return;
      }

      // Check if friend request already exists
      const requestCheck = await checkFriendRequest(user.uid, targetUser.uid);
      if (requestCheck.exists) {
        if (requestCheck.status === 'pending') {
          Alert.alert('Request Sent', 'Friend request already sent');
        } else if (requestCheck.status === 'accepted') {
          Alert.alert('Already Friends', 'You are already friends with this user');
        }
        return;
      }

      // Send friend request
      await sendFriendRequest(user.uid, targetUser.uid);
      Alert.alert('Request Sent', `Friend request sent to ${targetUser.displayName || targetUser.username}`);
      
      // Remove from search results
      setSearchResults(prev => prev.filter(result => result.id !== targetUser.id));
      
    } catch (error) {
      Alert.alert('Error', 'Failed to send friend request');
      console.error('Add friend error:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderSentRequest = ({ item }) => (
    <View style={styles.friendItem}>
      <Image 
        source={{ 
          uri: item.userInfo?.profileImageUrl || `https://via.placeholder.com/50/CCCCCC/FFFFFF?text=${item.userInfo?.username?.charAt(0).toUpperCase() || 'U'}` 
        }} 
        style={styles.avatar} 
      />
      
      <View style={styles.friendInfo}>
        <Text style={styles.friendName}>{item.userInfo?.displayName || item.userInfo?.username || 'Unknown User'}</Text>
        <Text style={styles.friendUsername}>@{item.userInfo?.username || 'unknown'}</Text>
        <Text style={styles.requestTime}>Sent {formatRequestTime(item.createdAt)}</Text>
      </View>
      
      <TouchableOpacity 
        style={styles.cancelButton}
        onPress={() => handleCancelRequest(item)}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#FF3B30" />
        ) : (
          <Text style={styles.cancelButtonText}>Cancel</Text>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderReceivedRequest = ({ item }) => (
    <View style={styles.friendItem}>
      <Image 
        source={{ 
          uri: item.userInfo?.profileImageUrl || `https://via.placeholder.com/50/CCCCCC/FFFFFF?text=${item.userInfo?.username?.charAt(0).toUpperCase() || 'U'}` 
        }} 
        style={styles.avatar} 
      />
      
      <View style={styles.friendInfo}>
        <Text style={styles.friendName}>{item.userInfo?.displayName || item.userInfo?.username || 'Unknown User'}</Text>
        <Text style={styles.friendUsername}>@{item.userInfo?.username || 'unknown'}</Text>
        <Text style={styles.requestTime}>Received {formatRequestTime(item.createdAt)}</Text>
      </View>
      
      <View style={styles.requestButtons}>
        <TouchableOpacity 
          style={styles.rejectButton}
          onPress={() => handleRejectFriend(item)}
          disabled={loading}
        >
          <Text style={styles.rejectButtonText}>Reject</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.acceptButton}
          onPress={() => handleAcceptFriend(item)}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={styles.acceptButtonText}>Accept</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderSearchResult = ({ item }) => (
    <View style={styles.friendItem}>
      <Image 
        source={{ 
          uri: item.profileImageUrl || `https://via.placeholder.com/50/CCCCCC/FFFFFF?text=${item.username.charAt(0).toUpperCase()}` 
        }} 
        style={styles.avatar} 
      />
      
      <View style={styles.friendInfo}>
        <Text style={styles.friendName}>{item.displayName || item.username}</Text>
        <Text style={styles.friendUsername}>@{item.username}</Text>
      </View>
      
      <TouchableOpacity 
        style={styles.addButton}
        onPress={() => handleAddSearchResult(item)}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#000" />
        ) : (
          <Text style={styles.addButtonText}>Add</Text>
        )}
      </TouchableOpacity>
    </View>
  );

  const formatRequestTime = (timestamp) => {
    if (!timestamp) return '';
    
    const now = new Date();
    const requestDate = new Date(timestamp);
    const diffInMinutes = Math.floor((now - requestDate) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => navigation.goBack()}
          style={styles.closeButton}
        >
          <Ionicons name="close" size={24} color="#000" />
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>Add Friends</Text>
        
        <View style={styles.headerRight} />
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'search' && styles.activeTab]}
          onPress={() => setActiveTab('search')}
        >
          <Text style={[styles.tabText, activeTab === 'search' && styles.activeTabText]}>Search</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'sent' && styles.activeTab]}
          onPress={() => setActiveTab('sent')}
        >
          <Text style={[styles.tabText, activeTab === 'sent' && styles.activeTabText]}>
            Sent ({sentRequests.length})
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'received' && styles.activeTab]}
          onPress={() => setActiveTab('received')}
        >
          <Text style={[styles.tabText, activeTab === 'received' && styles.activeTabText]}>
            Received ({receivedRequests.length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Search Tab */}
        {activeTab === 'search' && (
          <>
            {/* Search Input */}
            <View style={styles.searchContainer}>
              <View style={styles.searchInputContainer}>
                <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Find friends by username"
                  placeholderTextColor="#999"
                  value={searchText}
                  onChangeText={handleSearch}
                />
              </View>
            </View>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Search Results</Text>
                <FlatList
                  data={searchResults}
                  renderItem={renderSearchResult}
                  keyExtractor={(item) => item.id}
                  scrollEnabled={false}
                />
              </View>
            )}
          </>
        )}

        {/* Sent Requests Tab */}
        {activeTab === 'sent' && (
          <View style={styles.section}>
            {sentRequests.length > 0 ? (
              <>
                <Text style={styles.sectionTitle}>Sent Requests</Text>
                <FlatList
                  data={sentRequests}
                  renderItem={renderSentRequest}
                  keyExtractor={(item) => item.id}
                  scrollEnabled={false}
                />
              </>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="send-outline" size={48} color="#CCC" />
                <Text style={styles.emptyStateText}>No sent requests</Text>
                <Text style={styles.emptyStateSubtext}>Search for friends to send requests</Text>
              </View>
            )}
          </View>
        )}

        {/* Received Requests Tab */}
        {activeTab === 'received' && (
          <View style={styles.section}>
            {receivedRequests.length > 0 ? (
              <>
                <Text style={styles.sectionTitle}>Friend Requests</Text>
                <FlatList
                  data={receivedRequests}
                  renderItem={renderReceivedRequest}
                  keyExtractor={(item) => item.id}
                  scrollEnabled={false}
                />
              </>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="person-add-outline" size={48} color="#CCC" />
                <Text style={styles.emptyStateText}>No friend requests</Text>
                <Text style={styles.emptyStateSubtext}>You'll see friend requests here</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  
  // Header Styles
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  closeButton: {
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
  
  // Tab Styles
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F8F8F8',
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 8,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
  },
  activeTab: {
    backgroundColor: '#FFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  activeTabText: {
    color: '#000',
    fontWeight: '600',
  },
  
  // Content
  content: {
    flex: 1,
  },
  
  // Search Styles
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F0F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#000',
  },
  
  // Section Styles
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  
  // Friend Item Styles
  friendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFF',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  friendInfo: {
    flex: 1,
  },
  friendName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
    marginBottom: 2,
  },
  friendUsername: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  requestTime: {
    fontSize: 12,
    color: '#999',
  },
  
  // Button Styles
  addButton: {
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 6,
  },
  addButtonText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '500',
  },
  acceptButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  acceptButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '500',
  },
  rejectButton: {
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    marginRight: 8,
  },
  rejectButtonText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '500',
  },
  cancelButton: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  cancelButtonText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '500',
  },
  requestButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  
  // Empty State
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

export default AddFriendScreen;
