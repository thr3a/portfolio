import { Group, SimpleGrid, Table, Text, UnstyledButton } from '@mantine/core';
import { IconChevronDown, IconChevronRight } from '@tabler/icons-react';
import { Fragment, useState } from 'react';
import { formatRank } from '../judge';
import type { Dictionary, Judgement } from '../types';
import { DerivedNames } from './DerivedNames';
import { Evidence } from './Evidence';
import { Explanation } from './Explanation';
import { LevelBadge } from './LevelBadge';

type ResultTableProps = {
  judgements: Judgement[];
  dictionary: Dictionary;
};

export const ResultTable = ({ judgements, dictionary }: ResultTableProps) => {
  const [openedName, setOpenedName] = useState<string | null>(null);

  return (
    <Table withTableBorder>
      <Table.Thead>
        <Table.Tr>
          <Table.Th>サブドメイン</Table.Th>
          <Table.Th>判定</Table.Th>
          <Table.Th visibleFrom='sm'>SecLists</Table.Th>
          <Table.Th>解説</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {judgements.map((judgement) => {
          const opened = openedName === judgement.name;
          return (
            <Fragment key={judgement.name}>
              <Table.Tr bg={opened ? 'gray.0' : undefined}>
                <Table.Td>
                  <UnstyledButton aria-expanded={opened} onClick={() => setOpenedName(opened ? null : judgement.name)}>
                    <Group gap='xs' wrap='nowrap'>
                      {opened ? <IconChevronDown size={16} /> : <IconChevronRight size={16} />}
                      <Text size='sm' ff='monospace' fw='bold' flex={1} style={{ overflowWrap: 'anywhere' }}>
                        {judgement.name}
                      </Text>
                    </Group>
                  </UnstyledButton>
                </Table.Td>
                <Table.Td>
                  <LevelBadge level={judgement.level} />
                </Table.Td>
                <Table.Td visibleFrom='sm' style={{ whiteSpace: 'nowrap' }}>
                  {judgement.rank === null ? '-' : formatRank(judgement.rank)}
                </Table.Td>
                <Table.Td style={{ overflowWrap: 'anywhere' }}>
                  <Explanation judgement={judgement} />
                </Table.Td>
              </Table.Tr>
              {opened && (
                <Table.Tr bg='gray.0'>
                  <Table.Td colSpan={4} p='md'>
                    <SimpleGrid cols={{ base: 1, sm: 2 }}>
                      <Evidence judgement={judgement} />
                      <DerivedNames name={judgement.name} dictionary={dictionary} />
                    </SimpleGrid>
                  </Table.Td>
                </Table.Tr>
              )}
            </Fragment>
          );
        })}
      </Table.Tbody>
    </Table>
  );
};
