import { Text } from '@mantine/core';
import { describeSeed } from '../judge';
import type { Derivation } from '../types';

type DerivationTextProps = {
  derivation: Derivation;
};

export const DerivationText = ({ derivation }: DerivationTextProps) => {
  return (
    <Text size='sm' style={{ overflowWrap: 'anywhere' }}>
      <Text span fw='bold' inherit>
        {derivation.seed}
      </Text>
      （{describeSeed(derivation)}）{derivation.replaced === null ? '+ ' : `の ${derivation.replaced} → `}
      <Text span fw='bold' inherit>
        {derivation.token}
      </Text>
    </Text>
  );
};
