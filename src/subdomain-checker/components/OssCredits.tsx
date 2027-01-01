import { Anchor, List, Stack, Title } from '@mantine/core';

type Oss = {
  name: string;
  url: string;
  license: string;
  usage: string;
};

const OSS_LIST: Oss[] = [
  {
    name: 'SecLists',
    url: 'https://github.com/danielmiessler/SecLists',
    license: 'MIT License',
    usage: 'よくあるサブドメイン名の単語リスト（110,000語）'
  },
  {
    name: 'alterx',
    url: 'https://github.com/projectdiscovery/alterx',
    license: 'MIT License',
    usage: 'ラベル一覧、置き換え語の一覧、名前を変形する型'
  }
];

export const OssCredits = () => (
  <Stack component='section' gap='sm'>
    <Title order={3}>利用しているOSS</Title>
    <List size='sm' spacing='xs'>
      {OSS_LIST.map(({ name, url, license, usage }) => (
        <List.Item key={name}>
          <Anchor href={url} target='_blank' rel='noopener noreferrer' inherit>
            {name}
          </Anchor>
          （{license}）: {usage}
        </List.Item>
      ))}
    </List>
  </Stack>
);
