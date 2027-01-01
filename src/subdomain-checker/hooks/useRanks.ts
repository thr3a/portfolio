import { useEffect, useState } from 'react';
import { parseRanks } from '../judge';
import type { Ranks } from '../types';

const DATA_PATH = '/data/subdomains-top1million-110000.txt';

type RanksState = {
  ranks: Ranks | null;
  error: string | null;
};

export const useRanks = (): RanksState => {
  const [state, setState] = useState<RanksState>({ ranks: null, error: null });

  useEffect(() => {
    const controller = new AbortController();

    const fetchRanks = async () => {
      try {
        const response = await fetch(DATA_PATH, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const text = await response.text();
        setState({ ranks: parseRanks(text), error: null });
      } catch {
        // 画面を離れたことによる中断はエラー扱いしない
        if (controller.signal.aborted) return;
        setState({
          ranks: null,
          error: '照合用リストを読み込めませんでした。通信環境を確認して、ページを再読み込みしてください。'
        });
      }
    };

    fetchRanks();
    return () => controller.abort();
  }, []);

  return state;
};
