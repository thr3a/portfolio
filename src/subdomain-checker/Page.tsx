import { Alert, Container, Divider, MantineProvider, SegmentedControl, Stack, Text, Title } from '@mantine/core';
import { useDocumentTitle } from '@mantine/hooks';
import { useState } from 'react';
import { theme } from '../theme';
import { AttackOrder } from './components/AttackOrder';
import { CheckForm } from './components/CheckForm';
import { JudgeLogic } from './components/JudgeLogic';
import { OssCredits } from './components/OssCredits';
import { ResultTable } from './components/ResultTable';
import { useDictionary } from './hooks/useDictionary';
import { judge, sortJudgements } from './judge';
import type { Judgement, SortOrder } from './types';

const SORT_OPTIONS: { value: SortOrder; label: string }[] = [
  { value: 'severity', label: '危険度順' },
  { value: 'input', label: '入力順' },
  { value: 'name', label: 'アルファベット順' }
];

const SubdomainCheckerPage = () => {
  useDocumentTitle('サブドメイン推測チェッカー');

  const { dictionary, error } = useDictionary();
  const [judgements, setJudgements] = useState<Judgement[]>([]);
  const [sortOrder, setSortOrder] = useState<SortOrder>('severity');

  const handleCheck = (candidates: string[]) => {
    if (dictionary === null) return;
    setJudgements(candidates.map((name) => judge(name, dictionary)));
  };

  return (
    <MantineProvider theme={theme}>
      <Container size='md' py='md'>
        <Stack gap='lg'>
          <Stack gap={4}>
            <Title order={2}>サブドメイン推測チェッカー</Title>
            <Text size='sm' c='dimmed'>
              攻撃にも使われる11万語の単語リストなどと照合し、サブドメイン名の見つかりやすさを判定します。管理画面や検証環境の名前の確認にどうぞ。
            </Text>
          </Stack>
          <Alert color='blue' title='入力内容は外部に送信されません'>
            判定はすべてお使いのブラウザ内で行います。入力したサブドメインがサーバーに送信・保存されることはありません。
          </Alert>
          {error && <Alert color='red'>{error}</Alert>}
          <CheckForm
            loading={dictionary === null && error === null}
            disabled={dictionary === null}
            onCheck={handleCheck}
          />
          {dictionary !== null && judgements.length > 0 && (
            <Stack gap='sm'>
              <SegmentedControl
                aria-label='並び順'
                data={SORT_OPTIONS}
                value={sortOrder}
                onChange={setSortOrder}
                style={{ alignSelf: 'flex-start' }}
              />
              <ResultTable judgements={sortJudgements(judgements, sortOrder)} dictionary={dictionary} />
            </Stack>
          )}
          <Divider />
          <AttackOrder />
          <JudgeLogic />
          <Divider />
          <OssCredits />
        </Stack>
      </Container>
    </MantineProvider>
  );
};

export default SubdomainCheckerPage;
