import { Alert, Container, MantineProvider, SegmentedControl, Stack, Text, Title } from '@mantine/core';
import { useDocumentTitle } from '@mantine/hooks';
import { useState } from 'react';
import { theme } from '../theme';
import { CheckForm } from './components/CheckForm';
import { ResultTable } from './components/ResultTable';
import { useRanks } from './hooks/useRanks';
import { judge, sortJudgements } from './judge';
import type { Judgement, SortOrder } from './types';

const SORT_OPTIONS: { value: SortOrder; label: string }[] = [
  { value: 'severity', label: '危険度順' },
  { value: 'input', label: '入力順' },
  { value: 'name', label: 'アルファベット順' }
];

const SubdomainCheckerPage = () => {
  useDocumentTitle('サブドメイン推測チェッカー');

  const { ranks, error } = useRanks();
  const [judgements, setJudgements] = useState<Judgement[]>([]);
  const [sortOrder, setSortOrder] = useState<SortOrder>('severity');

  const handleCheck = (candidates: string[]) => {
    if (ranks === null) return;
    setJudgements(candidates.map((name) => judge(name, ranks)));
  };

  return (
    <MantineProvider theme={theme}>
      <Container size='md' py='md'>
        <Stack gap='lg'>
          <Stack gap={4}>
            <Title order={2}>サブドメイン推測チェッカー</Title>
            <Text size='sm' c='dimmed'>
              候補をまとめて貼り付けると、推測されやすい順に並べます。入力内容は外部に送信しません。
            </Text>
          </Stack>
          {error && <Alert color='red'>{error}</Alert>}
          <CheckForm loading={ranks === null && error === null} disabled={ranks === null} onCheck={handleCheck} />
          {judgements.length > 0 && (
            <Stack gap='sm'>
              <SegmentedControl
                aria-label='並び順'
                data={SORT_OPTIONS}
                value={sortOrder}
                onChange={setSortOrder}
                style={{ alignSelf: 'flex-start' }}
              />
              <ResultTable judgements={sortJudgements(judgements, sortOrder)} />
            </Stack>
          )}
        </Stack>
      </Container>
    </MantineProvider>
  );
};

export default SubdomainCheckerPage;
