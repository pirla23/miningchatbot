/**
 * A robust, lightweight, highly optimized parser to render standard markdown
 * structures (tables, lists, headers, code, inline code, bold highlights)
 * securely and with exquisite cyber-styled glowing HTML elements.
 */
export function formatMarkdown(text: string): string {
  if (!text) return "";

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
 */

// Add type declaration for window
declare global {
  interface Window {
    _voicesLogged?: boolean;
  }
}

class SpeechSynthesizer {
  private currentUtterance: SpeechSynthesisUtterance | null = null;

  public speak(text: string, langCode?: string, onEnd?: () => void, cancelExisting: boolean = false) {
    if (cancelExisting) {
      this.stop();
    }
    
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    // Filter out code segments, tags or bracket telemetry so vocal playback remains human clean
    const speechCleanText = text
      .replace(/<[^>]*>/g, "") // remove HTML tags
      .replace(/```[\s\S]*?```/g, "") // remove code brackets block
      .replace(/\[.*?\]/g, "") // remove bracket references
      .replace(/\|/g, " ") // clean table lines
      .replace(/\*/g, " ") // explicitly strip asterisks so it never speaks "asterisks"
      .replace(/[_#`~+\-\\]/g, " ") // remove markdown/formatting tags so it doesn't speak hashes or slashes
      .replace(/\s+/g, " ") // compress spacing
      .trim();

    if (!speechCleanText) {
      console.log('[TTS] Cleaned text is empty, skipping speech synthesis');
      if (onEnd) onEnd();
      return;
    }

    console.log('[TTS] Speaking text:', speechCleanText.substring(0, 100) + '...');

    const utterance = new SpeechSynthesisUtterance(speechCleanText);
    const requestedLang = langCode || "en-US";
    utterance.lang = requestedLang;
    
    // Choose appropriate voice based on selected language
    const voices = window.speechSynthesis.getVoices();
    let desiredVoice = null;
    
    const targetLang = requestedLang.toLowerCase();
    const prefix = targetLang.split("-")[0];

    // Log available voices for debugging (only first time)
    if (!window._voicesLogged) {
      console.log('[TTS] Available voices:', voices.map(v => `${v.name} (${v.lang})`).join(', '));
      window._voicesLogged = true;
    }

    const findVoice = (langStr: string, requireFemale: boolean, requireMale: boolean = false) => {
      const lang = langStr.toLowerCase();
      return voices.find(v => {
        const vLang = v.lang.toLowerCase();
        const vName = v.name.toLowerCase();
        const langMatch = vLang.startsWith(lang) || vLang === lang;
        
        if (!langMatch) return false;
        if (requireFemale) return vName.includes("female") || vName.includes("woman");
        if (requireMale) return vName.includes("male") || vName.includes("man");
        return true;
      });
    };

    // 1. Try exact match for target language (Prefer Female, then Male, then Any)
    desiredVoice = findVoice(targetLang, true, false) || 
                   findVoice(targetLang, false, true) || 
                   findVoice(targetLang, false, false);

    // 2. Try language prefix (e.g., "ta" for "ta-IN")
    if (!desiredVoice && prefix !== targetLang) {
      desiredVoice = findVoice(prefix, true, false) || 
                     findVoice(prefix, false, true) || 
                     findVoice(prefix, false, false);
    }

    // 3. Specific Fallback Logic for Indian languages
    if (!desiredVoice) {
      if (["ta", "te", "kn", "mr", "bn", "ml", "gu", "pa"].includes(prefix)) {
        // Try Hindi first for other Indian languages
        desiredVoice = findVoice("hi-in", true, false) || findVoice("hi-in", false, false);
        
        // Then try Indian English
        if (!desiredVoice) {
          desiredVoice = findVoice("en-in", true, false) || findVoice("en-in", false, false);
        }
      }
    }

    // 4. Ultimate Fallback - Use any voice that matches the language family
    if (!desiredVoice) {
      desiredVoice = voices.find(v => v.lang.toLowerCase().startsWith(prefix));
    }

    // 5. Last resort - Use default English or first available
    if (!desiredVoice) {
      desiredVoice = findVoice("en-us", true, false) || 
                     findVoice("en", false, false) || 
                     voices[0];
    }

    if (desiredVoice) {
      utterance.voice = desiredVoice;
      utterance.lang = desiredVoice.lang;
    } else {
      utterance.lang = requestedLang;
    }

    console.log(`[TTS]\nRequested: ${requestedLang}\nVoice: ${desiredVoice ? desiredVoice.name : "System Default"}\nVoice Lang: ${desiredVoice ? desiredVoice.lang : "default"}\nStatus: Speaking`);
    
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      console.log('[TTS] Speech synthesis started');
    };

    utterance.onend = () => {
      console.log('[TTS] Speech synthesis completed');
      if (onEnd) onEnd();
    };

    utterance.onerror = (e) => {
      console.error('[TTS] Speech synthesis error:', e);
      if (onEnd) onEnd();
    };

    this.currentUtterance = utterance;
    console.log('[TTS] Calling window.speechSynthesis.speak()');
    window.speechSynthesis.speak(utterance);
    console.log('[TTS] Speech synthesis queued successfully');
  }

  public stop() {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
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
