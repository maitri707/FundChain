"use client";

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from 'recharts';
import { Zap, Wrench, Brain, Database, Building2, Flame, Plus, Minus, Network, Lock, FileCheck, ShieldCheck, Cpu } from 'lucide-react';

interface Metric {
  name: string;
  metric: string;
  target: string;
}

const metrics: Metric[] = [
  {
    name: 'End-to-End Transparency',
    metric: 'Blockchain Auditability',
    target: '100% on-chain public tracking'
  },
  {
    name: 'Claim Verification',
    metric: 'Gemini AI Analysis',
    target: '<3s receipt data extraction'
  },
  {
    name: 'Role-Based Access',
    metric: 'Admin, Beneficiary, Merchant',
    target: 'Zero unauthorized fund access'
  },
  {
    name: 'Restricted Spending',
    metric: 'Escrow Control Logic',
    target: '0% leakage outside category'
  },
  {
    name: 'Decentralized Proof',
    metric: 'IPFS / Pinata Storage',
    target: 'Immutable receipt records'
  },
  {
    name: 'Transaction Security',
    metric: 'MetaMask / Ethers.js',
    target: '100% native Web3 signing'
  }
];

const CORE_REQUIREMENTS = [
  {
    title: "Targeted Welfare Delivery",
    description: "Ensure funds reach only verified individuals in specific categories without middleman cuts or delays."
  },
  {
    title: "Rule-Based Fund Usage",
    description: "Beneficiaries must only spend allocated funds at approved, whitelisted category merchants (e.g., Food only)."
  },
  {
    title: "Transparent & Auditable",
    description: "Every transaction, from the initial Treasury allocation to final merchant settlement, must be verifiable on-chain."
  },
  {
    title: "Zero Misuse Mechanisms",
    description: "The beneficiary never possesses actual ETH; the Smart Contract releases funds directly to merchants upon proof."
  },
  {
    title: "AI-Powered Automation",
    description: "Manual invoice review is inefficient. Automate bill verification using Gemini AI before admin approval."
  },
  {
    title: "Decentralized Proof",
    description: "All bills and receipts must be immutably stored on IPFS to ensure absolute proof of utilization."
  }
];

