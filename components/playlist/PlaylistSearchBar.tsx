import {
  CircularProgressIndicator,
  Icon,
  IconButton,
  Shape,
  Text,
  TextField,
  type TextFieldRef,
  useNativeState,
} from '@expo/ui/jetpack-compose';
import { fillMaxWidth, padding, size } from '@expo/ui/jetpack-compose/modifiers';
import { useCallback, useMemo, useRef } from 'react';

const SEARCH_ICON = require('@/assets/icons/ic_search.xml');
const ADD_ICON = require('@/assets/icons/ic_add.xml');

const PILL_SHAPE = Shape.Pill({});

type PlaylistSearchBarProps = {
  containerColor: string;
  placeholderColor: string;
  errorColor: string;
  isValidating: boolean;
  errorMessage: string | null;
  onClearError: () => void;
  onSubmitLink: (url: string) => Promise<boolean>;
  onOpenCreateDialog: () => void;
};

export function PlaylistSearchBar({
  containerColor,
  placeholderColor,
  errorColor,
  isValidating,
  errorMessage,
  onClearError,
  onSubmitLink,
  onOpenCreateDialog,
}: PlaylistSearchBarProps) {
  const inputRef = useRef<TextFieldRef>(null);
  const queryState = useNativeState('');

  const colors = useMemo(
    () => ({
      focusedContainerColor: containerColor,
      unfocusedContainerColor: containerColor,
      disabledContainerColor: containerColor,
      errorContainerColor: containerColor,
      focusedIndicatorColor: 'transparent',
      unfocusedIndicatorColor: 'transparent',
      disabledIndicatorColor: 'transparent',
      errorIndicatorColor: 'transparent',
      focusedPlaceholderColor: placeholderColor,
      unfocusedPlaceholderColor: placeholderColor,
    }),
    [containerColor, placeholderColor],
  );

  const handleValueChange = useCallback(() => {
    if (errorMessage) {
      onClearError();
    }
  }, [errorMessage, onClearError]);

  const handleSubmit = useCallback(
    async (value: string) => {
      if (isValidating) return;
      const trimmed = value.trim();
      if (!trimmed) return;

      const success = await onSubmitLink(trimmed);
      if (success) {
        await inputRef.current?.clear();
      }
    },
    [isValidating, onSubmitLink],
  );

  return (
    <TextField
      ref={inputRef}
      value={queryState}
      enabled={!isValidating}
      singleLine
      isError={Boolean(errorMessage)}
      shape={PILL_SHAPE}
      colors={colors}
      keyboardOptions={{
        imeAction: 'go',
        keyboardType: 'uri',
        autoCorrectEnabled: false,
      }}
      keyboardActions={{
        onGo: (value) => {
          void handleSubmit(value);
        },
      }}
      onValueChange={handleValueChange}
      modifiers={[fillMaxWidth(), padding(16, 8, 16, 0)]}>
      <TextField.LeadingIcon>
        <Icon source={SEARCH_ICON} contentDescription="Search or paste link" />
      </TextField.LeadingIcon>

      <TextField.Placeholder>
        <Text maxLines={1} overflow="ellipsis" color={placeholderColor}>
          Paste playlist link or create new
        </Text>
      </TextField.Placeholder>

      <TextField.TrailingIcon>
        {isValidating ? (
          <CircularProgressIndicator strokeWidth={2.5} modifiers={[size(22, 22)]} />
        ) : (
          <IconButton onClick={onOpenCreateDialog}>
            <Icon source={ADD_ICON} contentDescription="Create playlist" />
          </IconButton>
        )}
      </TextField.TrailingIcon>

      {errorMessage ? (
        <TextField.SupportingText>
          <Text color={errorColor} style={{ typography: 'bodySmall' }}>
            {errorMessage}
          </Text>
        </TextField.SupportingText>
      ) : null}
    </TextField>
  );
}
