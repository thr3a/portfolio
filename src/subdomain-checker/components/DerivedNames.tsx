import { Group, ScrollArea, Select, SimpleGrid, Stack, Text } from '@mantine/core';
import { useMemo, useState } from 'react';
import { deriveNames } from '../derivation';
import type { Dictionary } from '../types';

type DerivedNamesProps = {
  name: string;
  dictionary: Dictionary;
};

export const DerivedNames = ({ name, dictionary }: DerivedNamesProps) => {
  const [pattern, setPattern] = useState<string | null>(null);
  const derivedNames = useMemo(() => deriveNames(name, dictionary), [name, dictionary]);
  const patterns = useMemo(() => [...new Set(derivedNames.map((derived) => derived.pattern))], [derivedNames]);
  const visible = pattern === null ? derivedNames : derivedNames.filter((derived) => derived.pattern === pattern);

  return (
    <Stack gap='xs'>
      <Group justify='space-between' gap='xs'>
        <Text size='xs' c='dimmed'>
          {name} から試される派生名 {visible.length}件
        </Text>
        <Select
          aria-label='派生の型で絞り込む'
          placeholder='すべての型'
          size='xs'
          data={patterns}
          value={pattern}
          onChange={setPattern}
          clearable
        />
      </Group>
      <ScrollArea h={180} type='auto' bd='1px solid gray.3' p='xs'>
        <SimpleGrid cols={{ base: 1, xs: 2 }} spacing='xs' verticalSpacing={2}>
          {visible.map((derived) => (
            <Text key={derived.name} size='xs' ff='monospace' style={{ overflowWrap: 'anywhere' }}>
              {derived.name}
            </Text>
          ))}
        </SimpleGrid>
      </ScrollArea>
    </Stack>
  );
};
