import { useState } from 'react';
import {
  Zap, FileText, MessageSquare, BookOpen, Heart, Megaphone,
  Search, GraduationCap, Mic, CheckCircle, Clock, AlertCircle,
  Copy, RefreshCw, ThumbsUp, ThumbsDown, ChevronDown, Sparkles,
  Shield, Eye, ArrowRight
} from 'lucide-react';

interface Tool {
  id: string;
  domain: string;
  label: string;
  desc: string;
  icon: typeof Zap;
  color: string;
  placeholder: string;
  badge?: string;
}

const tools: Tool[] = [
  { id: 'outline', domain: 'narrative', label: 'Episode Outline', desc: 'Generate a structured episode outline with key sections and talking points', icon: FileText, color: '#00d4ff', placeholder: 'Describe your episode topic and guest (if any). e.g. "Exploring dementia care communication with a speech therapist specialising in elder care"' },
  { id: 'script', domain: 'narrative', label: 'Script Draft', desc: 'Full script with host intro, transitions, and outro', icon: Mic, color: '#00d4ff', placeholder: 'Paste your episode outline or describe the episode concept and target audience' },
  { id: 'shownotes', domain: 'narrative', label: 'Show Notes', desc: 'SEO-optimised show notes with timestamps, resources, and transcript summary', icon: BookOpen, color: '#00d4ff', placeholder: 'Paste your episode transcript or key talking points' },
  { id: 'accessibility', domain: 'accessibility', label: 'Accessibility Summary', desc: 'Plain-language episode summary for screen readers and cognitive accessibility', icon: Eye, color: '#10b981', placeholder: 'Paste episode transcript or show notes to generate an accessible summary' },
  { id: 'transcript_clean', domain: 'accessibility', label: 'Transcript Cleanup', desc: 'Remove filler words, fix speaker labels, and improve readability', icon: FileText, color: '#10b981', placeholder: 'Paste your raw auto-generated transcript here' },
  { id: 'care_review', domain: 'care', label: 'Care-Aware Review', desc: 'Scan content for stigmatising language and dignity-preserving phrasing suggestions', icon: Heart, color: '#f43f5e', placeholder: 'Paste your script, show notes, or any content to review for care-aware language', badge: 'Guardrails' },
  { id: 'bias_check', domain: 'care', label: 'Bias & Stigma Check', desc: 'Identify potentially harmful framing and suggest trauma-informed alternatives', icon: Shield, color: '#f43f5e', placeholder: 'Paste any written content — episode descriptions, CTAs, social posts, email copy', badge: 'Guardrails' },
  { id: 'social', domain: 'marketing', label: 'Social Copy', desc: 'Platform-specific posts for LinkedIn, Twitter, and Instagram', icon: Megaphone, color: '#a855f7', placeholder: 'Paste your episode title, summary, and key quote. Specify target platforms.' },
  { id: 'email', domain: 'marketing', label: 'Email Campaign', desc: 'Subject line and body copy for your subscriber list', icon: MessageSquare, color: '#a855f7', placeholder: 'Describe the episode and what you want subscribers to do (listen, share, enrol in a course)' },
  { id: 'lesson', domain: 'learning', label: 'Lesson Summary', desc: 'Convert episode into a structured learning asset with reflection prompts', icon: GraduationCap, color: '#f59e0b', placeholder: 'Paste episode transcript or detailed show notes' },
  { id: 'quiz', domain: 'learning', label: 'Quiz Draft', desc: 'Generate 5 multiple-choice questions with correct answers and explanations', icon: CheckCircle, color: '#f59e0b', placeholder: 'Paste episode content or key learning objectives to base questions on' },
  { id: 'research', domain: 'research', label: 'Research Brief', desc: 'Extract evidence, key claims, and source suggestions from episode content', icon: Search, color: '#8899b0', placeholder: 'Paste episode transcript, notes, or topic description' },
];

const domainMeta: Record<string, { label: string; color: string; bg: string }> = {
  narrative:    { label: 'Narrative AI', color: '#00d4ff', bg: 'rgba(0,212,255,0.08)' },
  accessibility:{ label: 'Accessibility AI', color: '#10b981', bg: 'rgba(16,185,129,0.08)' },
  care:         { label: 'Care-Aware AI', color: '#f43f5e', bg: 'rgba(244,63,94,0.08)' },
  marketing:    { label: 'Marketing AI', color: '#a855f7', bg: 'rgba(168,85,247,0.08)' },
  learning:     { label: 'Learning AI', color: '#f59e0b', bg: 'rgba(245,158,11,0.08)' },
  research:     { label: 'Research AI', color: '#8899b0', bg: 'rgba(200,214,229,0.06)' },
};

