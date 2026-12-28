import type * as React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export type OnLoadEventPayload = {
  url: string;
};

export type OnMessageEventPayload = {
  payload: string;
};

export type YoPlayerViewRef = {
  loadHtml: (html: string, baseUrl?: string) => Promise<void>;
  executeJavaScript: (script: string) => Promise<string | null>;
};

export type YoPlayerViewProps = {
  ref?: React.Ref<YoPlayerViewRef>;
  style?: StyleProp<ViewStyle>;
  html?: string;
  baseUrl?: string;
  onLoad?: (event: { nativeEvent: OnLoadEventPayload }) => void;
  onMessage?: (event: { nativeEvent: OnMessageEventPayload }) => void;
};
