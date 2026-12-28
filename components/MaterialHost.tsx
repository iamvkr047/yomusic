import { Host, type HostProps } from '@expo/ui/jetpack-compose';

import { useThemeStore } from '@/zustand/themeStore';

export const THEME_SEED_COLOR = '#8E24AA';

export function MaterialHost({
  seedColor = THEME_SEED_COLOR,
  colorScheme,
  ...props
}: HostProps) {
  const storeColorScheme = useThemeStore((state) => state.colorScheme);

  return (
    <Host
      seedColor={seedColor}
      colorScheme={colorScheme ?? storeColorScheme}
      {...props}
    />
  );
}
