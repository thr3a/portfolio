import { Text } from '@mantine/core';
import { explain } from '../judge';
import type { Judgement } from '../types';

type ExplanationProps = {
  judgement: Judgement;
};

export const Explanation = ({ judgement }: ExplanationProps) => {
  const parts = explain(judgement);
  if (parts === null) return '-';
  return parts.map(({ text, bold }, index) =>
    bold ? (
      // dev-dev のように同じ文字列が2回出ることがあるため、key には位置を使う
      <Text key={index} span fw='bold' inherit>
        {text}
      </Text>
    ) : (
      text
    )
  );
};
