import { Code, Group, Stack, Text } from '@mantine/core';
import { formatRank } from '../judge';
import type { Judgement } from '../types';
import { DerivationText } from './DerivationText';

type EvidenceProps = {
  judgement: Judgement;
};

export const Evidence = ({ judgement }: EvidenceProps) => (
  <Stack gap='sm'>
    <Stack gap={4}>
      <Text size='xs' c='dimmed'>
        SecLists の順位
      </Text>
      <Text size='sm'>{judgement.rank === null ? '該当なし' : `${formatRank(judgement.rank)} / 110,000件`}</Text>
    </Stack>
    <Stack gap={4}>
      <Text size='xs' c='dimmed'>
        alterx のラベル一覧
      </Text>
      <Text size='sm'>{judgement.isLabel ? '登録あり' : '該当なし'}</Text>
    </Stack>
    <Stack gap={4}>
      <Text size='xs' c='dimmed'>
        alterx での生成
      </Text>
      {judgement.derivations.length === 0 && <Text size='sm'>該当なし</Text>}
      {judgement.derivations.map((derivation) => (
        <Group key={`${derivation.pattern}:${derivation.seed}:${derivation.token}`} gap='xs'>
          <DerivationText derivation={derivation} />
          <Code>{derivation.pattern}</Code>
        </Group>
      ))}
    </Stack>
  </Stack>
);
