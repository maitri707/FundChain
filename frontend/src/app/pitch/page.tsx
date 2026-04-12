"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Network, Database, Brain, Lock, ShieldCheck, FileCheck, Building2, Cpu, Plus, Minus, ArrowRight, ChevronRight, CheckSquare } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Metric {
  name: string;
  metric: string;
  target: string;
}

const metrics: Metric[] = [
  { name: 'End-to-End Transparency', metric: 'Blockchain Auditability', target: '100% on-chain tracking' },
  { name: 'Claim Verification', metric: 'Admin / On-chain Validation', target: 'Instant processing' },
  { name: 'Role-Based Access', metric: 'Admin, Beneficiary, Merchant', target: 'Zero unauthorized access' },
  { name: 'Restricted Spending', metric: 'Escrow Control Logic', target: '0% leakage' },
  { name: 'Decentralized Proof', metric: 'IPFS / Pinata Storage', target: 'Immutable records' },
  { name: 'Transaction Security', metric: 'MetaMask / Ethers.js', target: '100% Web3 signing' }
];

const CORE_REQUIREMENTS = [
  { title: "Targeted Welfare Delivery", description: "Ensure funds reach only verified individuals in specific categories without middleman cuts." },
  { title: "Rule-Based Fund Usage", description: "Beneficiaries must only spend allocated funds at approved, whitelisted category merchants." },
  { title: "Transparent & Auditable", description: "Every transaction, from Treasury allocation to merchant settlement, must be verifiable on-chain." },
  { title: "Zero Misuse Mechanisms", description: "The beneficiary never possesses actual ETH; the Smart Contract pays merchants directly." },
  { title: "Admin Verification", description: "Secure manual verification of claims by authorized administrators." },
  { title: "Decentralized Proof", description: "All bills and receipts must be immutably stored on IPFS for absolute proof." }
];

const RequirementCard = ({ title, description }: { title: string, description: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div
      className={`border-2 transition-all duration-300 cursor-pointer ${isOpen ? 'border-primary shadow-[4px_4px_0_var(--color-primary)] bg-primary/5' : 'border-primary/20 bg-background hover:border-primary/50'} p-0`}
      onClick={() => setIsOpen(!isOpen)}
    >
      <div className="p-6 flex items-center justify-between gap-4">
        <h4 className="font-mono font-bold uppercase text-foreground">{title}</h4>
        <div className="w-8 h-8 flex items-center justify-center border border-primary/30 bg-background">
            {isOpen ? <Minus className="w-4 h-4 text-primary" /> : <Plus className="w-4 h-4 text-primary" />}
        </div>
      </div>
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-6 pb-6 pt-2 border-t border-primary/10">
              <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const containerVariants: any = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.2 } }
};

const itemVariants: any = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
};

