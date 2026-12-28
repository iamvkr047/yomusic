import { requireNativeView } from 'expo';
import * as React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { YoPlayerViewProps } from './YoPlayerView.types';

const NativeView: React.ComponentType<YoPlayerViewProps> | null =
  Platform.OS === 'android' ? requireNativeView('YoPlayerView') : null;

export default function YoPlayerView(props: YoPlayerViewProps) {
  if (!NativeView) {
    return (
      <View style={[styles.fallback, props.style]}>
        <Text style={styles.fallbackText}>
          YoPlayerView is Android-only
        </Text>
      </View>
    );
  }

  return <NativeView {...props} />;
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111',
  },
  fallbackText: {
    color: '#fff',
    fontSize: 14,
  },
});
