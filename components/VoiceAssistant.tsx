"use client";
import { useEffect, useRef, useState } from "react";

const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;

function speak(text: string) {
  if (!synth) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 1;
  utter.pitch = 1;
  utter.lang = "en-IN";
  synth.cancel();
  synth.speak(utter);
}

export default function VoiceAssistant({ onAgentOutput }: { onAgentOutput: (s: string) => void }) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const SR: any = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SR) return;
    const rec: SpeechRecognition = new SR();
    rec.lang = "en-IN";
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const txt = res[0].transcript;
        if (res.isFinal) {
          handleUserText(txt.trim());
        } else {
          interim += txt;
        }
      }
      setTranscript(interim);
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
  }, []);

  function toggle() {
    const rec = recognitionRef.current;
    if (!rec) {
      const message = "Speech recognition not supported in this browser. Use Chrome.";
      onAgentOutput(message);
      speak(message);
      return;
    }
    if (listening) {
      rec.stop();
      setListening(false);
    } else {
      setTranscript("");
      rec.start();
      setListening(true);
      speak("I'm listening. How can I help?");
    }
  }

  function handleUserText(text: string) {
    if (!text) return;
    setHistory(prev => ["You: " + text, ...prev].slice(0, 20));
    const reply = respond(text.toLowerCase());
    setHistory(prev => ["Jarvis: " + reply, ...prev].slice(0, 20));
    onAgentOutput(reply);
    speak(reply);
  }

  function respond(text: string): string {
    // Simple intent routing for demo
    if (/(hello|hi|hey)/.test(text)) return "Hello! I'm ready to help with listings and tasks.";
    if (/add task (.+)/.test(text)) {
      const m = text.match(/add task (.+)/);
      const task = m?.[1] ?? "";
      window.dispatchEvent(new CustomEvent("jarvis:addTask", { detail: { title: task } }));
      return `Added task: ${task}`;
    }
    if (/list tasks/.test(text)) {
      window.dispatchEvent(new CustomEvent("jarvis:listTasks"));
      return "Listing your tasks.";
    }
    if (/open catalog|catalog/.test(text)) {
      document.querySelector("button.secondary")?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      return "Opening catalog mapper.";
    }
    if (/map (amazon|flipkart|meesho|myntra)/.test(text)) {
      const m = text.match(/map (amazon|flipkart|meesho|myntra)/);
      window.dispatchEvent(new CustomEvent("jarvis:setPlatform", { detail: { platform: m?.[1] } }));
      return `Set platform to ${m?.[1]}`;
    }
    if (/help/.test(text)) {
      return "You can say: add task ..., list tasks, open catalog, map Amazon, or upload files.";
    }
    return "I didn't catch that. Try: 'add task ...' or 'open catalog'.";
  }

  return (
    <div className="vstack" style={{ gap: 12 }}>
      <div className="hstack" style={{ gap: 12, alignItems: "center" }}>
        <button className="button" onClick={toggle}>{listening ? "Stop" : "Start"} Listening</button>
        <span className="badge">{listening ? "Listening" : "Idle"}</span>
      </div>
      {transcript && (
        <div className="card" style={{ background: "#0f162e" }}>
          <div style={{ opacity: 0.8 }}>Interim:</div>
          <div>{transcript}</div>
        </div>
      )}
      <div className="grid">
        <div className="vstack">
          <strong>Say something:</strong>
          <input className="input" placeholder="Type here and press Enter" onKeyDown={(e) => {
            if (e.key === "Enter") handleUserText((e.target as HTMLInputElement).value);
          }} />
        </div>
        <div className="vstack">
          <strong>Conversation</strong>
          <div className="card vstack" style={{ maxHeight: 240, overflow: "auto" }}>
            {history.map((h, i) => (<div key={i} style={{ opacity: i%2?0.9:1 }}>{h}</div>))}
          </div>
        </div>
      </div>
    </div>
  );
}