const mockOutputs: Record<string, string> = {
  outline: `# Episode Outline: Dementia Care Communication

## Introduction (3 min)
- Host intro and episode framing
- Why language matters in dementia care
- Guest introduction: [Speech Therapist Name]

## Section 1: The Science of Language and Memory (10 min)
- How semantic memory differs from episodic memory
- Why familiar phrases reduce distress
- Research: "Communication in Dementia" — Bradford Dementia Group

## Section 2: Person-First Language in Practice (12 min)
- The difference between "dementia patient" and "person living with dementia"
- Practical phrase replacements (table of examples)
- Common staff errors and how to address them without blame

## Section 3: The Silence Paradox (8 min)
- The power of not filling the pause
- Active listening techniques for care environments
- Family carer perspectives

## Section 4: Policy and Training Implications (7 min)
- Embedding communication standards in care plans
- Training frameworks: SPECAL, Validation Therapy
- Digital tools supporting care communication

## Outro & CTA (3 min)
- Key takeaways summary
- Resources and transcript link
- Course upsell: WCS Dementia Care Certification`,

  social: `**LinkedIn:**
New episode exploring the language of dementia care.

Research shows that the words we choose don't just communicate — they shape trust, reduce distress, and affirm the dignity of people living with memory loss.

In this episode, a leading speech therapist breaks down:
→ Why "person living with dementia" changes everything
→ The pause technique that reduces care incidents
→ How families can adapt their language at home

Full episode + free transcript: [link]

#DementiaCare #PersonFirstLanguage #WorldClassScholars #MentalHealth

---

**Twitter/X Thread:**
Why does language matter so much in dementia care?

It's not just about words. It's about identity. 🧵

1/ People with dementia retain emotional memory long after semantic memory fades. The FEELING behind your words outlasts the content.

2/ "The patient refused medication" vs "She was distressed when the routine changed" — same event, completely different clinical framing.

3/ Person-first language isn't political correctness — it's accurate description of a human being.

4/ Our new episode dives deep with a speech therapist on practical replacements, the power of silence, and training frameworks.

Listen: [link]`,

  care_review: `# Care-Aware Language Review

## ✅ Phrases that work well
- "person living with dementia" — correctly uses person-first language
- "experiencing a period of distress" — clinical and non-judgmental
- "care partner" — collaborative framing

## ⚠️ Suggested improvements

| Original phrase | Issue | Suggested alternative |
|---|---|---|
| "dementia sufferer" | Defines person by condition; adds unnecessary suffering framing | "person living with dementia" |
| "she doesn't understand" | Assumes cognitive absence; dismissive | "she may interpret this differently" |
| "challenging behaviour" | Pathologises a communication signal | "distress response" or "unmet need" |
| "failed to comply" | Medical compliance framing; implies fault | "was unable to follow the instruction at that time" |
| "wandering" | Implies aimlessness; often has purpose | "walking with purpose" or "seeking orientation" |

## 🔴 High-priority flag
The phrase "these patients lose their sense of self" appears twice. While medically common, research suggests retained identity even in advanced dementia. Consider: "some people experience changes in how they express identity" — preserves personhood.

## Overall assessment
Content is largely care-aware. 3 high-priority and 4 moderate-priority edits recommended. No discriminatory language detected.`,
};

type Status = 'idle' | 'running' | 'done' | 'error';

