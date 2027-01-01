import { Button, Paper, Stack, Textarea, TextInput } from '@mantine/core';
import { type FormEvent, useState } from 'react';
import { parseNames } from '../judge';

type CheckFormProps = {
  loading: boolean;
  disabled: boolean;
  onCheck: (candidates: string[]) => void;
};

const DEFAULT_CANDIDATE_TEXT = [
  'www',
  'mail',
  'gitlab',
  'admin',
  'airflow',
  'eks',
  'grafana-stg',
  'grafana-prd',
  'web05',
  'webstaging',
  'dev-kanri',
  'kanri.dev',
  'x7k2p'
].join('\n');

export const CheckForm = ({ loading, disabled, onCheck }: CheckFormProps) => {
  const [candidateText, setCandidateText] = useState(DEFAULT_CANDIDATE_TEXT);
  const [parentDomain, setParentDomain] = useState('');

  const candidates = parseNames(candidateText, parentDomain);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onCheck(candidates);
  };

  return (
    <Paper withBorder p='md'>
      <form onSubmit={handleSubmit}>
        <Stack>
          <Textarea
            label='サブドメイン（1行に1件）'
            placeholder={'admin\ngrafana-dev\njenkins-stg'}
            autosize
            minRows={8}
            maxRows={16}
            autoCapitalize='none'
            spellCheck={false}
            value={candidateText}
            onChange={(event) => setCandidateText(event.currentTarget.value)}
          />
          <TextInput
            label='親ドメイン（サブドメインにFQDNいれる場合は入力してください）'
            placeholder='example.com'
            autoCapitalize='none'
            spellCheck={false}
            value={parentDomain}
            onChange={(event) => setParentDomain(event.currentTarget.value)}
          />
          <Button type='submit' loading={loading} disabled={disabled || candidates.length === 0}>
            チェック!
          </Button>
        </Stack>
      </form>
    </Paper>
  );
};
