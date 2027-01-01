import { Anchor, Code, Stack, Text, Timeline, Title } from '@mantine/core';

export const AttackOrder = () => (
  <Stack component='section' gap='sm'>
    <Title order={3}>攻撃者がサブドメイン総当たり攻撃で試す順番</Title>
    <Timeline active={1} bulletSize={28} lineWidth={2}>
      <Timeline.Item bullet='1' title='よくある名前を総当たりする'>
        <Stack gap='xs'>
          <Text size='sm'>
            公開されている単語リスト
            <Anchor href='https://github.com/danielmiessler/SecLists' target='_blank' rel='noopener noreferrer' inherit>
              SecLists
            </Anchor>
            （110,000語）と、名前の生成ツール
            <Anchor href='https://github.com/projectdiscovery/alterx' target='_blank' rel='noopener noreferrer' inherit>
              alterx
            </Anchor>
            のラベル一覧（3,026語）を、ドメインの下で片っ端から試します。相手のことを何も知らなくても見つけられます。
          </Text>
          <Text size='sm'>
            例: <Code>admin</Code> <Code>airflow</Code> <Code>eks</Code>
          </Text>
        </Stack>
      </Timeline.Item>
      <Timeline.Item bullet='2' title='見つかった名前を変形する'>
        <Stack gap='xs'>
          <Text size='sm'>
            実在するとわかった名前をalterxに入れ、環境名や数字を付けた名前を試します。リストにない名前も、証明書の公開ログ（CTログ）などから漏れると変形の元になります。
          </Text>
          <Text size='sm'>
            総当たりで <Code>jenkins</Code> が見つかる → <Code>jenkins-stg</Code> <Code>dev-jenkins</Code>
          </Text>
          <Text size='sm'>
            ログから <Code>kanri</Code> が漏れる → <Code>kanri-dev</Code> <Code>kanri2</Code>
          </Text>
        </Stack>
      </Timeline.Item>
    </Timeline>
  </Stack>
);
