import {
  AlertDialog,
  Column,
  RadioButton,
  Row,
  Spacer,
  Text,
  TextButton,
} from '@expo/ui/jetpack-compose';
import {
  clickable,
  fillMaxWidth,
  padding,
  weight,
  width,
} from '@expo/ui/jetpack-compose/modifiers';

import type { ThemeScheme } from '@/zustand/themeStore';

const THEME_OPTIONS: { label: string; value: ThemeScheme }[] = [
  { label: 'Light Theme', value: 'light' },
  { label: 'Dark Theme', value: 'dark' },
];

export interface ThemePickerDialogProps {
  visible: boolean;
  selectedTheme: ThemeScheme;
  onSelect: (theme: ThemeScheme) => void;
  onDismiss: () => void;
}

export function ThemePickerDialog({
  visible,
  selectedTheme,
  onSelect,
  onDismiss,
}: ThemePickerDialogProps) {
  if (!visible) {
    return null;
  }

  return (
    <AlertDialog onDismissRequest={onDismiss}>
      <AlertDialog.Title>
        <Text style={{ typography: 'headlineSmall' }}>Select App Theme</Text>
      </AlertDialog.Title>

      <AlertDialog.Text>
        <Column modifiers={[fillMaxWidth()]}>
          {THEME_OPTIONS.map((option) => {
            const isSelected = option.value === selectedTheme;
            const handlePress = () => {
              onSelect(option.value);
              onDismiss();
            };

            return (
              <Row
                key={option.value}
                verticalAlignment="center"
                modifiers={[
                  fillMaxWidth(),
                  clickable(handlePress),
                  padding(0, 6, 0, 6),
                ]}>
                <RadioButton selected={isSelected} onClick={handlePress} />
                <Spacer modifiers={[width(12)]} />
                <Text
                  maxLines={1}
                  overflow="ellipsis"
                  modifiers={[weight(1)]}
                  style={{ typography: 'bodyLarge' }}>
                  {option.label}
                </Text>
              </Row>
            );
          })}
        </Column>
      </AlertDialog.Text>

      <AlertDialog.DismissButton>
        <TextButton onClick={onDismiss}>
          <Text>Cancel</Text>
        </TextButton>
      </AlertDialog.DismissButton>
    </AlertDialog>
  );
}
