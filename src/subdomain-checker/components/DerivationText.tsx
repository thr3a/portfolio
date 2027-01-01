import { Text } from '@mantine/core';
import type { Derivation } from '../types';

type DerivationTextProps = {
  derivation: Derivation;
};

const describeSeed = (derivation: Derivation): string =>
  derivation.seedRank === null ? 'リスト外' : `${derivation.seedRank.toLocaleString()}位`;

export const DerivationText = ({ derivation }: DerivationTextProps) => {
  return (
    <Text size='sm' style={{ overflowWrap: 'anywhere' }}>
      <Text span fw='bold' inherit>
        {derivation.seed}
      </Text>
      （{describeSeed(derivation)}）+{' '}
      <Text span fw='bold' inherit>
        {derivation.token}
      </Text>
    </Text>
  );
};
