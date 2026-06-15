import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
  ScrollView, Alert,
} from 'react-native';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import Input from '../components/Input';
import LoadingSpinner from '../components/LoadingSpinner';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../contexts/AuthContext';
import { updateUserProfile, uploadImageToImgBB } from '../services/userService';
import { Colors, Typography, Radius, Spacing } from '../constants/theme';

const ProfileScreen = ({ navigation }) => {
  const { user, userProfile, logout } = useAuth();
  const [editedUsername, setEditedUsername] = useState('');
  const [isUsernameChanged, setIsUsernameChanged] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (userProfile) setEditedUsername(userProfile.username || '');
  }, [userProfile]);

  const handleUsernameChange = (text) => {
    setEditedUsername(text);
    setIsUsernameChanged(text !== userProfile?.username);
  };

  const handleSave = async () => {
    if (!isUsernameChanged || !user) return;
    setIsSaving(true);
    try {
      await updateUserProfile(user.uid, { username: editedUsername });
      setIsUsernameChanged(false);
      Alert.alert('Saved', 'Username updated!');
    } catch {
      Alert.alert('Error', 'Failed to update username.');
    } finally { setIsSaving(false); }
  };

  const handleChangePhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert('Permission required', 'Allow access to photos to change your picture.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true, aspect: [1, 1], quality: 0.5,
    });
    if (result.canceled) return;
    setIsUploading(true);
    try {
      const url = await uploadImageToImgBB(result.assets[0].uri);
      if (url && user) {
        await updateUserProfile(user.uid, { profileImageUrl: url });
        Alert.alert('Updated', 'Profile picture changed!');
      }
    } catch { } finally { setIsUploading(false); }
  };

  const handleLogout = () => {
    Alert.alert('Log out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: logout },
    ]);
  };

  if (!userProfile) {
    return (
      <SafeAreaView style={styles.container}>
        <LoadingSpinner fullScreen color={Colors.primary400} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.profileSection}>
          <TouchableOpacity style={styles.photoWrap} onPress={handleChangePhoto} disabled={isUploading}>
            <Avatar 
              imageUrl={userProfile.profileImageUrl}
              name={userProfile.username}
              size={100}
            />
            <View style={styles.cameraBtn}>
              {isUploading
                ? <LoadingSpinner size="small" color={Colors.textPrimary} />
                : <Ionicons name="camera" size={16} color={Colors.textPrimary} />
              }
            </View>
          </TouchableOpacity>
          <Text style={styles.displayName}>{userProfile.displayName}</Text>
          <Text style={styles.handle}>@{userProfile.username}</Text>
        </View>

        <View style={styles.section}>
          <Input
            label="Username"
            value={editedUsername}
            onChangeText={handleUsernameChange}
            placeholder="Enter username"
            maxLength={30}
            containerStyle={{ marginBottom: 0 }}
          />
          <Text style={styles.hint}>Others can find you by searching your username.</Text>
        </View>

        <View style={styles.section}>
          <Button
            title="Save changes"
            onPress={handleSave}
            disabled={!isUsernameChanged || isSaving}
            loading={isSaving}
            style={{ marginBottom: Spacing.lg }}
          />

          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutBtnText}>Log out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <View style={styles.bottomNav}>
        {[
          { icon: 'chatbubbles-outline', label: 'Chats', screen: 'ChatList' },
          { icon: 'people-outline', label: 'Friends', screen: 'AddFriend' },
          { icon: 'person', label: 'Profile', screen: null, active: true },
        ].map((tab) => (
          <TouchableOpacity key={tab.label} style={styles.navTab} onPress={() => tab.screen && navigation.navigate(tab.screen)}>
            <Ionicons name={tab.icon} size={24} color={tab.active ? Colors.primary600 : Colors.borderMid} />
            <Text style={[styles.navLabel, tab.active && styles.navLabelActive]}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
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
  backBtn: { padding: Spacing.xs },
  headerTitle: { fontSize: Typography.lg, fontWeight: '600', color: Colors.textPrimary },
  content: { flex: 1 },
  profileSection: { alignItems: 'center', paddingVertical: Spacing.xxl },
  photoWrap: { position: 'relative', marginBottom: Spacing.lg },
  photo: { width: 100, height: 100, borderRadius: 50 },
  photoFallback: {
    backgroundColor: Colors.primary100, justifyContent: 'center', alignItems: 'center',
  },
  photoInitial: { fontSize: 36, fontWeight: '700', color: Colors.primary800 },
  cameraBtn: {
    position: 'absolute', bottom: 2, right: 2,
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: Colors.primary400, borderWidth: 2, borderColor: Colors.bg,
    justifyContent: 'center', alignItems: 'center',
  },
  displayName: { fontSize: Typography.xl, fontWeight: '700', color: Colors.textPrimary, marginBottom: 4 },
  handle: { fontSize: Typography.base, color: Colors.textMuted },
  section: { paddingHorizontal: Spacing.xl, marginBottom: Spacing.xxl },
  sectionLabel: { fontSize: Typography.sm, fontWeight: '500', color: Colors.textSecondary, marginBottom: Spacing.sm },
  input: {
    backgroundColor: Colors.surface, paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md, borderRadius: Radius.md,
    fontSize: Typography.md, color: Colors.textPrimary,
    borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.sm,
  },
  hint: { fontSize: Typography.sm, color: Colors.textMuted, lineHeight: 18 },
  saveBtn: {
    backgroundColor: Colors.primary400, borderRadius: Radius.lg,
    paddingVertical: Spacing.lg, alignItems: 'center', marginBottom: Spacing.lg,
  },
  saveBtnDisabled: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  saveBtnText: { color: Colors.textPrimary, fontSize: Typography.md, fontWeight: '600' },
  logoutBtn: { alignItems: 'center', paddingVertical: Spacing.lg },
  logoutBtnText: { color: Colors.danger, fontSize: Typography.base, fontWeight: '500' },
  bottomNav: {
    flexDirection: 'row', backgroundColor: Colors.bg,
    borderTopWidth: 1, borderTopColor: Colors.border, paddingVertical: Spacing.sm,
  },
  navTab: { flex: 1, alignItems: 'center', paddingVertical: Spacing.sm },
  navLabel: { fontSize: Typography.xs, color: Colors.borderMid, marginTop: 3 },
  navLabelActive: { color: Colors.primary600, fontWeight: '500' },
});

export default ProfileScreen;
