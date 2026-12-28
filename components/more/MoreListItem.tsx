import {
  Column,
  HorizontalDivider,
  Icon,
  ListItem,
  Text,
} from '@expo/ui/jetpack-compose';
import { clickable, fillMaxWidth, padding } from '@expo/ui/jetpack-compose/modifiers';
import type { ImageSourcePropType } from 'react-native';

const CHEVRON_RIGHT_ICON = require('@/assets/icons/ic_chevron_right.xml');

export interface MoreListItemProps {
  title: string;
  subtitle: string;
  icon: ImageSourcePropType;
  iconTint: string;
  subtitleColor: string;
  dividerColor: string;
  onPress: () => void;
  showDivider?: boolean;
}

export function MoreListItem({
  title,
  subtitle,
  icon,
  iconTint,
  subtitleColor,
  dividerColor,
  onPress,
  showDivider = true,
}: MoreListItemProps) {
  return (
    <Column modifiers={[fillMaxWidth()]}>
      <ListItem
        colors={{ containerColor: 'transparent' }}
        modifiers={[fillMaxWidth(), clickable(onPress), padding(4, 6, 4, 6)]}>
        <ListItem.LeadingContent>
          <Icon source={icon} tint={iconTint} contentDescription={title} />
        </ListItem.LeadingContent>

        <ListItem.HeadlineContent>
          <Text
            maxLines={1}
            overflow="ellipsis"
            style={{ typography: 'titleMedium', fontWeight: 'bold' }}>
            {title}
          </Text>
        </ListItem.HeadlineContent>

        <ListItem.SupportingContent>
          <Text
            maxLines={1}
            overflow="ellipsis"
            color={subtitleColor}
            style={{ typography: 'bodyMedium' }}>
            {subtitle}
          </Text>
        </ListItem.SupportingContent>

        <ListItem.TrailingContent>
          <Icon
            source={CHEVRON_RIGHT_ICON}
            tint={subtitleColor}
            contentDescription="Open"
          />
        </ListItem.TrailingContent>
      </ListItem>

      {showDivider ? (
        <HorizontalDivider
          color={dividerColor}
          modifiers={[padding(16, 0, 16, 0)]}
        />
      ) : null}
    </Column>
  );
}
