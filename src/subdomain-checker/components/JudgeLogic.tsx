import { Anchor, Code, List, Stack, Table, Text, Title } from '@mantine/core';
import { CRITERIA, TRANSFORMATIONS } from '../data/guide';
import { LevelBadge } from './LevelBadge';

type ExampleProps = {
  seed: string | null;
  name: string;
};

const Example = ({ seed, name }: ExampleProps) => (
  <Text size='sm' ff='monospace' style={{ overflowWrap: 'anywhere' }}>
    {seed !== null && `${seed} → `}
    {/* 名前がハイフンの位置で折り返されないよう、ひとかたまりで改行させる */}
    <Text span inherit style={{ display: 'inline-block' }}>
      {name}
    </Text>
  </Text>
);

export const JudgeLogic = () => (
  <Stack component='section' gap='lg'>
    <Stack gap='sm'>
      <Title order={3}>このツールの判定ロジック</Title>
      <Text size='sm'>
        その名前が試されるまでに、攻撃者が何を知っている必要があるかで判定します。上から順に調べ、最初に当てはまったものが判定になります。
      </Text>
      <Table withTableBorder>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>条件</Table.Th>
            <Table.Th>判定</Table.Th>
            <Table.Th>例</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {CRITERIA.map(({ condition, level, seed, example }) => (
            <Table.Tr key={condition}>
              <Table.Td>{condition}</Table.Td>
              <Table.Td>
                <LevelBadge level={level} />
              </Table.Td>
              <Table.Td>
                <Example seed={seed} name={example} />
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
      <Text size='sm'>
        5,000位で分けるのは、SecListsに
        <Anchor
          href='https://github.com/danielmiessler/SecLists/blob/master/Discovery/DNS/subdomains-top1million-5000.txt'
          target='_blank'
          rel='noopener noreferrer'
          inherit
        >
          上位5,000語の版
        </Anchor>
        と
        <Anchor
          href='https://github.com/danielmiessler/SecLists/blob/master/Discovery/DNS/subdomains-top1million-110000.txt'
          target='_blank'
          rel='noopener noreferrer'
          inherit
        >
          110,000語の版
        </Anchor>
        があるためです。5,000位以内の名前は、小さい版で手早く調べるだけでも見つかります。
      </Text>
    </Stack>

    <Stack gap='sm'>
      <Title order={4}>変形の見分け方</Title>
      <Text size='sm'>
        入力された名前を「元の名前 +
        変形」に分解できるか、次の9種類で逆算します。元の名前がリストにあれば警告です。リストになければ、変形の種類によって扱いが変わります。変形の下に添えたのは、判定結果の詳細に出る型の名前です。
      </Text>
      <Table withTableBorder>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>変形</Table.Th>
            <Table.Th>例</Table.Th>
            <Table.Th>元の名前がリストにないとき</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {TRANSFORMATIONS.map(({ label, pattern, seed, example, unknownSeed }) => (
            <Table.Tr key={pattern}>
              <Table.Td>
                <Stack gap={4} align='flex-start'>
                  {label}
                  <Code style={{ overflowWrap: 'anywhere' }}>{pattern}</Code>
                </Stack>
              </Table.Td>
              <Table.Td>
                <Example seed={seed} name={example} />
              </Table.Td>
              <Table.Td>{unknownSeed}</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
      <Text size='sm'>
        区切りなしでつないだ単語が2文字以下のときは、元の名前がリストにあっても注意にとどめます。
        <Code>kaiin</Code> を <Code>kai</Code> + <Code>in</Code> と読むような、偶然の一致が多いためです。
      </Text>
    </Stack>

    <Stack gap='sm'>
      <Title order={4}>結果を見るときの注意</Title>
      <List size='sm' spacing='xs'>
        <List.Item>圏外は「安全」という意味ではありません。CTログなどから名前が漏れることは判定できません。</List.Item>
        <List.Item>変形による警告は、元の名前が実在すると仮定した判定です。</List.Item>
        <List.Item>2回以上の変形が必要な名前は、最大でも注意になります。</List.Item>
        <List.Item>一緒に入力した他の名前は、判定に影響しません。</List.Item>
      </List>
    </Stack>
  </Stack>
);
