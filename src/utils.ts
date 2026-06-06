/**
 * A robust, lightweight, highly optimized parser to render standard markdown
 * structures (tables, lists, headers, code, inline code, bold highlights)
 * securely and with exquisite cyber-styled glowing HTML elements.
 */
export function formatMarkdown(text: string | undefined | null): string {
  if (!text || typeof text !== "string") return "";

  // Standard safe escaping to prevent XSS
  let html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Code Block parsing: ```language ... ```
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (match, lang, code) => {
    return `<div class="my-2 border border-zinc-700/60 rounded bg-zinc-950 font-mono text-[10.5px] overflow-hidden">
      <div class="px-3 py-1 bg-zinc-900 border-b border-zinc-700/50 flex justify-between items-center text-[9px] text-zinc-400">
        <span class="uppercase tracking-wider font-bold">${lang || "CODE ENVIRONMENT"}</span>
        <span class="text-[8px] text-amber-500">COMPILED</span>
      </div>
      <pre class="p-3 text-cyan-400 overflow-x-auto whitespace-pre-wrap leading-relaxed"><code>${code.trim()}</code></pre>
    </div>`;
  });

  // Table Parsing: | head1 | head2 | ...
  const lines = html.split("\n");
  let inTable = false;
  let tableHeaders: string[] = [];
  let tableRows: string[][] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith("|") && line.endsWith("|")) {
      const cells = line
        .split("|")
        .slice(1, -1)
        .map((c) => c.trim());

      if (!inTable) {
        inTable = true;
        tableHeaders = cells;
      } else {
        // Skip markdown separator alignment rows: |---|---|
        if (cells.every((c) => /^:-*-*:?$|^-+$/.test(c))) {
          continue;
        }
        tableRows.push(cells);
      }
      lines[i] = ""; // Mark processed
    } else {
      if (inTable) {
        // Build table html representation
        let tableHtml = `<div class="my-2.5 overflow-x-auto rounded border border-zinc-700/60 max-w-full"><table class="w-full text-[10px] text-left border-collapse bg-zinc-900/40">`;
        
        // Headers
        tableHtml += `<thead class="bg-zinc-800 text-highlight font-bold border-b border-zinc-700/60"><tr>`;
        tableHeaders.forEach((h) => {
          tableHtml += `<th class="px-2.5 py-1.5 uppercase tracking-wider">${h}</th>`;
        });
        tableHtml += `</tr></thead><tbody class="divide-y divide-zinc-800">`;

        // Rows
        tableRows.forEach((row) => {
          tableHtml += `<tr class="hover:bg-zinc-800/30">`;
          row.forEach((cell) => {
            tableHtml += `<td class="px-2.5 py-1.5 text-muted">${cell}</td>`;
          });
          tableHtml += `</tr>`;
        });

        tableHtml += `</tbody></table></div>`;
        
        // Insert table HTML back above current block
        lines[i - tableRows.length - 2] = tableHtml;
        
        // Reset state
        inTable = false;
        tableHeaders = [];
        tableRows = [];
      }
    }
  }

  // Combine back
  html = lines.filter((l) => l !== "").join("\n");

  // Inline Code parsing: `code`
  html = html.replace(/`([^`\n]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-zinc-950 text-yellow-400 font-mono text-[10px] border border-zinc-800">$1</code>');

  // Double bold parsing: **strong**
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong class="text-highlight font-semibold">$1</strong>');

  // Multi headers parsing
  html = html.replace(/^### (.*$)/gim, '<h4 class="text-xs font-bold text-active uppercase mt-3 mb-1 tracking-wide">$1</h4>');
  html = html.replace(/^## (.*$)/gim, '<h3 class="text-xs font-bold text-highlight uppercase mt-4 mb-1.5 pb-0.5 border-b border-zinc-800 tracking-wide">$1</h3>');
  html = html.replace(/^# (.*$)/gim, '<h2 class="text-sm font-bold text-active uppercase mt-5 mb-2 pb-1 border-b border-zinc-750">$1</h2>');

  // Bullet Lists parsing: - item or * item
  html = html.replace(/^\s*[-*]\s+(.*)$/gim, '<li class="ml-4 list-disc text-muted mt-1 leading-normal">$1</li>');

  // Line breaks to html breaks (safety)
  html = html.replace(/\n/g, '<br />');

  return html;
}

/**
 * Text-to-Speech synthesized player using native Web Speech APIs.
 * Supports queued sentence-by-sentence playback for audio sessions.
 */

// Add type declaration for window
declare global {
  interface Window {
    _voicesLogged?: boolean;
    _voicesReady?: boolean;
  }
}

class SpeechSynthesizer {
  private queue: { text: string; lang: string; onEnd?: () => void }[] = [];
  private isSpeaking: boolean = false;
  private voicesReady: boolean = false;
  private voiceReadyCallbacks: (() => void)[] = [];

  constructor() {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      // Voices load asynchronously — preload them immediately
      const tryLoadVoices = () => {
        const v = window.speechSynthesis.getVoices();
        if (v.length > 0) {
          this.voicesReady = true;
          this.voiceReadyCallbacks.forEach(cb => cb());
          this.voiceReadyCallbacks = [];
        }
      };
      window.speechSynthesis.onvoiceschanged = tryLoadVoices;
      tryLoadVoices(); // try immediately in case already loaded
    }
  }

  private waitForVoices(): Promise<void> {
    if (this.voicesReady) return Promise.resolve();
    return new Promise(resolve => {
      this.voiceReadyCallbacks.push(resolve);
      // Safety fallback — proceed after 2s even if voices never fire
      setTimeout(resolve, 2000);
    });
  }

  private selectVoice(langCode: string): SpeechSynthesisVoice | null {
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    const targetLang = langCode.toLowerCase();
    const prefix = targetLang.split("-")[0];

    if (!window._voicesLogged) {
      console.log('[TTS] Available voices:', voices.map(v => `${v.name} (${v.lang})`).join(', '));
      window._voicesLogged = true;
    }

    const findVoice = (langStr: string, female: boolean, male: boolean = false) => {
      const lang = langStr.toLowerCase();
      return voices.find(v => {
        const vLang = v.lang.toLowerCase();
        const vName = v.name.toLowerCase();
        const langMatch = vLang.startsWith(lang) || vLang === lang;
        if (!langMatch) return false;
        if (female) return vName.includes("female") || vName.includes("woman") || vName.includes("zira") || vName.includes("hazel") || vName.includes("aria");
        if (male) return vName.includes("male") || vName.includes("man") || vName.includes("david") || vName.includes("george");
        return true;
      }) || null;
    };

    // 1. Exact language + gender preference
    let voice = findVoice(targetLang, true) || findVoice(targetLang, false, true) || findVoice(targetLang, false);

    // 2. Language prefix (e.g., "ta" for "ta-IN")
    if (!voice && prefix !== targetLang) {
      voice = findVoice(prefix, true) || findVoice(prefix, false, true) || findVoice(prefix, false);
    }

    // 3. Indian language fallback chain
    if (!voice && ["ta", "te", "kn", "mr", "bn", "ml", "gu", "pa"].includes(prefix)) {
      voice = findVoice("hi-in", true) || findVoice("hi-in", false) ||
              findVoice("en-in", true) || findVoice("en-in", false);
    }

    // 4. Language family match
    if (!voice) {
      voice = voices.find(v => v.lang.toLowerCase().startsWith(prefix)) || null;
    }

    // 5. English fallback
    if (!voice) {
      voice = findVoice("en-gb", true) || findVoice("en-us", true) ||
              findVoice("en", false) || voices[0] || null;
    }

    return voice;
  }

  // Split text into safe chunks (≤200 chars) at sentence boundaries
  private splitIntoChunks(text: string): string[] {
    const MAX = 200;
    if (text.length <= MAX) return [text];

    const chunks: string[] = [];
    // Split on sentence-ending punctuation first
    const sentences = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [text];

    let current = "";
    for (const sentence of sentences) {
      if ((current + sentence).length > MAX && current.length > 0) {
        chunks.push(current.trim());
        current = sentence;
      } else {
        current += sentence;
      }
    }
    if (current.trim()) chunks.push(current.trim());
    return chunks;
  }

  private speakChunks(chunks: string[], voice: SpeechSynthesisVoice | null, lang: string, onEnd?: () => void, retryWithEnglish: boolean = true) {
    if (chunks.length === 0) {
      if (onEnd) onEnd();
      this.isSpeaking = false;
      this.playNext();
      return;
    }

    const chunk = chunks[0];
    const remaining = chunks.slice(1);

    const utterance = new SpeechSynthesisUtterance(chunk);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = lang;
    }
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    utterance.onend = () => {
      this.speakChunks(remaining, voice, lang, onEnd, retryWithEnglish);
    };

    utterance.onerror = (e) => {
      if (e.error === 'interrupted' || e.error === 'canceled') {
        // Normal stop — do not retry
        this.isSpeaking = false;
        if (onEnd) onEnd();
        return;
      }
      console.warn(`[TTS] Error on chunk (${lang}): ${e.error}`);

      // synthesis-failed on non-English voice — retry entire response in English
      if (retryWithEnglish && lang !== 'en-US' && lang !== 'en-GB') {
        console.log('[TTS] Retrying with English fallback voice...');
        const englishVoice = this.selectVoice('en-US');
        // Speak all remaining chunks (including current) in English
        this.speakChunks([chunk, ...remaining], englishVoice, 'en-US', onEnd, false);
      } else {
        // Already English or retry disabled — skip and continue
        this.speakChunks(remaining, voice, lang, onEnd, retryWithEnglish);
      }
    };

    window.speechSynthesis.speak(utterance);
  }

  private playNext() {
    if (this.isSpeaking || this.queue.length === 0) return;
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    const item = this.queue.shift()!;
    this.isSpeaking = true;

    const cleanText = item.text
      .replace(/<[^>]*>/g, "")
      .replace(/```[\s\S]*?```/g, "")
      .replace(/\[.*?\]/g, "")
      .replace(/\|/g, " ")
      .replace(/\*/g, " ")
      .replace(/[_#`~+\-\\]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleanText) {
      this.isSpeaking = false;
      if (item.onEnd) item.onEnd();
      this.playNext();
      return;
    }

    const voice = this.selectVoice(item.lang);
    console.log('[TTS] Speaking:', cleanText.substring(0, 80) + (cleanText.length > 80 ? '...' : ''));
    if (voice) console.log(`[TTS] Voice: ${voice.name} (${voice.lang})`);

    // Split into safe chunks to avoid synthesis-failed on long text
    const chunks = this.splitIntoChunks(cleanText);
    this.speakChunks(chunks, voice, item.lang, item.onEnd, true);
  }

  public async speak(text: string, langCode?: string, onEnd?: () => void, cancelExisting: boolean = false) {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    if (cancelExisting) {
      this.stop();
    }

    const lang = langCode || "en-US";
    // Wait for voices to be ready before queuing
    await this.waitForVoices();

    this.queue.push({ text, lang, onEnd });
    this.playNext();
  }

  public stop() {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    this.queue = [];
    this.isSpeaking = false;
  }

  public get speaking(): boolean {
    return this.isSpeaking;
  }
}

export const AppSpeech = new SpeechSynthesizer();

/**
 * Utility helper to read raw loaded file formats into Base64 streams
 */
export function getBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
}
