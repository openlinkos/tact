import { copyText } from '@/components/ui/toast';

function defaultCopyFailMessage(): string {
  if (typeof document !== 'undefined') {
    const lang = document.documentElement.getAttribute('lang');
    if (lang?.toLowerCase().startsWith('zh')) {
      return '剪贴板不可用，请手动复制';
    }
  }
  return 'Clipboard unavailable — please copy manually';
}

export async function copyWithFallback(
  text: string,
  doneMessage: string,
  failMessage?: string,
): Promise<boolean> {
  return copyText(text, doneMessage, {
    secret: false,
    failMessage: failMessage ?? defaultCopyFailMessage(),
  });
}

export async function copySecretWithFallback(
  text: string,
  doneMessage: string,
  failMessage?: string,
): Promise<boolean> {
  return copyText(text, doneMessage, {
    secret: true,
    failMessage: failMessage ?? defaultCopyFailMessage(),
  });
}
