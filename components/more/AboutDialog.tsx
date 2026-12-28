import {
  AlertDialog,
  Column,
  Text,
  TextButton,
} from '@expo/ui/jetpack-compose';

export interface AboutDialogProps {
  visible: boolean;
  version: string;
  subtitleColor: string;
  onDismiss: () => void;
}

export function AboutDialog({
  visible,
  version,
  subtitleColor,
  onDismiss,
}: AboutDialogProps) {
  if (!visible) {
    return null;
  }

  return (
    <AlertDialog onDismissRequest={onDismiss}>
      <AlertDialog.Title>
        <Text style={{ typography: 'headlineSmall' }}>About YoMusic</Text>
      </AlertDialog.Title>

      <AlertDialog.Text>
        <Column verticalArrangement={{ spacedBy: 8 }}>
          <Text style={{ typography: 'bodyMedium' }}>
            A beautiful, premium client for YouTube Music built with React
            Native, Expo, and Material 3.
          </Text>
          <Text color={subtitleColor} style={{ typography: 'bodySmall' }}>
            Version {version}
          </Text>
        </Column>
      </AlertDialog.Text>

      <AlertDialog.ConfirmButton>
        <TextButton onClick={onDismiss}>
          <Text>OK</Text>
        </TextButton>
      </AlertDialog.ConfirmButton>
    </AlertDialog>
  );
}
