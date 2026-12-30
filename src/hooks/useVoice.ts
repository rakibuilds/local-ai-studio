import { useEffect, useRef, useState } from 'react';

export default function useVoice(onTranscript: (transcript: string) => void, activeId: string) {
  const [listening, setListening] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    window.speechSynthesis?.cancel();
    setSpeakingIdx(null);
  }, [activeId]);

  useEffect(() => () => {
    window.speechSynthesis?.cancel();
    recognitionRef.current?.abort();
  }, []);

  const startVoiceInput = () => {
    // second tap stops listening
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    const SpeechRecognition = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Use the microphone on your phone keyboard to dictate.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onend = () => {
      recognitionRef.current = null;
      setListening(false);
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const transcript = event?.results?.[0]?.[0]?.transcript;
      if (transcript) onTranscript(transcript);
    };
    recognitionRef.current = recognition;
    recognition.start();
  };

  const speakResponse = (text: string, index: number) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (speakingIdx === index) {
      setSpeakingIdx(null);
      return;
    }
    const cleanText = text.replace(/```[\s\S]*?```/g, 'Code block omitted.').replace(/[#*`_]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    // only clear the button if this reply is still the current one
    const finish = () => setSpeakingIdx((current) => (current === index ? null : current));
    utterance.onend = finish;
    utterance.onerror = finish;
    setSpeakingIdx(index);
    window.speechSynthesis.speak(utterance);
  };

  return { listening, speakingIdx, startVoiceInput, speakResponse };
}