"use client";
import { useMemo, useState } from "react";
import VoiceAssistant from "@components/VoiceAssistant";
import CatalogMapper from "@components/CatalogMapper";
import TaskManager from "@components/TaskManager";

export default function HomePage() {
  const [agentOutput, setAgentOutput] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"assistant" | "catalog" | "tasks">("assistant");

  const tabs = useMemo(() => ([
    { key: "assistant", label: "Voice Agent" },
    { key: "catalog", label: "Catalog Mapper" },
    { key: "tasks", label: "Tasks" },
  ] as const), []);

  return (
    <div className="container vstack" style={{ gap: 24 }}>
      <header className="hstack" style={{ justifyContent: "space-between" }}>
        <h1 style={{ margin: 0 }}>Jarvis Agent</h1>
        <div className="hstack" style={{ gap: 8 }}>
          {tabs.map(t => (
            <button key={t.key} className={`button ${activeTab===t.key?"":"secondary"}`} onClick={() => setActiveTab(t.key)}>
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <section className="card vstack" style={{ gap: 16 }}>
        {activeTab === "assistant" && (
          <VoiceAssistant onAgentOutput={setAgentOutput} />
        )}
        {activeTab === "catalog" && (
          <CatalogMapper />
        )}
        {activeTab === "tasks" && (
          <TaskManager />
        )}
      </section>

      {agentOutput && (
        <section className="card">
          <div className="badge">Assistant</div>
          <div style={{ whiteSpace: "pre-wrap", marginTop: 8 }}>{agentOutput}</div>
        </section>
      )}

      <footer style={{ opacity: 0.75 }}>Built for Amazon, Flipkart, Meesho, Myntra listing workflows</footer>
    </div>
  );
}