export default function PitchPage() {
  const [isCrisisExpanded, setIsCrisisExpanded] = useState(false);

  return (
    <div className="min-h-screen bg-background font-sans border-none overflow-x-hidden">
      
      {/* Absolute top nav */}
      <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-center z-50 border-b border-primary/10 bg-background/80 backdrop-blur-sm">
        <div className="flex items-center gap-3">
            <span className="font-bold text-xl uppercase tracking-tighter text-foreground">FundChain</span>
        </div>
        <Link href="/">
          <Button variant="outline" className="rounded-none border-primary/50 hover:bg-primary/10 text-primary uppercase font-mono tracking-widest h-10">
            Exit Pitch
          </Button>
        </Link>
      </div>

      {/* Grid Pattern Background */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10 pointer-events-none opacity-20 bg-[linear-gradient(to_right,#80808033_1px,transparent_1px),linear-gradient(to_bottom,#80808033_1px,transparent_1px)] bg-[size:4rem_4rem]" />

      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex flex-col items-center justify-center px-4 py-20 border-b border-primary/10">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="max-w-5xl mx-auto text-center space-y-8"
        >
          <div className="mb-12 flex justify-center">
            <div className="w-32 h-32 border-4 border-primary bg-primary/5 flex items-center justify-center overflow-hidden p-4">
                <img src="/icon.png" alt="FundChain Logo" className="w-full h-full object-contain" />
            </div>
          </div>
          <Badge variant="outline" className="mb-4 py-2 px-4 border-primary/50 bg-primary/10 text-primary font-mono rounded-none text-xs tracking-widest uppercase">
            Hackathon Pitch
          </Badge>
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black uppercase tracking-tighter text-foreground leading-none">
            Hello Judges! <br/>
            <span className="text-primary font-cursive lowercase text-5xl sm:text-6xl md:text-[6rem] mt-2 block font-normal leading-tight">
              we built FundChain.
            </span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto font-mono opacity-80 mt-6 border-l-2 border-r-2 border-primary/20 px-4">
             Programmable Welfare Distribution System.
          </p>
        </motion.div>
      </section>

      {/* Problem / Core Requirements Section */}
      <section className="py-24 bg-background border-b border-primary/10 relative">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="mb-16 text-center">
             <h2 className="text-3xl md:text-4xl font-black uppercase mb-4 leading-tight bg-foreground text-background inline-block px-4 py-2 border-2 border-primary/50">
               The Challenge
             </h2>
          </div>
          
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-start">
            <motion.div 
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              className="space-y-6"
            >
              <div 
                className="bg-primary/5 border border-primary/20 hover:border-primary p-6 cursor-pointer group shadow-[4px_4px_0_var(--color-primary)] transition-all"
                onClick={() => setIsCrisisExpanded(!isCrisisExpanded)}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-black uppercase text-foreground leading-tight">
                    The Transparency <br/><span className="text-primary">& Efficiency Crisis</span>
                  </h3>
                  <div className="w-10 h-10 bg-background border border-primary/50 flex items-center justify-center shrink-0">
                    {isCrisisExpanded ? <Minus className="w-5 h-5 text-primary" /> : <Plus className="w-5 h-5 text-primary" />}
                  </div>
                </div>

                <AnimatePresence>
                  {isCrisisExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-6 mt-6 border-t border-primary/20 text-muted-foreground font-mono text-sm leading-relaxed space-y-4">
                        <p>
                          Government welfare schemes often face massive inefficiencies, delays, and corruption due to manual processing, lack of transparency, and poor beneficiary verification.
                        </p>
                        <p>
                          The gap between traditional welfare logic (where cash can be misused) and actual beneficiary needs is staggering. Zero control over restricted spending.
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="border border-primary/20 p-8 text-center bg-background">
                 <p className="font-cursive text-3xl text-primary leading-relaxed">
                   "Welfare without corruption. Transparency by design."
                 </p>
              </div>
            </motion.div>

            <motion.div 
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-100px" }}
              className="space-y-4"
            >
              <h4 className="font-black uppercase tracking-widest text-sm mb-6 text-muted-foreground">Core Requirements</h4>
              {CORE_REQUIREMENTS.map((req, index) => (
                <motion.div variants={itemVariants} key={index}>
                  <RequirementCard title={req.title} description={req.description} />
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Metrics Section */}
      <section className="py-24 bg-muted/5 border-b border-primary/10">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-black uppercase text-foreground mb-4">
              Ensuring Trust is Hard
            </h2>
            <p className="text-primary font-mono lowercase tracking-widest">
              // but we solved it //
            </p>
          </div>

          <motion.div 
             variants={containerVariants}
             initial="hidden"
             whileInView="visible"
             viewport={{ once: true, margin: "-50px" }}
             className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {metrics.map((benchmark, index) => (
              <motion.div variants={itemVariants} key={index} className="border-2 border-primary/20 bg-background p-6 hover:-translate-y-1 transition-transform">
                <div className="flex flex-col h-full justify-between">
                  <div>
                    <h3 className="font-mono font-bold uppercase text-foreground border-b border-primary/20 pb-4 mb-4">
                      {benchmark.name}
                    </h3>
                    <p className="text-muted-foreground text-sm font-mono mb-6">
                      <span className="opacity-50">Mechanism:</span> {benchmark.metric}
                    </p>
                  </div>
                  <div className="bg-primary text-primary-foreground text-xs uppercase tracking-widest p-2 font-bold text-center">
                    {benchmark.target}
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Solutions / Mechanics */}
      <section className="py-24 bg-background border-b border-primary/10">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="mb-16 text-center max-w-3xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-black uppercase mb-4 leading-tight bg-foreground text-background inline-block px-4 py-2 border-2 border-primary/50">
               Introducing FundChain
             </h2>
             <p className="text-muted-foreground font-mono mt-6 border-y border-primary/20 py-4">
               A programmable welfare system merging Blockchain trust with absolute transparency.
             </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 mb-16">
            <motion.div 
               initial={{ opacity: 0, scale: 0.95 }}
               whileInView={{ opacity: 1, scale: 1 }}
               viewport={{ once: true }}
               className="border-2 border-primary/20 p-8 md:p-12 hover:border-primary shadow-[8px_8px_0_var(--color-primary)] bg-background transition-all"
            >
              <div className="w-16 h-16 bg-primary/10 flex items-center justify-center border border-primary/50 mb-8">
                <ShieldCheck className="w-8 h-8 text-primary" />
              </div>
              <h3 className="font-black text-2xl md:text-3xl uppercase mb-6 text-foreground">
                Blockchain Powered Escrow
              </h3>
              <p className="text-muted-foreground font-mono text-sm leading-relaxed space-y-4">
                Uses customized <span className="text-primary font-bold">Smart Contracts</span> to lock funds in Escrow. 
                <br/><br/>
                Eliminates the "Cash Misuse" problem. Beneficiaries only authorize, the <span className="text-primary font-bold">Blockchain pays the Merchant</span> directly.
              </p>
            </motion.div>

            <motion.div 
               initial={{ opacity: 0, scale: 0.95 }}
               whileInView={{ opacity: 1, scale: 1 }}
               viewport={{ once: true }}
               transition={{ delay: 0.2 }}
               className="border-2 border-primary/20 p-8 md:p-12 hover:border-primary shadow-[8px_8px_0_var(--color-foreground)] bg-background transition-all"
            >
              <div className="w-16 h-16 bg-primary flex items-center justify-center mb-8 border border-foreground/20">
                <FileCheck className="w-8 h-8 text-primary-foreground" />
              </div>
              <h3 className="font-black text-2xl md:text-3xl uppercase mb-6 text-foreground">
                Admin Driven Verification
              </h3>
              <p className="text-muted-foreground font-mono text-sm leading-relaxed space-y-4">
                Powered by <span className="text-primary font-bold">cryptographic proofs</span> and rigorous admin oversight.
                <br/><br/>
                Ensures accurate amounts, categorizes merchants, and flags frauds before an Admin approves to release Funds on-chain.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Architecture Deep Dive */}
      <section className="py-24 bg-background">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-black uppercase text-foreground mb-4">
              The Engine Under the Hood
            </h2>
            <p className="text-primary font-mono lowercase tracking-widest mb-16">
              we pushed Web3 past the wallet layer
            </p>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-20 font-mono">
              {[
                { val: "3", desc: "Distinct Roles" },
                { val: "100%", desc: "On-chain Logic" },
                { val: "100%", desc: "Verifiability" },
                { val: "$0", desc: "Middleman Loss" },
              ].map((stat, i) => (
                <div key={i} className="border-2 border-primary/20 p-6 text-center hover:border-primary transition-colors bg-primary/5">
                  <div className="text-3xl font-black text-primary mb-2">{stat.val}</div>
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">{stat.desc}</div>
                </div>
              ))}
            </div>
            
            <div className="bg-background border-2 border-primary/20 p-8 md:p-12 text-left">
              <h3 className="text-2xl font-black uppercase mb-10 text-center tracking-widest border-b border-primary/20 pb-4">System Architecture</h3>
              
              <div className="mb-12 flex justify-center">
                <img src="/sysarch.png" alt="System Architecture" className="w-full max-w-6xl border-2 border-primary/20" />
              </div>

              <div className="grid md:grid-cols-2 gap-10">
                <div className="space-y-6">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-10 h-10 border border-primary/50 flex items-center justify-center bg-primary/5">
                        <Database className="w-5 h-5 text-primary" />
                    </div>
                    <h4 className="text-xl font-bold uppercase tracking-widest">Smart Contract</h4>
                  </div>
                  <ul className="space-y-4 font-mono text-sm text-muted-foreground">
                    <li className="flex items-start gap-3">
                      <Lock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span><strong>State Isolation:</strong> Strict registry validation before transfers.</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span><strong>RBAC:</strong> Used for administration protecting treasury arrays.</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Network className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span>Hardhat EVM tests proving deterministic logic.</span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-6">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-10 h-10 border border-primary/50 flex items-center justify-center bg-primary/5">
                        <FileCheck className="w-5 h-5 text-primary" />
                    </div>
                    <h4 className="text-xl font-bold uppercase tracking-widest">Verifiable Proofs</h4>
                  </div>
                  <ul className="space-y-4 font-mono text-sm text-muted-foreground">
                    <li className="flex items-start gap-3">
                      <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span><strong>Admin Dashboard:</strong> Streamlines invoice and claim evaluation.</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Building2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span><strong>IPFS / Pinata:</strong> Receipt uploads to decentralized storage.</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <CheckSquare className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span>On-chain claims verified via standard Web3 signing.</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Tech Stack Table */}
            <div className="mt-16 bg-background border-2 border-primary/20 p-8 md:p-12 text-left">
              <h3 className="text-2xl font-black uppercase mb-10 text-center tracking-widest border-b border-primary/20 pb-4">Tech Stack</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-sm">
                  <thead>
                    <tr className="border-b-2 border-primary/20 bg-primary/5">
                      <th className="p-4 font-bold uppercase tracking-widest">Category</th>
                      <th className="p-4 font-bold uppercase tracking-widest">Technology</th>
                      <th className="p-4 font-bold uppercase tracking-widest">Purpose</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-primary/10 hover:bg-primary/5 transition-colors">
                      <td className="p-4 font-bold">Frontend</td>
                      <td className="p-4">Next.js, React, Tailwind CSS</td>
                      <td className="p-4 text-muted-foreground">User interface and application logic</td>
                    </tr>
                    <tr className="border-b border-primary/10 hover:bg-primary/5 transition-colors">
                      <td className="p-4 font-bold">Smart Contracts</td>
                      <td className="p-4">Solidity, Hardhat</td>
                      <td className="p-4 text-muted-foreground">On-chain logic, escrow, and registries</td>
                    </tr>
                    <tr className="border-b border-primary/10 hover:bg-primary/5 transition-colors">
                      <td className="p-4 font-bold">Web3 Integration</td>
                      <td className="p-4">Ethers.js / Viem, MetaMask</td>
                      <td className="p-4 text-muted-foreground">Blockchain interaction and wallet connection</td>
                    </tr>
                    <tr className="border-b border-primary/10 hover:bg-primary/5 transition-colors">
                      <td className="p-4 font-bold">Storage</td>
                      <td className="p-4">IPFS / Pinata</td>
                      <td className="p-4 text-muted-foreground">Decentralized storage for receipts and bills</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          
          <div className="mt-20 text-center pb-20">
             <Link href="/">
               <Button size="lg" className="h-16 px-12 text-lg font-bold rounded-none bg-primary text-primary-foreground border-2 border-primary hover:bg-transparent hover:text-primary transition-all uppercase tracking-widest font-mono group">
                 Back to App
               </Button>
             </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
