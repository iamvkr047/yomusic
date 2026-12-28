import {
  AlertDialog,
  LazyColumn,
  RadioButton,
  Row,
  Spacer,
  Text,
  TextButton,
} from '@expo/ui/jetpack-compose';
import {
  clickable,
  fillMaxWidth,
  height,
  padding,
  weight,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { useCallback } from 'react';

import { COUNTRIES, type CountryOption } from './countries';

export interface RegionPickerDialogProps {
  visible: boolean;
  selectedCode: string;
  onSelect: (code: string) => void;
  onDismiss: () => void;
}

export function RegionPickerDialog({
  visible,
  selectedCode,
  onSelect,
  onDismiss,
}: RegionPickerDialogProps) {
  const normalizedSelected = selectedCode.toUpperCase();

  const keyExtractor = useCallback((item: CountryOption) => item.code, []);

  const renderItem = useCallback(
    ({ item }: { item: CountryOption }) => {
      const isSelected = item.code === normalizedSelected;
      const handlePress = () => {
        onSelect(item.code);
        onDismiss();
      };

      return (
        <Row
          verticalAlignment="center"
          modifiers={[fillMaxWidth(), clickable(handlePress), padding(0, 4, 0, 4)]}>
          <RadioButton selected={isSelected} onClick={handlePress} />
          <Spacer modifiers={[width(12)]} />
          <Text
            maxLines={1}
            overflow="ellipsis"
            modifiers={[weight(1)]}
            style={{ typography: 'bodyLarge' }}>
            {item.name}
          </Text>
        </Row>
      );
    },
    [normalizedSelected, onSelect, onDismiss],
  );

  if (!visible) {
    return null;
  }

  return (
    <AlertDialog onDismissRequest={onDismiss}>
      <AlertDialog.Title>
        <Text style={{ typography: 'headlineSmall' }}>
          Select your country or region
        </Text>
      </AlertDialog.Title>

      <AlertDialog.Text>
        <LazyColumn modifiers={[fillMaxWidth(), height(360)]}>
          <LazyColumn.Items
            data={COUNTRIES}
            keyExtractor={keyExtractor}
            estimatedItemSize={48}>
            {renderItem}
          </LazyColumn.Items>
        </LazyColumn>
      </AlertDialog.Text>

      <AlertDialog.DismissButton>
        <TextButton onClick={onDismiss}>
          <Text>Cancel</Text>
        </TextButton>
      </AlertDialog.DismissButton>

      <AlertDialog.ConfirmButton>
        <TextButton onClick={onDismiss}>
          <Text>Close</Text>
        </TextButton>
      </AlertDialog.ConfirmButton>
    </AlertDialog>
  );
}
