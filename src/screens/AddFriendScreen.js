import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
  TextInput, FlatList, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import Avatar from '../components/Avatar';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { searchUsersByUsername, getUserInfo } from '../services/userService';
import {
  sendFriendRequest, listenToSentFriendRequests,
  listenToReceivedFriendRequests, acceptFriendRequest, cancelFriendRequest,
  rejectFriendRequest, checkFriendship, checkFriendRequest,
} from '../services/friendService';
import { Colors, Typography, Radius, Spacing } from '../constants/theme';
const UserRow = ({ item, action }) => {
  const name = item.userInfo?.displayName || item.userInfo?.username || item.displayName || item.username || 'Unknown';
  const handle = item.userInfo?.username || item.username || '';
  const uri = item.userInfo?.profileImageUrl || item.profileImageUrl;

  return (
    <View style={styles.row}>
      <Avatar 
        name={name}
        imageUrl={uri}
        size={50}
        containerStyle={{ marginRight: Spacing.md }}
      />
      <View style={styles.rowInfo}>
        <Text style={styles.rowName}>{name}</Text>
        {handle ? <Text style={styles.rowHandle}>@{handle}</Text> : null}
      </View>
      {action}
    </View>
  );
};

const formatTime = (ts) => {
  if (!ts) return '';
  const d = Math.floor((Date.now() - new Date(ts)) / 60000);
  if (d < 1) return 'just now';
  if (d < 60) return `${d}m ago`;
  if (d < 1440) return `${Math.floor(d / 60)}h ago`;
  return `${Math.floor(d / 1440)}d ago`;
};

const AddFriendScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('search');

  useEffect(() => {
    if (!user?.uid) return;
    const unsubSent = listenToSentFriendRequests(user.uid, async (reqs) => {
      const enriched = await Promise.all(reqs.map(async r => ({ ...r, userInfo: await getUserInfo(r.toUserId) })));
      setSentRequests(enriched);
    });
    const unsubReceived = listenToReceivedFriendRequests(user.uid, async (reqs) => {
      const enriched = await Promise.all(reqs.map(async r => ({ ...r, userInfo: await getUserInfo(r.fromUserId) })));
      setReceivedRequests(enriched);
    });
    return () => { unsubSent(); unsubReceived(); };
  }, [user?.uid]);

  const handleSearch = async (text) => {
    setSearchText(text);
    if (text.trim().length > 2) {
      const results = await searchUsersByUsername(text.trim(), user.uid);
      setSearchResults(results);
    } else {
      setSearchResults([]);
    }
  };

  const handleAdd = async (targetUser) => {
    try {
      setLoading(true);
      const areFriends = await checkFriendship(user.uid, targetUser.uid);
      if (areFriends) { Alert.alert('Already friends', 'You are already friends.'); return; }
      const reqCheck = await checkFriendRequest(user.uid, targetUser.uid);
      if (reqCheck.exists && reqCheck.status === 'pending') { Alert.alert('Already sent', 'Request already sent.'); return; }
      await sendFriendRequest(user.uid, targetUser.uid);
      Alert.alert('Sent!', `Friend request sent to ${targetUser.displayName || targetUser.username}`);
      setSearchResults(prev => prev.filter(r => r.id !== targetUser.id));
    } catch {
      Alert.alert('Error', 'Failed to send request');
    } finally { setLoading(false); }
  };

  const tabs = [
    { id: 'search', label: 'Search' },
    { id: 'received', label: `Requests${receivedRequests.length ? ` (${receivedRequests.length})` : ''}` },
    { id: 'sent', label: `Sent${sentRequests.length ? ` (${sentRequests.length})` : ''}` },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add friends</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.tabs}>
        {tabs.map(tab => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tab, activeTab === tab.id && styles.tabActive]}
            onPress={() => setActiveTab(tab.id)}
          >
            <Text style={[styles.tabText, activeTab === tab.id && styles.tabTextActive]}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'search' && (
          <>
            <View style={styles.searchWrap}>
              <Ionicons name="search" size={18} color={Colors.textMuted} style={{ marginRight: Spacing.sm }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by username..."
                placeholderTextColor={Colors.textMuted}
                value={searchText}
                onChangeText={handleSearch}
              />
            </View>
            {searchResults.map(item => (
              <UserRow
                key={item.id}
                item={item}
                action={
                  <TouchableOpacity style={styles.addBtn} onPress={() => handleAdd(item)} disabled={loading}>
                    <Text style={styles.addBtnText}>Add</Text>
                  </TouchableOpacity>
                }
              />
            ))}
            {searchText.length > 2 && searchResults.length === 0 && (
              <Text style={styles.emptyText}>No users found</Text>
            )}
          </>
        )}

        {activeTab === 'received' && (
          receivedRequests.length === 0
            ? <View style={styles.emptyState}>
                <Ionicons name="person-add-outline" size={48} color={Colors.border} />
                <Text style={styles.emptyTitle}>No requests yet</Text>
              </View>
            : receivedRequests.map(item => (
                <UserRow
                  key={item.id}
                  item={item}
                  action={
                    <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
                      <TouchableOpacity style={styles.rejectBtn} onPress={async () => { await rejectFriendRequest(item.id); }}>
                        <Text style={styles.rejectBtnText}>Ignore</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.acceptBtn} onPress={async () => { await acceptFriendRequest(item.id, item.fromUserId, user.uid); }}>
                        <Text style={styles.acceptBtnText}>Accept</Text>
                      </TouchableOpacity>
                    </View>
                  }
                />
              ))
        )}

        {activeTab === 'sent' && (
          sentRequests.length === 0
            ? <View style={styles.emptyState}>
                <Ionicons name="send-outline" size={48} color={Colors.border} />
                <Text style={styles.emptyTitle}>No sent requests</Text>
              </View>
            : sentRequests.map(item => (
                <UserRow
                  key={item.id}
                  item={item}
                  action={
                    <TouchableOpacity style={styles.cancelBtn} onPress={async () => { await cancelFriendRequest(item.id); }}>
                      <Text style={styles.cancelBtnText}>Cancel</Text>
                    </TouchableOpacity>
                  }
                />
              ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  closeBtn: { padding: Spacing.xs },
  headerTitle: { fontSize: Typography.lg, fontWeight: '600', color: Colors.textPrimary },
  tabs: {
    flexDirection: 'row', backgroundColor: Colors.surface,
    marginHorizontal: Spacing.xl, marginVertical: Spacing.md,
    borderRadius: Radius.md, padding: 4, borderWidth: 1, borderColor: Colors.border,
  },
  tab: { flex: 1, paddingVertical: Spacing.sm, alignItems: 'center', borderRadius: Radius.sm },
  tabActive: { backgroundColor: Colors.bg },
  tabText: { fontSize: Typography.sm, color: Colors.textMuted, fontWeight: '500' },
  tabTextActive: { color: Colors.textPrimary, fontWeight: '600' },
  content: { flex: 1 },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: Spacing.xl, marginBottom: Spacing.sm,
    backgroundColor: Colors.surface, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
    borderWidth: 1, borderColor: Colors.border,
  },
  searchInput: { flex: 1, fontSize: Typography.base, color: Colors.textPrimary },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.lg },
  rowInfo: { flex: 1, marginRight: Spacing.md },
  rowName: { fontSize: Typography.md, fontWeight: '600', color: Colors.textPrimary },
  rowHandle: { fontSize: Typography.sm, color: Colors.textMuted, marginTop: 2 },
  addBtn: {
    backgroundColor: Colors.primary400, paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm, borderRadius: Radius.full,
  },
  addBtnText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textPrimary },
  acceptBtn: {
    backgroundColor: Colors.primary400, paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm, borderRadius: Radius.full,
  },
  acceptBtnText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textPrimary },
  rejectBtn: {
    backgroundColor: Colors.surface, paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm, borderRadius: Radius.full,
    borderWidth: 1, borderColor: Colors.border,
  },
  rejectBtnText: { fontSize: Typography.sm, color: Colors.textSecondary },
  cancelBtn: {
    backgroundColor: Colors.surface, paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm, borderRadius: Radius.full,
    borderWidth: 1, borderColor: Colors.border,
  },
  cancelBtnText: { fontSize: Typography.sm, color: Colors.danger },
  emptyState: { alignItems: 'center', paddingVertical: 64 },
  emptyTitle: { fontSize: Typography.base, color: Colors.textMuted, marginTop: Spacing.lg },
  emptyText: { textAlign: 'center', color: Colors.textMuted, paddingVertical: Spacing.xxl, fontSize: Typography.sm },
});

export default AddFriendScreen;
