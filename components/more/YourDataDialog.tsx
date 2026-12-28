import {
  AlertDialog,
  Column,
  FilledTonalButton,
  Shape,
  Text,
  TextButton,
} from '@expo/ui/jetpack-compose';
import { fillMaxWidth } from '@expo/ui/jetpack-compose/modifiers';

const BUTTON_SHAPE = Shape.RoundedCorner({
  cornerRadii: {
    topStart: 12,
    topEnd: 12,
    bottomStart: 12,
    bottomEnd: 12,
  },
});

export interface YourDataDialogProps {
  visible: boolean;
  subtitleColor: string;
  onImport: () => void;
  onExport: () => void;
  onDismiss: () => void;
}

export function YourDataDialog({
  visible,
  subtitleColor,
  onImport,
  onExport,
  onDismiss,
}: YourDataDialogProps) {
  if (!visible) {
    return null;
  }

  const handleImport = () => {
    onDismiss();
    onImport();
  };

  const handleExport = () => {
    onDismiss();
    onExport();
  };

  return (
    <AlertDialog onDismissRequest={onDismiss}>
      <AlertDialog.Title>
        <Text style={{ typography: 'headlineSmall' }}>Your Data</Text>
      </AlertDialog.Title>

      <AlertDialog.Text>
        <Column
          verticalArrangement={{ spacedBy: 10 }}
          modifiers={[fillMaxWidth()]}>
          <FilledTonalButton
            onClick={handleImport}
            shape={BUTTON_SHAPE}
            contentPadding={{ start: 16, top: 12, end: 16, bottom: 12 }}
            modifiers={[fillMaxWidth()]}>
            <Column modifiers={[fillMaxWidth()]}>
              <Text style={{ typography: 'labelLarge' }}>Import</Text>
              <Text color={subtitleColor} style={{ typography: 'bodySmall' }}>
                Restore playlists and favorites from a backup file
              </Text>
            </Column>
          </FilledTonalButton>

          <FilledTonalButton
            onClick={handleExport}
            shape={BUTTON_SHAPE}
            contentPadding={{ start: 16, top: 12, end: 16, bottom: 12 }}
            modifiers={[fillMaxWidth()]}>
            <Column modifiers={[fillMaxWidth()]}>
              <Text style={{ typography: 'labelLarge' }}>Export</Text>
              <Text color={subtitleColor} style={{ typography: 'bodySmall' }}>
                Save playlists and favorites to a backup file
              </Text>
            </Column>
          </FilledTonalButton>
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
