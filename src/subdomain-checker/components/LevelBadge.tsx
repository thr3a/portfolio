import { Badge, type MantineSize } from '@mantine/core';
import { LEVEL_COLOR, LEVEL_LABEL } from '../judge';
import type { Level } from '../types';

type LevelBadgeProps = {
  level: Level;
  size?: MantineSize;
};

export const LevelBadge = ({ level, size = 'md' }: LevelBadgeProps) => (
  <Badge color={LEVEL_COLOR[level]} size={size} autoContrast w='max-content'>
    {LEVEL_LABEL[level]}
  </Badge>
);
