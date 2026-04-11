"use client";

import React from "react";
import Link from "next/link";
import { 
  ShieldCheck, 
  Users, 
  Store, 
  ArrowRight, 
  ChevronRight, 
  TrendingUp, 
  Clock, 
  Lock,
  Activity,
  CheckSquare,
  Smartphone,
  Wallet,
  Code,
  MessageCircle,
  Mail,
  Globe
} from "lucide-react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";

const containerVariants: any = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2
    }
  }
};

const itemVariants: any = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
};

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen font-sans border-none">
      {/* Navbar */}
      <header className="fixed top-0 w-full z-50 border-b-2 border-primary/20 bg-background/90 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-3">
            <img src="/icon.png" alt="FundChain Logo" className="w-8 h-8 md:w-9 md:h-9 object-contain rounded-none" />
            <span className="text-2xl md:text-3xl font-bold tracking-tight font-cursive text-primary">FundChain</span>
          </Link>
          
          <nav className="hidden md:flex items-center space-x-6 text-sm font-medium">
            <Link href="#features" className="hover:text-primary transition-colors">Features</Link>
            <Link href="#how-it-works" className="hover:text-primary transition-colors">How it Works</Link>
            <Link href="#impact" className="hover:text-primary transition-colors">Impact</Link>
          </nav>

          <div className="flex items-center space-x-4">
            <ConnectButton showBalance={false} chainStatus="icon" accountStatus="avatar" />
          </div>
        </div>
      </header>

      <main className="flex-grow pt-16">
        {/* Hero Section */}
        <section className="relative overflow-hidden h-[calc(100vh-4rem)] min-h-[600px] flex flex-col justify-center border-b border-primary/10">
          <div className="container mx-auto px-4 relative z-10">
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className="max-w-4xl mx-auto text-center"
            >
              <Badge variant="outline" className="mb-6 py-2 px-4 border-primary/50 bg-primary/10 text-primary font-mono rounded-none text-xs tracking-widest uppercase">
                Transparent Welfare Distribution
              </Badge>
              <h1 className="text-5xl md:text-6xl font-black tracking-tighter mb-6 text-foreground uppercase leading-tight">
                Empowering Citizens <br />
                <span className="text-primary font-cursive lowercase text-6xl md:text-[5.5rem] block mt-2 font-normal leading-tight">
                  with absolute trust
                </span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground mb-8 leading-relaxed font-sans max-w-2xl mx-auto border-l-4 border-primary/50 pl-6 md:pl-8 text-left">
                FundChain eliminates corruption, leaks, and delays in government welfare schemes using programmable smart contracts.<br/><br/>
                We ensure that every subsidized token reaches the right hands, to be spent at the right places, without intermediaries.
              </p>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.5 }}
                className="flex flex-col sm:flex-row items-center justify-center gap-6 mt-8"
              >
                <Link href="/dashboard">
                  <Button size="lg" className="h-14 px-10 text-lg font-bold rounded-none bg-primary text-primary-foreground border-2 border-primary hover:bg-transparent hover:text-primary transition-all uppercase tracking-widest font-mono group">
                    Enter Ecosystem
                    <ChevronRight className="ml-4 w-5 h-5 group-hover:translate-x-2 transition-transform" />
                  </Button>
                </Link>
                <Link href="#features">
                  <Button size="lg" variant="outline" className="h-14 px-10 text-lg font-bold rounded-none border-foreground/30 hover:border-foreground transition-all uppercase tracking-widest font-mono">
                    Discover How
                  </Button>
                </Link>
              </motion.div>
            </motion.div>
          </div>
          
          {/* Subtle background element without glow */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10 pointer-events-none opacity-20 bg-[linear-gradient(to_right,#80808033_1px,transparent_1px),linear-gradient(to_bottom,#80808033_1px,transparent_1px)] bg-[size:4rem_4rem]">
          </div>
        </section>

        {/* Core Value Proposition (Added content) */}
        <section id="features" className="py-24 md:py-32 bg-background border-b border-primary/10 overflow-hidden">
          <div className="container mx-auto px-4 max-w-7xl">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-20 items-center mb-24">
              <motion.div 
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              >
                <h2 className="text-3xl md:text-4xl font-black uppercase mb-6 leading-tight">Restoring Faith in Public Aid</h2>
                <p className="text-muted-foreground text-base md:text-lg mb-8 leading-relaxed">
                  Traditional welfare systems suffer from misallocation and bureaucratic delays. FundChain utilizes decentralized verifiable identities and conditions-based token tracking. This means funds cannot be spoofed, hoarded, or spent on unapproved goods.
                </p>
                <ul className="space-y-4 font-mono text-sm md:text-base">
                  <li className="flex items-center">
                    <ShieldCheck className="w-6 h-6 text-primary mr-3" />
                    <span>Immutable Ledger for Public Audit</span>
                  </li>
                  <li className="flex items-center">
                    <Clock className="w-6 h-6 text-primary mr-3" />
                    <span>Instantmatic Disbursement Events</span>
                  </li>
                  <li className="flex items-center">
                    <Lock className="w-6 h-6 text-primary mr-3" />
                    <span>Zero-Knowledge Proof Identity Layers</span>
                  </li>
                </ul>
              </motion.div>
              <motion.div 
                initial={{ opacity: 0, x: 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.6, ease: "easeOut", delay: 0.2 }}
                className="bg-primary/5 border border-primary/20 p-8 md:p-12 h-full flex flex-col justify-center shadow-[8px_8px_0_var(--color-primary)]"
              >
                 <p className="font-cursive text-3xl md:text-4xl text-primary leading-relaxed md:leading-normal">
                   "A system where dignity is preserved and accountability is cryptographic. A new dawn for subsidized assistance."
                 </p>
              </motion.div>
            </div>

            {/* Extended Features Grid */}
            <motion.div 
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              {[
                { title: "Smart Contracts", desc: "Hard-coded rules ensure funds unlock only when specific conditions are met.", icon: Activity },
                { title: "Direct Transfers", desc: "No middle-men. Funds go directly from the Treasury to the verified Beneficiary's wallet.", icon: ArrowRight },
                { title: "Category Control", desc: "Tokens are earmarked for specific sectors (Food, Health, Education) and cannot be abused.", icon: CheckSquare },
                { title: "Instant Settlement", desc: "Merchants get compensated in fiat or stablecoins immediately upon valid token redemption.", icon: Wallet }
              ].map((feat, i) => (
                <motion.div variants={itemVariants} key={i} className="border-2 border-primary/20 p-6 hover:border-primary hover:-translate-y-1 transition-all bg-background">
                  <div className="w-10 h-10 bg-primary/10 flex items-center justify-center border border-primary/50 mb-4">
                    <feat.icon className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="font-mono font-bold uppercase mb-2 text-primary">{feat.title}</h3>
                  <p className="text-sm text-muted-foreground">{feat.desc}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="py-20 md:py-24 bg-muted/5 border-b border-primary/10">
          <div className="container mx-auto px-4 max-w-7xl">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              className="mb-16 text-center max-w-3xl mx-auto"
            >
              <h2 className="text-3xl md:text-4xl font-black uppercase mb-4 leading-tight bg-foreground text-background inline-block px-4 py-2 border-2 border-primary/50">How It Works</h2>
              <p className="text-muted-foreground text-base md:text-lg font-mono py-4 border-t border-b border-primary/20 mt-4">
                The lifecycle of a subsidized token, fully visible on the blockchain.
              </p>
            </motion.div>

            <motion.div 
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              className="relative"
            >
              {/* Connecting line for desktop */}
              <div className="hidden md:block absolute top-10 left-[12.5%] right-[12.5%] h-[2px] bg-primary/20 z-0" />
              
              <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                {[
                  { step: "01", title: "Allocation", icon: Lock, desc: "Government administrators or NGOs deploy a smart contract defining scheme rules, locking treasury funds, and whitelisting the wallets of verified beneficiaries." },
                  { step: "02", title: "Claiming", icon: Smartphone, desc: "Eligible citizens securely connect their digital wallets to the FundChain portal to view and claim their allocated welfare balances into their account." },
                  { step: "03", title: "Spending", icon: Store, desc: "Citizens visit a verified merchant (e.g., a grocery store for food stamps) and authorize a payment transfer directly from their wallet." },
                  { step: "04", title: "Clearance", icon: Activity, desc: "The Smart Contract validates the merchant's category. If approved, funds are deducted from the citizen and instantly settled in the merchant's account." }
                ].map((phase, i) => (
                  <motion.div variants={itemVariants} key={i} className="flex flex-col items-center text-center relative group">
                    {/* Number block */}
                    <div className="bg-background z-10 p-2 mb-2">
                       <div className="w-16 h-16 bg-primary/5 border-2 border-primary flex items-center justify-center rounded-none group-hover:bg-primary group-hover:text-background transition-colors duration-300">
                         <phase.icon className="w-7 h-7 text-primary group-hover:text-background" />
                       </div>
                    </div>
                    {/* Content */}
                    <div className="mt-4 border border-primary/10 bg-background/50 p-6 flex-1 shadow-sm group-hover:border-primary/40 group-hover:shadow-[4px_4px_0_var(--color-primary)] transition-all w-full relative">
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-background px-2 font-mono text-primary font-bold text-sm border border-primary/20">Phase {phase.step}</div>
                      <h3 className="text-lg font-black uppercase mb-3 mt-2">{phase.title}</h3>
                      <p className="text-muted-foreground text-sm leading-relaxed">{phase.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* User Roles Section */}
        <section id="roles" className="py-20 md:py-24 bg-muted/10 border-b border-primary/20">
          <div className="container mx-auto px-4">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.5 }}
              className="text-center mb-16 relative"
            >
              <h2 className="text-3xl md:text-4xl font-mono uppercase tracking-tight mb-4 bg-foreground text-background inline-block px-4 py-2 border-2 border-primary/50">Stakeholder Portals</h2>
              <p className="text-muted-foreground font-mono text-base md:text-lg max-w-2xl mx-auto border-t border-b border-primary/20 py-4">
                Select your designated role to enter the secure application framework.
              </p>
            </motion.div>

            <motion.div 
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              className="grid grid-cols-1 md:grid-cols-3 gap-8"
            >
              {/* Admin Card */}
              <motion.div variants={itemVariants}>
                <Card className="relative overflow-hidden rounded-none border-2 border-primary/20 bg-background hover:border-primary transition-all hover:-translate-y-2 group h-full">
                  <CardHeader className="border-b border-primary/10 bg-primary/5 p-6">
                    <div className="w-12 h-12 bg-primary/10 rounded-none border border-primary flex items-center justify-center mb-4 group-hover:bg-primary group-hover:text-background transition-colors">
                      <Lock className="w-6 h-6 text-primary group-hover:text-background transition-colors" />
                    </div>
                    <CardTitle className="text-xl font-sans font-bold uppercase tracking-wider">Administrators</CardTitle>
                    <CardDescription className="font-sans text-sm">Government & Agency personnel portal.</CardDescription>
                  </CardHeader>
                  <CardContent className="p-6">
                    <ul className="space-y-3 mb-6 font-sans text-sm text-muted-foreground">
                      <li className="flex items-start">
                        <ChevronRight className="text-primary w-4 h-4 mr-2 mt-0.5" />
                        <span>Configure custom welfare parameters</span>
                      </li>
                      <li className="flex items-start">
                        <ChevronRight className="text-primary w-4 h-4 mr-2 mt-0.5" />
                        <span>Multi-sig treasury funding</span>
                      </li>
                      <li className="flex items-start">
                        <ChevronRight className="text-primary w-4 h-4 mr-2 mt-0.5" />
                        <span>Real-time spending map & analytics</span>
                      </li>
                    </ul>
                    <Link href="/admin">
                      <Button className="w-full rounded-none font-mono uppercase border border-primary/50 hover:bg-primary/10 text-primary shadow-none bg-transparent h-12 text-sm">Access Portal &rarr;</Button>
                    </Link>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Beneficiary Card */}
              <motion.div variants={itemVariants}>
                <Card className="relative overflow-hidden rounded-none border-2 border-blue-500/20 bg-background hover:border-blue-500 transition-all hover:-translate-y-2 group h-full">
                  <CardHeader className="border-b border-blue-500/10 bg-blue-500/5 p-6">
                    <div className="w-12 h-12 bg-blue-500/10 rounded-none border border-blue-500 flex items-center justify-center mb-4 group-hover:bg-blue-500 group-hover:text-background transition-colors">
                      <Users className="w-6 h-6 text-blue-500 group-hover:text-background transition-colors" />
                    </div>
                    <CardTitle className="text-xl font-sans font-bold uppercase tracking-wider">Beneficiaries</CardTitle>
                    <CardDescription className="font-sans text-sm">Secure wallet to claim and spend assistance.</CardDescription>
                  </CardHeader>
                  <CardContent className="p-6">
                    <ul className="space-y-3 mb-6 font-sans text-sm text-muted-foreground">
                      <li className="flex items-start">
                        <ChevronRight className="text-blue-500 w-4 h-4 mr-2 mt-0.5" />
                        <span>Simple, gasless transactions</span>
                      </li>
                      <li className="flex items-start">
                        <ChevronRight className="text-blue-500 w-4 h-4 mr-2 mt-0.5" />
                        <span>Visible asset expiry tracking</span>
                      </li>
                      <li className="flex items-start">
                        <ChevronRight className="text-blue-500 w-4 h-4 mr-2 mt-0.5" />
                        <span>Cryptographic DID privacy</span>
                      </li>
                    </ul>
                    <Link href="/beneficiary">
                      <Button className="w-full rounded-none font-mono uppercase border border-blue-500/50 hover:bg-blue-500/10 text-blue-500 shadow-none bg-transparent h-12 text-sm">Access Portal &rarr;</Button>
                    </Link>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Merchant Card */}
              <motion.div variants={itemVariants}>
                <Card className="relative overflow-hidden rounded-none border-2 border-emerald-500/20 bg-background hover:border-emerald-500 transition-all hover:-translate-y-2 group h-full">
                  <CardHeader className="border-b border-emerald-500/10 bg-emerald-500/5 p-6">
                    <div className="w-12 h-12 bg-emerald-500/10 rounded-none border border-emerald-500 flex items-center justify-center mb-4 group-hover:bg-emerald-500 group-hover:text-background transition-colors">
                      <Store className="w-6 h-6 text-emerald-500 group-hover:text-background transition-colors" />
                    </div>
                    <CardTitle className="text-xl font-sans font-bold uppercase tracking-wider">Merchants</CardTitle>
                    <CardDescription className="font-sans text-sm">Whitelisted stores accepting welfare credits.</CardDescription>
                  </CardHeader>
                  <CardContent className="p-6">
                    <ul className="space-y-3 mb-6 font-sans text-sm text-muted-foreground">
                      <li className="flex items-start">
                        <ChevronRight className="text-emerald-500 w-4 h-4 mr-2 mt-0.5" />
                        <span>Category-filtered validations</span>
                      </li>
                      <li className="flex items-start">
                        <ChevronRight className="text-emerald-500 w-4 h-4 mr-2 mt-0.5" />
                        <span>Maintain network reputation scores</span>
                      </li>
                      <li className="flex items-start">
                        <ChevronRight className="text-emerald-500 w-4 h-4 mr-2 mt-0.5" />
                        <span>Seamless fiat gateway settlement</span>
                      </li>
                    </ul>
                    <Link href="/merchant">
                      <Button className="w-full rounded-none font-mono uppercase border border-emerald-500/50 hover:bg-emerald-500/10 text-emerald-500 shadow-none bg-transparent h-12 text-sm">Access Portal &rarr;</Button>
                    </Link>
                  </CardContent>
                </Card>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* Stats Section */}
        <section id="impact" className="py-20 md:py-24 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:4rem_4rem]">
          <div className="container mx-auto px-4 max-w-7xl">
            <motion.div 
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              className="grid grid-cols-2 lg:grid-cols-4 gap-6 md:gap-10"
            >
              {[
                { label: "Transparency", value: "100%", icon: ShieldCheck },
                { label: "Efficiency", value: "10x", icon: TrendingUp },
                { label: "Latency", value: "0ms", icon: Clock },
                { label: "Audit Rating", value: "A+", icon: ArrowRight },
              ].map((stat, i) => (
                <motion.div variants={itemVariants} key={i} className="flex flex-col items-center text-center p-6 md:p-8 border-2 border-primary/30 rounded-none bg-background hover:-translate-y-2 transition-transform shadow-[8px_8px_0_var(--color-primary)]">
                  <stat.icon className="w-10 h-10 text-primary mb-4" />
                  <div className="text-4xl md:text-5xl font-mono mb-3 tracking-tight uppercase font-bold">{stat.value}</div>
                  <div className="text-xs md:text-sm text-muted-foreground uppercase tracking-widest font-mono border-t-2 border-primary/20 pt-3 w-full">{stat.label}</div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-primary/20 bg-muted/10 font-sans pt-16 pb-8">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
            {/* Brand Column */}
            <div className="col-span-1 md:col-span-1">
              <Link href="/" className="flex items-center space-x-3 mb-6">
                <img src="/icon.png" alt="FundChain Logo" className="w-8 h-8 object-contain rounded-none grayscale opacity-80" />
                <span className="font-bold text-foreground font-cursive text-2xl">FundChain</span>
              </Link>
              <p className="text-muted-foreground text-sm leading-relaxed mb-6">
                Rebuilding trust in public welfare through transparent, condition-bound programmable tokens. Ensuring the right aid reaches the right people.
              </p>
              <div className="flex items-center space-x-4">
                <a href="#" className="w-10 h-10 border border-primary/20 flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-background transition-all">
                  <MessageCircle className="w-4 h-4" />
                </a>
                <a href="#" className="w-10 h-10 border border-primary/20 flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-background transition-all">
                  <Code className="w-4 h-4" />
                </a>
                <a href="#" className="w-10 h-10 border border-primary/20 flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-background transition-all">
                  <Mail className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Links Column 1 */}
            <div className="col-span-1 justify-self-start md:justify-self-center">
              <h4 className="font-mono uppercase font-bold text-foreground mb-6 tracking-wider text-sm">Platform</h4>
              <ul className="space-y-4 text-sm text-muted-foreground">
                <li><Link href="#features" className="hover:text-primary transition-colors">Features</Link></li>
                <li><Link href="#how-it-works" className="hover:text-primary transition-colors">How it Works</Link></li>
                <li><Link href="#impact" className="hover:text-primary transition-colors">Impact & Statistics</Link></li>
                <li><Link href="/dashboard" className="hover:text-primary transition-colors">Stakeholder Portals</Link></li>
              </ul>
            </div>

            {/* Links Column 2 */}
            <div className="col-span-1 justify-self-start md:justify-self-center">
              <h4 className="font-mono uppercase font-bold text-foreground mb-6 tracking-wider text-sm">Resources</h4>
              <ul className="space-y-4 text-sm text-muted-foreground">
                <li><Link href="#" className="hover:text-primary transition-colors">Documentation</Link></li>
                <li><Link href="#" className="hover:text-primary transition-colors">Smart Contract Audits</Link></li>
                <li><Link href="#" className="hover:text-primary transition-colors">Government Partnerships</Link></li>
                <li><Link href="#" className="hover:text-primary transition-colors">Help Center</Link></li>
              </ul>
            </div>

            {/* Status Column */}
            <div className="col-span-1 justify-self-start md:justify-self-end">
              <h4 className="font-mono uppercase font-bold text-foreground mb-6 tracking-wider text-sm">Network</h4>
              <div className="bg-background border border-primary/20 p-4 font-mono text-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-muted-foreground">Status:</span>
                  <span className="text-emerald-500 flex items-center"><span className="w-2 h-2 bg-emerald-500 rounded-full mr-2 animate-pulse"></span>Online</span>
                </div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-muted-foreground">Network:</span>
                  <span>Sepolia Testnet</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Version:</span>
                  <span>v1.0.0-beta</span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-primary/20 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-muted-foreground font-mono">
            <p>© {new Date().getFullYear()} FundChain Initiative. Open Source Welfare Protocol.</p>
            <div className="flex space-x-6">
              <Link href="#" className="hover:text-primary transition-colors">Privacy Policy</Link>
              <Link href="#" className="hover:text-primary transition-colors">Terms of Service</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
