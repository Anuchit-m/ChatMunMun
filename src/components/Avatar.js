import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { Colors } from '../constants/theme';

const Avatar = ({ imageUrl, source, name, size = 50, containerStyle, textStyle }) => {
  const getInitials = (fullName) => {
    if (typeof fullName !== 'string' || !fullName) {
      return '?';
    }
    const parts = fullName.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return fullName.substring(0, 2).toUpperCase();
  };

  const getAvatarColor = (fullName) => {
    if (typeof fullName !== 'string' || !fullName) {
      return Colors.muted;
    }
    const colors = [Colors.primary400, Colors.primary600, Colors.primary800, Colors.warning, Colors.danger];
    const index = fullName.length % colors.length;
    return colors[index];
  };

  const isValidRemoteImage = imageUrl && typeof imageUrl === 'string' && imageUrl.startsWith('http');
  const hasImage = !!source || isValidRemoteImage;

  const imageSource = source || { uri: imageUrl };

  const containerDynamicStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: hasImage ? Colors.surface : getAvatarColor(name),
  };

  const textDynamicStyle = {
    fontSize: size * 0.4,
  };

  return (
    <View style={[styles.container, containerDynamicStyle, containerStyle]}>
      {hasImage ? (
        <Image 
          source={imageSource} 
          style={[styles.image, { width: size, height: size, borderRadius: size / 2 }]} 
        />
      ) : (
        <Text style={[styles.text, textDynamicStyle, textStyle]}>
          {getInitials(name)}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  image: {
    resizeMode: 'cover',
  },
  text: {
    color: Colors.white,
    fontWeight: 'bold',
  },
});

export default Avatar;
