import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  Image,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../contexts/AuthContext';
import { updateUserProfile, uploadImageToImgBB } from '../services/userService';

const ProfileScreen = ({ navigation }) => {
  const { user, userProfile, logout } = useAuth();

  const [editedUsername, setEditedUsername] = useState('');
  const [isUsernameChanged, setIsUsernameChanged] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Set initial username when profile loads
  useEffect(() => {
    if (userProfile) {
      setEditedUsername(userProfile.username || '');
    }
  }, [userProfile]);

  const handleUsernameChange = (text) => {
    setEditedUsername(text);
    setIsUsernameChanged(text !== userProfile.username);
  };

  const handleSaveChanges = async () => {
    if (!isUsernameChanged || !user) return;
    
    setIsSaving(true);
    try {
      await updateUserProfile(user.uid, { username: editedUsername });
      setIsUsernameChanged(false);
      Alert.alert('Success', 'Username updated successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to update username.');
      console.error('Update username error:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangeProfilePicture = async () => {
    // Request permission to access media library
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert("Permission Required", "You've refused to allow this app to access your photos!");
      return;
    }

    // Launch image picker
    const pickerResult = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5, // Compress image for faster upload
    });

    if (pickerResult.canceled) {
      return;
    }

    const imageUri = pickerResult.assets[0].uri;

    setIsUploading(true);
    try {
      const imageUrl = await uploadImageToImgBB(imageUri);
      if (imageUrl && user) {
        await updateUserProfile(user.uid, { profileImageUrl: imageUrl });
        Alert.alert('Success', 'Profile picture updated!');
      }
    } catch (error) {
      // Error is already alerted inside uploadImageToImgBB
      console.error('Change profile picture error:', error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Logout', 
          style: 'destructive',
          onPress: async () => {
            await logout();
            // App will automatically navigate due to AuthContext changes
          }
        }
      ]
    );
  };
  
  if (!userProfile) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" style={{ flex: 1 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* ... (Header and BottomNav code is the same) ... */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.profileSection}>
          <TouchableOpacity 
            style={styles.profileImageContainer}
            onPress={handleChangeProfilePicture}
            disabled={isUploading}
          >
            <Image 
              source={{ uri: userProfile.profileImageUrl || `https://via.placeholder.com/120/CCCCCC/FFFFFF?text=${userProfile.username.charAt(0).toUpperCase()}` }} 
              style={styles.profileImage}
            />
            {isUploading ? (
              <View style={styles.uploadingOverlay}>
                <ActivityIndicator color="#FFF" />
              </View>
            ) : (
              <View style={styles.editImageOverlay}>
                <Ionicons name="camera" size={24} color="#FFF" />
              </View>
            )}
          </TouchableOpacity>

          <Text style={styles.userName}>{userProfile.displayName}</Text>
          <Text style={styles.userHandle}>@{userProfile.username}</Text>
        </View>

        <View style={styles.editSection}>
          <Text style={styles.sectionLabel}>Username</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.textInput}
              value={editedUsername}
              onChangeText={handleUsernameChange}
              placeholder="Enter username"
              maxLength={30}
            />
          </View>
          <Text style={styles.helpText}>
            Your username is unique and can be used by others to find you.
          </Text>
        </View>

        <View style={styles.buttonSection}>
          <TouchableOpacity 
            style={[styles.saveButton, (!isUsernameChanged || isSaving) && styles.saveButtonDisabled]}
            onPress={handleSaveChanges}
            disabled={!isUsernameChanged || isSaving}
          >
            {isSaving ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.saveButtonText}>Save Changes</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.logoutButton}
            onPress={handleLogout}
          >
            <Text style={styles.logoutButtonText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* ... (Bottom Navigation remains the same) ... */}
       <View style={styles.bottomNav}>
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => navigation.navigate('ChatList')}
        >
          <Ionicons name="chatbubble-outline" size={24} color="#999" />
          <Text style={styles.navText}>Chats</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => navigation.navigate('AddFriend')}
        >
          <Ionicons name="people-outline" size={24} color="#999" />
          <Text style={styles.navText}>Friends</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.navItem, styles.navItemActive]}
          onPress={() => {}}
        >
          <Ionicons name="person" size={24} color="#000" />
          <Text style={[styles.navText, styles.navTextActive]}>Profile</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

// ... Styles (add uploadingOverlay style)
const styles = StyleSheet.create({
  // ... (all previous styles are the same)
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
   header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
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
  content: {
    flex: 1,
  },
  profileSection: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F0F0F0',
  },
  editImageOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFF',
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userName: {
    fontSize: 24,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  userHandle: {
    fontSize: 16,
    color: '#666',
  },
  editSection: {
    paddingHorizontal: 16,
    marginBottom: 32,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
    marginBottom: 8,
  },
  inputContainer: {
    backgroundColor: '#F8F8F8',
    borderRadius: 8,
    marginBottom: 12,
  },
  textInput: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#000',
  },
  helpText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  buttonSection: {
    paddingHorizontal: 16,
    marginBottom: 32,
  },
  saveButton: {
    backgroundColor: '#000',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  saveButtonDisabled: {
    backgroundColor: '#E5E5E5',
  },
  saveButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  logoutButton: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  logoutButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '500',
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    paddingVertical: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  navItemActive: {},
  navText: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  navTextActive: {
    color: '#000',
    fontWeight: '500',
  },
});

export default ProfileScreen;
