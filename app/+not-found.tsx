import { Button, Column, Spacer, Surface, Text } from '@expo/ui/jetpack-compose';
import { fillMaxSize, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { router, Stack } from 'expo-router';

import { MaterialHost } from '@/components/MaterialHost';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Oops!' }} />
      <MaterialHost style={{ flex: 1 }}>
        <Surface modifiers={[fillMaxSize()]}>
          <Column
            modifiers={[fillMaxSize(), paddingAll(20)]}
            verticalArrangement="center"
            horizontalAlignment="center">
            <Text style={{ typography: 'titleLarge' }}>
              This screen doesn&apos;t exist.
            </Text>
            <Spacer />
            <Button onClick={() => router.replace('/')}>
              <Text>Go to home screen!</Text>
            </Button>
          </Column>
        </Surface>
      </MaterialHost>
    </>
  );
}
