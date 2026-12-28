import {
  AlertDialog,
  Column,
  LazyColumn,
  Text,
  TextButton,
} from '@expo/ui/jetpack-compose';
import { fillMaxWidth, height } from '@expo/ui/jetpack-compose/modifiers';
import { useCallback } from 'react';
import { Linking } from 'react-native';

import type { UpdateInfo } from '@/lib/checkUpdate';

export interface UpdateDialogProps {
  visible: boolean;
  updateInfo: UpdateInfo | null;
  textColor?: string;
  isUpToDate?: boolean;
  onDismiss: () => void;
}

export function UpdateDialog({
  visible,
  updateInfo,
  textColor,
  isUpToDate = false,
  onDismiss,
}: UpdateDialogProps) {
  const handleUpdate = useCallback(() => {
    if (updateInfo?.downloadUrl) {
      void Linking.openURL(updateInfo.downloadUrl);
    }
    onDismiss();
  }, [updateInfo?.downloadUrl, onDismiss]);

  if (!visible || !updateInfo) {
    return null;
  }

  if (isUpToDate) {
    return (
      <AlertDialog onDismissRequest={onDismiss}>
        <AlertDialog.Title>
          <Text style={{ typography: 'headlineSmall' }}>Up to Date</Text>
        </AlertDialog.Title>

        <AlertDialog.Text>
          <Text color={textColor} style={{ typography: 'bodyMedium' }}>
            You are already using the latest version (v{updateInfo.currentVersion}).
          </Text>
        </AlertDialog.Text>

        <AlertDialog.ConfirmButton>
          <TextButton onClick={onDismiss}>
            <Text>OK</Text>
          </TextButton>
        </AlertDialog.ConfirmButton>
      </AlertDialog>
    );
  }

  const lines = updateInfo.changelog.split('\n');

  return (
    <AlertDialog onDismissRequest={onDismiss}>
      <AlertDialog.Title>
        <Text style={{ typography: 'headlineSmall' }}>
          Update Available (v{updateInfo.latestVersion})
        </Text>
      </AlertDialog.Title>

      <AlertDialog.Text>
        <Column
          verticalArrangement={{ spacedBy: 8 }}
          modifiers={[fillMaxWidth()]}>
          <Text color={textColor} style={{ typography: 'bodySmall' }}>
            Current version: v{updateInfo.currentVersion}
          </Text>
          <LazyColumn modifiers={[fillMaxWidth(), height(220)]}>
            <LazyColumn.Items
              data={lines}
              keyExtractor={(_, index) => String(index)}
              estimatedItemSize={22}>
              {({ item }) => (
                <Text color={textColor} style={{ typography: 'bodyMedium' }}>
                  {item || ' '}
                </Text>
              )}
            </LazyColumn.Items>
          </LazyColumn>
        </Column>
      </AlertDialog.Text>

      <AlertDialog.DismissButton>
        <TextButton onClick={onDismiss}>
          <Text>Later</Text>
        </TextButton>
      </AlertDialog.DismissButton>

      <AlertDialog.ConfirmButton>
        <TextButton onClick={handleUpdate}>
          <Text>Update</Text>
        </TextButton>
      </AlertDialog.ConfirmButton>
    </AlertDialog>
  );
}
