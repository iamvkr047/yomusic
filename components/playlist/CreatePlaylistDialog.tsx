import {
  AlertDialog,
  OutlinedTextField,
  Text,
  TextButton,
  type TextFieldRef,
  useNativeState,
} from '@expo/ui/jetpack-compose';
import { fillMaxWidth } from '@expo/ui/jetpack-compose/modifiers';
import { useCallback, useEffect, useRef, useState } from 'react';

type CreatePlaylistDialogProps = {
  visible: boolean;
  errorColor: string;
  onDismiss: () => void;
  onCreate: (title: string) => void;
};

export function CreatePlaylistDialog({
  visible,
  errorColor,
  onDismiss,
  onCreate,
}: CreatePlaylistDialogProps) {
  const inputRef = useRef<TextFieldRef>(null);
  const nameState = useNativeState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      setName('');
      setError(null);
    }
  }, [visible]);

  const handleValueChange = useCallback((value: string) => {
    setName(value);
    setError(null);
  }, []);

  const handleDismiss = useCallback(() => {
    void inputRef.current?.clear();
    setName('');
    setError(null);
    onDismiss();
  }, [onDismiss]);

  const handleCreate = useCallback(() => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a playlist name.');
      return;
    }
    void inputRef.current?.clear();
    setName('');
    setError(null);
    onCreate(trimmed);
  }, [name, onCreate]);

  if (!visible) {
    return null;
  }

  return (
    <AlertDialog onDismissRequest={handleDismiss}>
      <AlertDialog.Title>
        <Text style={{ typography: 'headlineSmall' }}>Create playlist</Text>
      </AlertDialog.Title>

      <AlertDialog.Text>
        <OutlinedTextField
          ref={inputRef}
          value={nameState}
          singleLine
          autoFocus
          maxLength={60}
          isError={Boolean(error)}
          keyboardOptions={{
            capitalization: 'sentences',
            imeAction: 'done',
          }}
          keyboardActions={{
            onDone: handleCreate,
          }}
          onValueChange={handleValueChange}
          modifiers={[fillMaxWidth()]}>
          <OutlinedTextField.Placeholder>
            <Text>Playlist name</Text>
          </OutlinedTextField.Placeholder>
          {error ? (
            <OutlinedTextField.SupportingText>
              <Text color={errorColor} style={{ typography: 'bodySmall' }}>
                {error}
              </Text>
            </OutlinedTextField.SupportingText>
          ) : null}
        </OutlinedTextField>
      </AlertDialog.Text>

      <AlertDialog.DismissButton>
        <TextButton onClick={handleDismiss}>
          <Text>Cancel</Text>
        </TextButton>
      </AlertDialog.DismissButton>

      <AlertDialog.ConfirmButton>
        <TextButton onClick={handleCreate}>
          <Text>Create</Text>
        </TextButton>
      </AlertDialog.ConfirmButton>
    </AlertDialog>
  );
}
