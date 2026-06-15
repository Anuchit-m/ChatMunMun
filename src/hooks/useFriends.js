import { useState, useEffect } from 'react';
import { Alert } from 'react-native';
import { 
  sendFriendRequest, 
  listenToSentFriendRequests,
  listenToReceivedFriendRequests,
  acceptFriendRequest,
  cancelFriendRequest,
  rejectFriendRequest,
  checkFriendship,
  checkFriendRequest,
  listenToUserFriends
} from '../services/friendService';
import { searchUsersByUsername, getUserInfo } from '../services/userService';
import logger from '../utils/logger';

export const useFriends = (user) => {
  const [friends, setFriends] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);

  // Load friends
  useEffect(() => {
    if (!user?.uid) return;

    const unsubscribe = listenToUserFriends(user.uid, (friendsList) => {
      setFriends(friendsList);
    });

    return () => unsubscribe();
  }, [user?.uid]);

  // Load sent friend requests
  useEffect(() => {
    if (!user?.uid) return;

    const unsubscribeSent = listenToSentFriendRequests(user.uid, async (requests) => {
      const requestsWithUserInfo = await Promise.all(
        requests.map(async (request) => {
          const userInfo = await getUserInfo(request.toUserId);
          return { ...request, userInfo };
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
      const requestsWithUserInfo = await Promise.all(
        requests.map(async (request) => {
          const userInfo = await getUserInfo(request.fromUserId);
          return { ...request, userInfo };
        })
      );
      setReceivedRequests(requestsWithUserInfo);
    });

    return () => {
      if (unsubscribeReceived) unsubscribeReceived();
    };
  }, [user?.uid]);

  const handleSearch = async (text) => {
    if (text.trim().length > 2) {
      try {
        const results = await searchUsersByUsername(text.trim(), user.uid);
        setSearchResults(results);
      } catch (error) {
        logger.error('Search error:', error);
        setSearchResults([]);
      }
    } else {
      setSearchResults([]);
    }
  };

  const handleAddSearchResult = async (targetUser) => {
    try {
      setLoading(true);
      
      const areFriends = await checkFriendship(user.uid, targetUser.uid);
      if (areFriends) {
        Alert.alert('Already Friends', 'You are already friends with this user');
        return;
      }

      const requestCheck = await checkFriendRequest(user.uid, targetUser.uid);
      if (requestCheck.exists) {
        if (requestCheck.status === 'pending') {
          Alert.alert('Request Sent', 'Friend request already sent');
        } else if (requestCheck.status === 'accepted') {
          Alert.alert('Already Friends', 'You are already friends with this user');
        }
        return;
      }

      await sendFriendRequest(user.uid, targetUser.uid);
      Alert.alert('Request Sent', `Friend request sent to ${targetUser.displayName || targetUser.username}`);
      
      setSearchResults(prev => prev.filter(result => result.id !== targetUser.id));
      
    } catch (error) {
      Alert.alert('Error', 'Failed to send friend request');
      logger.error('Add friend error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptFriend = async (request) => {
    try {
      setLoading(true);
      await acceptFriendRequest(request.id, request.fromUserId, user.uid);
      Alert.alert('Success', 'Friend request accepted!');
    } catch (error) {
      Alert.alert('Error', 'Failed to accept friend request');
      logger.error('Accept friend error:', error);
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
      logger.error('Reject friend error:', error);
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
      logger.error('Cancel request error:', error);
    } finally {
      setLoading(false);
    }
  };

  return {
    friends,
    sentRequests,
    receivedRequests,
    searchResults,
    loading,
    handleSearch,
    handleAddSearchResult,
    handleAcceptFriend,
    handleRejectFriend,
    handleCancelRequest
  };
};