const RequirementCard = ({ title, description, className = "" }: { title: string, description: string, className?: string }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div
      className={`bg-white rounded-xl shadow-sm border-2 ${isOpen ? 'border-indigo-400/60 shadow-md bg-indigo-50/30' : 'border-indigo-100/60'} transition-all duration-300 overflow-hidden cursor-pointer hover:shadow-md hover:border-indigo-300/60 group ${className}`}
      onClick={() => setIsOpen(!isOpen)}
    >
      <div className="p-5 flex items-center justify-between gap-4">
        <h4 className={`font-bold text-lg leading-tight ${isOpen ? 'text-indigo-800' : 'text-slate-800'} group-hover:text-indigo-700 transition-colors`}>
          {title}
        </h4>
        <svg
          className={`w-5 h-5 text-indigo-400 transition-transform duration-300 transform flex-shrink-0 ${isOpen ? 'rotate-180' : 'rotate-0'}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      <div className={`px-5 overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'max-h-40 pb-5 opacity-100' : 'max-h-0 opacity-0'}`}>
        <p className="text-slate-600 text-sm leading-relaxed border-t border-indigo-100/60 pt-3">
          {description}
        </p>
      </div>
    </div>
  );
};

export default function PitchPage() {
  const [visibleBenchmarks, setVisibleBenchmarks] = useState<number[]>([]);
  const [isCrisisExpanded, setIsCrisisExpanded] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showJourney, setShowJourney] = useState(false);
  const problemRef = useRef<HTMLDivElement>(null);
  const requirementsRef = useRef<HTMLDivElement>(null);
  const benchmarksRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const solutionRef = useRef<HTMLDivElement>(null);
  const journeyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            if (entry.target === requirementsRef.current) {
              metrics.forEach((_, index) => {
                setTimeout(() => {
                  setVisibleBenchmarks((prev) => [...prev, index]);
                }, index * 200);
              });
            } else if (entry.target === resultsRef.current) {
              setShowResults(true);
            } else if (entry.target === journeyRef.current) {
              setShowJourney(true);
            }
          }
        });
      },
      { threshold: 0.2 }
    );

    if (problemRef.current) observer.observe(problemRef.current);
    if (requirementsRef.current) observer.observe(requirementsRef.current);
    if (benchmarksRef.current) observer.observe(benchmarksRef.current);
    if (resultsRef.current) observer.observe(resultsRef.current);
    if (solutionRef.current) observer.observe(solutionRef.current);
    if (journeyRef.current) observer.observe(journeyRef.current);

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/40 via-slate-50 to-indigo-50/40 font-sans">
      
      {/* Absolute top nav */}
      <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-center z-50">
        <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg">
                <Network className="w-6 h-6 text-white" />
            </div>
            <span className="font-bold text-xl text-slate-800">FundChain</span>
        </div>
        <Link href="/" className="px-5 py-2.5 bg-white text-indigo-600 font-semibold rounded-full shadow-sm hover:shadow-md transition-shadow border border-indigo-100">
            Back to Dashboard
        </Link>
      </div>

      {/* Hero Section */}
      <section className="relative min-h-screen flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 py-20 pt-32 sm:pt-36">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/50 to-transparent"></div>
        <div className="relative z-10 max-w-6xl mx-auto text-center space-y-8">
          <div className="mb-8 flex justify-center">
            <div className="w-48 h-48 sm:w-64 sm:h-64 bg-indigo-600 rounded-full shadow-2xl flex items-center justify-center animate-pulse">
                <Network className="w-24 h-24 sm:w-32 sm:h-32 text-white" />
            </div>
          </div>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-slate-900 leading-tight">
            Hello Judges!
          </h1>
          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-indigo-500/90 leading-tight">
            We are the Creators of FundChain
          </h2>
          <p className="text-xl sm:text-2xl text-slate-600 max-w-2xl mx-auto font-medium">
             Programmable Welfare Distribution System
          </p>
        </div>
        <div className="absolute bottom-10 left-1/2 transform -translate-x-1/2 animate-bounce">
          <svg className="w-6 h-6 text-indigo-500/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </div>
      </section>

      {/* Problem Statement Section */}
      <section ref={problemRef} className="py-20 px-4 sm:px-6 lg:px-8 bg-white" >
        <div className="max-w-4xl mx-auto">
          <h2 className="text-4xl sm:text-5xl font-bold text-slate-900 mb-12 text-center tracking-tight">
            The Challenge
          </h2>
          <div className="prose prose-lg max-w-none">
            <div className="bg-indigo-50/60 border-l-4 border-indigo-500/60 p-6 rounded-r-lg mb-8 transition-all duration-300 shadow-sm">
              <div
                className="flex items-center justify-between cursor-pointer group"
                onClick={() => setIsCrisisExpanded(!isCrisisExpanded)}
              >
                <div className="w-10"></div>
                <h3 className="text-2xl font-bold text-center text-slate-900 group-hover:text-indigo-700 transition-colors flex-1">
                  The Transparency & Efficiency Crisis in Welfare
                </h3>
                <button className="p-2 rounded-full hover:bg-indigo-200/50 text-indigo-600 transition-colors flex-shrink-0 w-10 flex justify-end">
                  {isCrisisExpanded ? (
                    <Minus className="w-6 h-6" strokeWidth={2.5} />
                  ) : (
                    <Plus className="w-6 h-6" strokeWidth={2.5} />
                  )}
                </button>
              </div>

              <div className={`overflow-hidden transition-all duration-500 ease-in-out ${isCrisisExpanded ? 'max-h-[500px] opacity-100 mt-4' : 'max-h-0 opacity-0'}`}>
                <div className="text-center px-4">
                  <p className="text-slate-700 mb-4">
                    Government welfare schemes often face massive inefficiencies, delays, and corruption in fund distribution due to manual processing, lack of transparency, and poor beneficiary verification.
                  </p>
                  <p className="text-slate-700 mb-4">
                    The gap between traditional welfare logic (where cash can be easily misused and transparency is low) and actual beneficiary needs is staggering. There is zero control over restricted spending.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6 text-slate-700">
              <h4 className="text-xl font-bold text-slate-900 text-center mb-6">Core Requirements Discussed</h4>
              <div className="grid md:grid-cols-2 gap-4 items-start">
                {CORE_REQUIREMENTS.map((req, index) => (
                  <RequirementCard
                    key={index}
                    title={req.title}
                    description={req.description}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Requirements Section */}
      <section ref={requirementsRef} className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-white to-indigo-50/40" >
        <div className="max-w-6xl mx-auto">
          <h2 className="text-4xl sm:text-5xl font-bold text-slate-900 mb-8 text-center tracking-tight">
            You Know That...
          </h2>
          <p className="text-3xl sm:text-4xl font-semibold text-center text-slate-600 mb-16 tracking-tight">
            Ensuring Trust is Hard
          </p>

          <div ref={benchmarksRef} className="grid md:grid-cols-2 gap-6">
            {metrics.map((benchmark, index) => (
              <div
                key={index}
                className={`bg-white rounded-xl shadow-md p-6 border-l-4 border-indigo-500/80 transform transition-all duration-500 ${visibleBenchmarks.includes(index)
                  ? 'opacity-100 translate-x-0'
                  : 'opacity-0 -translate-x-10'
                  }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-slate-800 mb-2">
                      {benchmark.name}
                    </h3>
                    <p className="text-slate-500 text-sm mb-2 font-medium">
                      Mechanism: <span className="text-slate-700">{benchmark.metric}</span>
                    </p>
                    <p className="text-indigo-600/90 font-semibold bg-indigo-50 inline-block px-3 py-1 rounded-full text-sm">
                      Target: {benchmark.target}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Results Section */}
      <section ref={resultsRef} className="py-32 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-indigo-50/40 to-white" >
        <div className="max-w-6xl mx-auto text-center">
          <div className={`transform transition-all duration-1000 ${showResults ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
            }`}>
            <h2 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-indigo-500/80 mb-8 tracking-tight">
              And Guess What,
            </h2>
            <h2 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-slate-900 mb-16 tracking-tight">
              We Built The Future!!
            </h2>
          </div>
        </div>
      </section>

      {/* Solution Introduction */}
      <section ref={solutionRef} className="py-20 px-4 sm:px-6 lg:px-8 bg-white" >
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl sm:text-5xl font-bold text-slate-900 mb-6 tracking-tight">
              Introducing FundChain
            </h2>
            <p className="text-2xl sm:text-2xl font-medium text-slate-600 mb-4 max-w-3xl mx-auto">
              A programmable welfare system merging Blockchain trust with AI intelligence.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 mb-12">
            <div className="bg-gradient-to-br from-indigo-50/60 to-blue-50/60 rounded-2xl p-8 shadow-xl border border-indigo-100/80 hover:shadow-2xl transition-shadow duration-300">
              <div className="mb-6 bg-white w-16 h-16 rounded-xl flex items-center justify-center shadow-sm">
                <ShieldCheck className="w-8 h-8 text-indigo-600" strokeWidth={2} />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-4">
                Blockchain Powered Escrow
              </h3>
              <p className="text-slate-600 text-lg mb-4 leading-relaxed font-medium">
                Uses customized <strong className="text-indigo-600">Smart Contracts</strong> to lock funds in Escrow.
              </p>
              <p className="text-slate-600 text-lg leading-relaxed font-medium">
                Eliminates the "Cash Misuse" problem completely. Beneficiaries only authorize, the <strong className="text-indigo-600">Blockchain pays the Merchant</strong> directly.
              </p>
            </div>

            <div className="bg-gradient-to-br from-purple-50/60 to-indigo-50/60 rounded-2xl p-8 shadow-xl border border-indigo-100/80 hover:shadow-2xl transition-shadow duration-300">
              <div className="mb-6 bg-white w-16 h-16 rounded-xl flex items-center justify-center shadow-sm">
                <Cpu className="w-8 h-8 text-indigo-600" strokeWidth={2} />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-4">
                AI Driven Verification
              </h3>
              <p className="text-slate-600 text-lg mb-4 leading-relaxed font-medium">
                Powered by <strong className="text-indigo-600">Google Generative AI (Gemini)</strong> for real-time proof-of-utilization checks.
              </p>
              <p className="text-slate-600 text-lg leading-relaxed font-medium">
                Extracts amounts, categorizes merchants, and flags frauds instantly before an Admin approves to release Funds on-chain.
              </p>
            </div>
          </div>

          <div className="bg-gradient-to-r from-indigo-500 to-blue-600 rounded-2xl p-8 shadow-2xl text-center border-4 border-indigo-200/40 relative overflow-hidden">
             <div className="absolute top-0 right-0 p-8 opacity-10">
                <Network className="w-48 h-48 text-white" />
             </div>
             <div className="relative z-10">
                <h3 className="text-3xl font-bold text-white mb-4">
                Next.js + Solidity + Wagmi + Gemini
                </h3>
                <p className="text-xl text-indigo-100 font-medium tracking-wide">
                Seamless full-stack integration to solve real world problems.
                </p>
            </div>
          </div>
        </div>
      </section>

      {/* Journey Section */}
      <section ref={journeyRef} className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-white to-indigo-50/40" >
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-bold text-slate-900 mb-6 tracking-tight">
              The Engine Under the Hood
            </h2>
            <p className="text-xl sm:text-2xl text-slate-500 font-medium">
              We pushed Web3 past the wallet layer...
            </p>
          </div>

          {/* Stats Grid */}
          <div className={`grid grid-cols-2 md:grid-cols-4 gap-6 mb-16 transform transition-all duration-1000 ${showJourney ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
            }`}>
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 text-center border-t-4 border-t-indigo-500/80 hover:shadow-md transition-shadow duration-300">
              <div className="text-4xl font-black text-indigo-600/90 mb-2">3</div>
              <div className="text-slate-600 font-medium">Distinct Roles</div>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 text-center border-t-4 border-t-blue-500/80 hover:shadow-md transition-shadow duration-300">
              <div className="text-4xl font-black text-blue-600/90 mb-2">100%</div>
              <div className="text-slate-600 font-medium">On-chain Logic</div>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 text-center border-t-4 border-t-indigo-400/80 hover:shadow-md transition-shadow duration-300">
              <div className="text-4xl font-black text-indigo-500/90 mb-2">&lt;5s</div>
              <div className="text-slate-600 font-medium">AI Verification</div>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 text-center border-t-4 border-t-blue-400/80 hover:shadow-md transition-shadow duration-300">
              <div className="text-4xl font-black text-blue-500/90 mb-2">₹0</div>
              <div className="text-slate-600 font-medium">Middleman Loss</div>
            </div>
          </div>

          {/* Breakthroughs */}
          <div
            className={`mt-10 transform transition-all duration-1000 delay-500 ${showJourney ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
              }`}
          >
            <div className="bg-white rounded-3xl p-10 shadow-xl border border-indigo-100/80">
              <h3 className="text-3xl font-bold text-slate-800 mb-4 text-center tracking-tight">System Architecture</h3>
              <p className="text-slate-500 text-lg text-center mb-12 font-medium">
                Combining Ethereum Smart Contracts and AI to create an impenetrable loop.
              </p>

              {/* Data Layer & System Design Side by Side */}
              <div className="grid md:grid-cols-2 gap-8">
                <div className="bg-slate-50 rounded-2xl p-8 border border-slate-200">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center">
                        <Database className="w-6 h-6" strokeWidth={2} />
                    </div>
                    <h4 className="text-2xl font-bold text-slate-800 tracking-tight">Smart Contract Layer</h4>
                  </div>
                  <ul className="space-y-4 text-slate-600 font-medium">
                    <li className="flex items-start gap-3">
                      <Lock className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                      <span><strong>State Isolation:</strong> Strict registry validation before any transfer is emitted.</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <ShieldCheck className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                      <span><strong>OpenZeppelin RBAC:</strong> Used for role-based system administration protecting treasury arrays.</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Network className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                      <span>Hardhat EVM node testing providing localized deterministic logic prior to deployment.</span>
                    </li>
                  </ul>
                </div>

                <div className="bg-slate-50 rounded-2xl p-8 border border-slate-200">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center">
                        <Brain className="w-6 h-6" strokeWidth={2} />
                    </div>
                    <h4 className="text-2xl font-bold text-slate-800 tracking-tight">Verifiable Intelligence</h4>
                  </div>
                  <ul className="space-y-4 text-slate-600 font-medium">
                    <li className="flex items-start gap-3">
                      <FileCheck className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                      <span><strong>Gemini Multimodal:</strong> Automatically structures merchant invoices into rigid JSON evaluation data.</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Building2 className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                      <span><strong>IPFS / Pinata:</strong> Uploads physical receipt photos to decentralized permanent storage yielding CIDs.</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Lock className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                      <span>On-chain claim requests require matched payload metadata verified via standard Web3 signing.</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Closing Line */}
          <div className={`mt-24 text-center transform transition-all duration-1000 delay-[900ms] ${showJourney ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <div className="flex flex-col items-center justify-center gap-6">
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-500 leading-tight py-2 tracking-tight">
                "Welfare without corruption.<br />Transparency by design."
              </h2>
            </div>
          </div>

          {/* Navigation Buttons */}
          <div className={`mt-16 mb-8 transform transition-all duration-1000 delay-[1200ms] ${showJourney ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link
                href="/"
                className="bg-indigo-600 text-white font-bold px-8 py-4 rounded-full text-lg shadow-lg hover:shadow-indigo-500/25 hover:bg-indigo-700 transition-all duration-300 transform hover:scale-105"
              >
                Go to App Dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