export default function AIStudio() {
  const [activeTool, setActiveTool] = useState<Tool>(tools[0]);
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [filterDomain, setFilterDomain] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);

  const filteredTools = filterDomain ? tools.filter(t => t.domain === filterDomain) : tools;
  const domains = Object.keys(domainMeta);

  async function run() {
    if (!input.trim()) return;
    setStatus('running');
    setOutput('');
    setFeedback(null);
    await new Promise(r => setTimeout(r, 2200));
    const out = mockOutputs[activeTool.id] ?? `# ${activeTool.label} Output\n\nAI-generated content based on your input would appear here. This demonstrates the WCS AI library's ${domainMeta[activeTool.domain]?.label ?? 'AI'} capabilities, including trauma-aware language policies, accessibility-first formatting, and mission-aligned content generation.\n\nIn production, this connects to the prompt registry, model router, and guardrail policies configured for the World Class Scholars content domain.`;
    setOutput(out);
    setStatus('done');
  }

  function copyOutput() {
    navigator.clipboard.writeText(output).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function selectTool(tool: Tool) {
    setActiveTool(tool);
    setInput('');
    setOutput('');
    setStatus('idle');
    setFeedback(null);
  }

  const dm = domainMeta[activeTool.domain];

  return (
    <div className="flex h-[calc(100vh-56px)] overflow-hidden">
      {/* Tool sidebar */}
      <aside className="w-64 flex-shrink-0 flex flex-col overflow-hidden"
        style={{ background: 'rgba(9,11,16,0.8)', borderRight: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="p-4">
          <div className="text-xs font-semibold tracking-widest uppercase text-chrome-500 mb-3">AI Library</div>
          {/* Domain filter */}
          <div className="flex flex-wrap gap-1.5 mb-4">
            <button
              onClick={() => setFilterDomain(null)}
              className="text-[10px] font-semibold px-2 py-1 rounded-lg transition-smooth"
              style={{
                background: !filterDomain ? 'rgba(0,212,255,0.12)' : 'rgba(255,255,255,0.04)',
                color: !filterDomain ? '#00d4ff' : '#8899b0',
                border: `1px solid ${!filterDomain ? 'rgba(0,212,255,0.25)' : 'rgba(255,255,255,0.06)'}`,
              }}>All</button>
            {domains.map(d => {
              const meta = domainMeta[d];
              const active = filterDomain === d;
              return (
                <button key={d} onClick={() => setFilterDomain(active ? null : d)}
                  className="text-[10px] font-semibold px-2 py-1 rounded-lg transition-smooth"
                  style={{
                    background: active ? `${meta.color}15` : 'rgba(255,255,255,0.04)',
                    color: active ? meta.color : '#8899b0',
                    border: `1px solid ${active ? meta.color + '30' : 'rgba(255,255,255,0.06)'}`,
                  }}>
                  {meta.label.replace(' AI', '')}
                </button>
              );
            })}
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-0.5">
          {filteredTools.map(tool => {
            const isActive = activeTool.id === tool.id;
            const meta = domainMeta[tool.domain];
            return (
              <button key={tool.id} onClick={() => selectTool(tool)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-smooth group"
                style={{
                  background: isActive ? `${tool.color}10` : 'transparent',
                  border: `1px solid ${isActive ? tool.color + '25' : 'transparent'}`,
                }}>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: isActive ? `${tool.color}18` : 'rgba(255,255,255,0.04)' }}>
                  <tool.icon className="w-3.5 h-3.5" style={{ color: isActive ? tool.color : '#8899b0' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold truncate" style={{ color: isActive ? '#c8d6e5' : '#8899b0' }}>{tool.label}</div>
                  {tool.badge && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded font-semibold"
                      style={{ background: 'rgba(244,63,94,0.12)', color: '#f43f5e' }}>{tool.badge}</span>
                  )}
                </div>
                {isActive && <div className="w-1 h-1 rounded-full flex-shrink-0" style={{ background: tool.color, boxShadow: `0 0 6px ${tool.color}` }} />}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main workspace */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Tool header */}
        <div className="flex items-center gap-4 px-6 py-4 flex-shrink-0"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'rgba(10,11,15,0.6)' }}>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: `${activeTool.color}12`, border: `1px solid ${activeTool.color}25` }}>
            <activeTool.icon className="w-5 h-5" style={{ color: activeTool.color }} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-chrome-100">{activeTool.label}</h2>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: dm?.bg, color: dm?.color }}>
                {dm?.label}
              </span>
              {activeTool.badge && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                  style={{ background: 'rgba(244,63,94,0.1)', color: '#f43f5e', border: '1px solid rgba(244,63,94,0.2)' }}>
                  {activeTool.badge}
                </span>
              )}
            </div>
            <p className="text-xs text-chrome-muted">{activeTool.desc}</p>
          </div>
          <div className="flex-1" />
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs"
            style={{ background: 'rgba(168,85,247,0.06)', border: '1px solid rgba(168,85,247,0.15)' }}>
            <div className="w-1.5 h-1.5 rounded-full bg-violet-400" />
            <span className="text-violet-400 font-medium">WCS AI Library v1.0</span>
          </div>
        </div>

        {/* Two-pane workspace */}
        <div className="flex-1 grid grid-cols-2 overflow-hidden">
          {/* Input pane */}
          <div className="flex flex-col overflow-hidden" style={{ borderRight: '1px solid rgba(255,255,255,0.05)' }}>
            <div className="flex items-center justify-between px-5 py-3 flex-shrink-0"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
              <span className="text-xs font-semibold text-chrome-500 tracking-widest uppercase">Input</span>
            </div>
            <textarea
              className="flex-1 resize-none p-5 text-sm text-chrome-200 leading-relaxed bg-transparent outline-none"
              style={{ caretColor: activeTool.color }}
              placeholder={activeTool.placeholder}
              value={input}
              onChange={e => setInput(e.target.value)}
            />
            <div className="flex items-center justify-between px-5 py-3 flex-shrink-0"
              style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
              <span className="text-xs text-chrome-500">{input.length} characters</span>
              <button
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-smooth disabled:opacity-40"
                disabled={!input.trim() || status === 'running'}
                onClick={run}
                style={{
                  background: input.trim() && status !== 'running'
                    ? `linear-gradient(135deg, ${activeTool.color} 0%, ${activeTool.color}99 100%)`
                    : 'rgba(255,255,255,0.05)',
                  color: input.trim() && status !== 'running' ? '#0a0b0f' : '#8899b0',
                  boxShadow: input.trim() && status !== 'running' ? `0 0 16px ${activeTool.color}40` : 'none',
                }}>
                {status === 'running' ? (
                  <><div className="w-4 h-4 border-2 border-graphite-200/30 border-t-graphite-200 rounded-full animate-spin" /> Generating...</>
                ) : (
                  <><Sparkles className="w-4 h-4" /> Generate</>
                )}
              </button>
            </div>
          </div>

          {/* Output pane */}
          <div className="flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 flex-shrink-0"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
              <span className="text-xs font-semibold text-chrome-500 tracking-widest uppercase">Output</span>
              {status === 'done' && (
                <div className="flex items-center gap-2">
                  <button onClick={() => setFeedback('up')} className="p-1.5 rounded-lg transition-smooth"
                    style={{ background: feedback === 'up' ? 'rgba(16,185,129,0.12)' : 'rgba(255,255,255,0.04)', color: feedback === 'up' ? '#10b981' : '#8899b0' }}>
                    <ThumbsUp className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => setFeedback('down')} className="p-1.5 rounded-lg transition-smooth"
                    style={{ background: feedback === 'down' ? 'rgba(239,68,68,0.12)' : 'rgba(255,255,255,0.04)', color: feedback === 'down' ? '#ef4444' : '#8899b0' }}>
                    <ThumbsDown className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => run()} className="p-1.5 rounded-lg transition-smooth btn-ghost">
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={copyOutput} className="p-1.5 rounded-lg transition-smooth btn-ghost"
                    style={{ color: copied ? '#10b981' : undefined }}>
                    {copied ? <CheckCircle className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {status === 'idle' && (
                <div className="h-full flex flex-col items-center justify-center text-center gap-4">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                    style={{ background: `${activeTool.color}10`, border: `1px solid ${activeTool.color}20` }}>
                    <activeTool.icon className="w-6 h-6" style={{ color: activeTool.color, opacity: 0.5 }} />
                  </div>
                  <div>
                    <p className="text-chrome-muted text-sm mb-1">Enter your content and click Generate</p>
                    <p className="text-chrome-500 text-xs">Output will appear here with human-review options</p>
                  </div>
                </div>
              )}

              {status === 'running' && (
                <div className="h-full flex flex-col items-center justify-center gap-4">
                  <div className="relative">
                    <div className="w-12 h-12 rounded-full border-2 border-t-transparent animate-spin"
                      style={{ borderColor: `${activeTool.color}30`, borderTopColor: activeTool.color }} />
                    <div className="absolute inset-0 rounded-full opacity-20 animate-ping"
                      style={{ background: activeTool.color }} />
                  </div>
                  <div className="text-center">
                    <p className="text-chrome-200 text-sm font-medium">Generating with WCS AI Library</p>
                    <p className="text-chrome-500 text-xs mt-1">Applying guardrails and care-aware policies…</p>
                  </div>
                  <div className="flex gap-1 mt-2">
                    {['Checking language policies', 'Applying domain prompts', 'Formatting output'].map((step, i) => (
                      <div key={step} className="text-[10px] px-2 py-1 rounded-md"
                        style={{ background: 'rgba(255,255,255,0.04)', color: '#8899b0' }}>
                        <Clock className="w-2.5 h-2.5 inline mr-1" />{step}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {status === 'done' && output && (
                <div>
                  <div className="flex items-center gap-2 mb-4 pb-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <div className="w-5 h-5 rounded-full flex items-center justify-center" style={{ background: 'rgba(16,185,129,0.12)' }}>
                      <CheckCircle className="w-3 h-3 text-success" />
                    </div>
                    <span className="text-xs text-success font-medium">Generated — review before publishing</span>
                  </div>
                  <div className="whitespace-pre-wrap text-sm text-chrome-200 leading-relaxed font-mono">
                    {output}
                  </div>
                  {activeTool.domain === 'care' && (
                    <div className="mt-6 flex items-start gap-3 p-4 rounded-xl"
                      style={{ background: 'rgba(244,63,94,0.05)', border: '1px solid rgba(244,63,94,0.15)' }}>
                      <Shield className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <div className="text-xs font-semibold text-rose-400 mb-0.5">Human Review Required</div>
                        <p className="text-xs text-chrome-muted">Care-aware outputs must be reviewed by a qualified team member before publication. AI guardrails reduce risk but do not replace editorial judgment in health and disability contexts.</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {status === 'error' && (
                <div className="h-full flex flex-col items-center justify-center gap-3">
                  <AlertCircle className="w-10 h-10 text-danger opacity-50" />
                  <p className="text-chrome-muted text-sm">Generation failed. Please try again.</p>
                  <button className="btn-secondary text-sm" onClick={run}>Retry</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
