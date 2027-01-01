import { useEffect, useState } from 'react';
import { buildDictionary } from '../dictionary';
import type { Dictionary } from '../types';

const DATA_PATHS = ['/data/subdomains-top1million-110000.txt', '/data/alterx-labels.txt', '/data/alterx-siblings.txt'];

type DictionaryState = {
  dictionary: Dictionary | null;
  error: string | null;
};

export const useDictionary = (): DictionaryState => {
  const [state, setState] = useState<DictionaryState>({ dictionary: null, error: null });

  useEffect(() => {
    const controller = new AbortController();

    const fetchText = async (path: string): Promise<string> => {
      const response = await fetch(path, { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.text();
    };

    const fetchDictionary = async () => {
      try {
        const [ranksText, labelsText, siblingsText] = await Promise.all(DATA_PATHS.map(fetchText));
        setState({ dictionary: buildDictionary(ranksText, labelsText, siblingsText), error: null });
      } catch {
        // 画面を離れたことによる中断はエラー扱いしない
        if (controller.signal.aborted) return;
        setState({
          dictionary: null,
          error: '照合用リストを読み込めませんでした。通信環境を確認して、ページを再読み込みしてください。'
        });
      }
    };

    fetchDictionary();
    return () => controller.abort();
  }, []);

  return state;
};
