/**
 * Copy text to clipboard utility
 */

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    } else {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      
      try {
        const successful = document.execCommand('copy');
        document.body.removeChild(textArea);
        return successful;
      } catch (err) {
        document.body.removeChild(textArea);
        return false;
      }
    }
  } catch (err) {
    console.error('Failed to copy:', err);
    return false;
  }
}

export function showCopyFeedback(element: HTMLElement): void {
  const originalText = element.textContent;
  element.textContent = 'Copied!';
  element.style.color = '#10b981';
  
  setTimeout(() => {
    if (originalText) {
      element.textContent = originalText;
      element.style.color = '';
    }
  }, 2000);
}

