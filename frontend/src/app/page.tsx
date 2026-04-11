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
  Lock 
} from "lucide-react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Navbar */}
      <header className="fixed top-0 w-full z-50 border-b bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="bg-primary p-1.5 rounded-lg">
              <ShieldCheck className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold tracking-tight">FundChain</span>
          </div>
          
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
        <section className="relative overflow-hidden pt-24 pb-16 md:pt-32 md:pb-24">
          <div className="container mx-auto px-4 relative z-10">
            <div className="max-w-3xl mx-auto text-center">
              <Badge variant="outline" className="mb-4 py-1 px-3 border-primary/20 bg-primary/5 text-primary">
                Blockchain-Powered Welfare Distribution
              </Badge>
              <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6 bg-gradient-to-r from-foreground via-foreground/80 to-foreground/60 bg-clip-text text-transparent">
                Programmable Funds for <span className="text-primary italic">Absolute Trust</span>.
              </h1>
              <p className="text-xl text-muted-foreground mb-10 leading-relaxed">
                FundChain eliminates corruption, leaks, and delays in welfare schemes using programmable smart contracts that ensure funds reach the right hands for the right reasons.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/dashboard">
                  <Button size="lg" className="h-12 px-8 text-lg font-semibold rounded-full group">
                    Enter Application
                    <ChevronRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
                <Link href="#features">
                  <Button size="lg" variant="outline" className="h-12 px-8 text-lg font-semibold rounded-full">
                    Learn More
                  </Button>
                </Link>
              </div>
            </div>
          </div>
          
          {/* Decorative background elements */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10 pointer-events-none">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[128px]" />
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-[128px]" />
          </div>
        </section>

        {/* User Roles Section */}
        <section id="roles" className="py-20 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Choose Your Workflow</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Explore how FundChain simplifies and secures the welfare experience for every stakeholder.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Admin Card */}
              <Card className="relative overflow-hidden border-primary/10 hover:border-primary/30 transition-all hover:shadow-2xl hover:shadow-primary/5 group">
                <CardHeader>
                  <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Lock className="w-6 h-6 text-primary" />
                  </div>
                  <CardTitle className="text-2xl">Admin Control</CardTitle>
                  <CardDescription>Govern, allocate, and monitor welfare funds with precision.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 mb-6">
                    <li className="flex items-start text-sm">
                      <ChevronRight className="mr-2 w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span>Create custom welfare schemes</span>
                    </li>
                    <li className="flex items-start text-sm">
                      <ChevronRight className="mr-2 w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span>Multi-sig high-value approvals</span>
                    </li>
                    <li className="flex items-start text-sm">
                      <ChevronRight className="mr-2 w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span>Real-time fraud detection alerts</span>
                    </li>
                  </ul>
                  <Link href="/admin">
                    <Button className="w-full" variant="secondary">Go to Admin Dashboard</Button>
                  </Link>
                </CardContent>
              </Card>

              {/* Beneficiary Card */}
              <Card className="relative overflow-hidden border-blue-500/10 hover:border-blue-500/30 transition-all hover:shadow-2xl hover:shadow-blue-500/5 group">
                <CardHeader>
                  <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Users className="w-6 h-6 text-blue-500" />
                  </div>
                  <CardTitle className="text-2xl">Beneficiary Portal</CardTitle>
                  <CardDescription>Access and spend your welfare funds with ease and dignity.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 mb-6">
                    <li className="flex items-start text-sm">
                      <ChevronRight className="mr-2 w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                      <span>Gasless spending at verified stores</span>
                    </li>
                    <li className="flex items-start text-sm">
                      <ChevronRight className="mr-2 w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                      <span>Real-time expiry countdowns</span>
                    </li>
                    <li className="flex items-start text-sm">
                      <ChevronRight className="mr-2 w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                      <span>Secure DID-based identity verification</span>
                    </li>
                  </ul>
                  <Link href="/beneficiary">
                    <Button className="w-full" variant="secondary">Go to Beneficiary Portal</Button>
                  </Link>
                </CardContent>
              </Card>

              {/* Merchant Card */}
              <Card className="relative overflow-hidden border-emerald-500/10 hover:border-emerald-500/30 transition-all hover:shadow-2xl hover:shadow-emerald-500/5 group">
                <CardHeader>
                  <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Store className="w-6 h-6 text-emerald-500" />
                  </div>
                  <CardTitle className="text-2xl">Merchant Hub</CardTitle>
                  <CardDescription>Accept welfare tokens and claim funds instantly after validation.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 mb-6">
                    <li className="flex items-start text-sm">
                      <ChevronRight className="mr-2 w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>Whitelisted category-based payments</span>
                    </li>
                    <li className="flex items-start text-sm">
                      <ChevronRight className="mr-2 w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>Reputation-based trust scores</span>
                    </li>
                    <li className="flex items-start text-sm">
                      <ChevronRight className="mr-2 w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>On-chain service proof submission</span>
                    </li>
                  </ul>
                  <Link href="/merchant">
                    <Button className="w-full" variant="secondary">Go to Merchant Hub</Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section id="impact" className="py-20 border-t">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                { label: "Transparency", value: "100%", icon: ShieldCheck },
                { label: "Efficiency", value: "10x", icon: TrendingUp },
                { label: "Latency", value: "Instant", icon: Clock },
                { label: "Trust Score", value: "AAA", icon: ArrowRight },
              ].map((stat, i) => (
                <div key={i} className="flex flex-col items-center text-center p-6 border rounded-2xl bg-gradient-to-b from-background to-muted/20">
                  <stat.icon className="w-8 h-8 text-primary mb-4" />
                  <div className="text-4xl font-bold mb-1 tracking-tight">{stat.value}</div>
                  <div className="text-sm text-muted-foreground uppercase tracking-wider font-medium">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t py-12 bg-background">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0 text-sm text-muted-foreground">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5" />
              <span className="font-bold text-foreground">FundChain</span>
              <span>© 2026. Made for a more transparent future.</span>
            </div>
            <div className="flex space-x-6">
              <Link href="#" className="hover:text-primary">Docs</Link>
              <Link href="#" className="hover:text-primary">GitHub</Link>
              <Link href="#" className="hover:text-primary">Network Status</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
