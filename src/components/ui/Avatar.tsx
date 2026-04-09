import React from 'react';
import { Image, View, Text, StyleSheet } from 'react-native';
import { Colors, FontWeight } from '../../lib/constants';

type AvatarStyle = 'notionists' | 'adventurer' | 'avataaars';

function getDiceBearUrl(style: AvatarStyle, seed: string, size = 80) {
  return `https://api.dicebear.com/9.x/${style}/png?seed=${encodeURIComponent(seed)}&size=${size}`;
}

interface AvatarProps {
  name: string;
  size?: number;
  style?: AvatarStyle;
}

export function Avatar({ name, size = 44, style = 'notionists' }: AvatarProps) {
  const uri = getDiceBearUrl(style, name || 'driver', size * 2);
  const fallbackLetter = (name || 'D')[0].toUpperCase();

  const [failed, setFailed] = React.useState(false);

  if (failed) {
    return (
      <View style={[styles.fallback, { width: size, height: size, borderRadius: size / 2 }]}>
        <Text style={[styles.fallbackText, { fontSize: size * 0.4 }]}>{fallbackLetter}</Text>
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={[styles.image, { width: size, height: size, borderRadius: size / 2 }]}
      onError={() => setFailed(true)}
    />
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: Colors.primaryBg,
  },
  fallback: {
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackText: {
    color: Colors.white,
    fontWeight: FontWeight.bold,
  },
});
