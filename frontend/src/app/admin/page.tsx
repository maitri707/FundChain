"use client";

import React, { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import { 
  Plus, 
  Search, 
  Activity, 
  DollarSign, 
  Users as UsersIcon, 
  FileCheck 
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther } from "viem";
import { CONTRACT_ADDRESSES, ABIS } from "@/lib/contracts/config";
import { readContract } from "@wagmi/core";
import { useConfig } from "wagmi";

const CATEGORY_MAP = [
  "Food",
  "Healthcare",
  "Education",
  "Housing",
  "Agriculture",
  "Energy",
  "General"
];

export default function AdminPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [schemes, setSchemes] = useState<any[]>([]);
  
  const [newSchemeParams, setNewSchemeParams] = useState({
    name: "",
    category: "0",
    amount: "0.1",
    budget: "10",
    expiryDays: "30"
  });

  const { address, isConnected } = useAccount();
  const config = useConfig();
  
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash });

  // Read Stats
  const { data: statsData } = useReadContract({
    address: CONTRACT_ADDRESSES.Treasury as `0x${string}`,
    abi: ABIS.Treasury,
    functionName: 'getStats',
    watch: true
  }) as any;

  const { data: beneficiaryCount } = useReadContract({
    address: CONTRACT_ADDRESSES.BeneficiaryRegistry as `0x${string}`,
    abi: ABIS.BeneficiaryRegistry,
    functionName: 'beneficiaryCount',
    watch: true
  });

  const { data: schemeCount } = useReadContract({
    address: CONTRACT_ADDRESSES.SchemeManager as `0x${string}`,
    abi: ABIS.SchemeManager,
    functionName: 'schemeCount',
    watch: true
  });

  // Fetch all schemes
  useEffect(() => {
    async function fetchSchemes() {
      if (!schemeCount || Number(schemeCount) === 0) {
        setSchemes([]);
        return;
      }
      
      const count = Number(schemeCount);
      const fetchedSchemes = [];
      
      for (let i = 1; i <= count; i++) {
        try {
          const scheme = await readContract(config, {
            address: CONTRACT_ADDRESSES.SchemeManager as `0x${string}`,
            abi: ABIS.SchemeManager,
            functionName: 'getScheme',
            args: [BigInt(i)]
          }) as any;
          
          fetchedSchemes.push(scheme);
        } catch (err) {
          console.error("Failed to fetch scheme", i, err);
        }
      }
      
      setSchemes(fetchedSchemes);
    }
    
    fetchSchemes();
  }, [schemeCount, config, isConfirmed]);

  // Toast notifications for tx
  useEffect(() => {
    if (isConfirming) {
      toast.loading("Transaction is processing...", { id: "tx-loading" });
    }
    if (isConfirmed) {
      toast.dismiss("tx-loading");
      toast.success("Transaction confirmed successfully!");
      setIsCreateOpen(false);
    }
  }, [isConfirming, isConfirmed]);

  const handleCreateScheme = () => {
    if (!newSchemeParams.name) return toast.error("Name is required");
    
    const expiryTimestamp = Math.floor(Date.now() / 1000) + (Number(newSchemeParams.expiryDays) * 86400);
    
    try {
      writeContract({
        address: CONTRACT_ADDRESSES.SchemeManager as `0x${string}`,
        abi: ABIS.SchemeManager,
        functionName: 'createScheme',
        args: [
          newSchemeParams.name,
          "Scheme Description", // Hardcoded description for now
          Number(newSchemeParams.category),
          parseEther(newSchemeParams.amount),
          parseEther(newSchemeParams.budget),
          BigInt(expiryTimestamp)
        ]
      });
    } catch (e) {
      toast.error("Failed to create scheme. Check console.");
      console.error(e);
    }
  };

  const treasuryBalance = statsData ? formatEther(statsData[0]) : "0";

  return (
    <DashboardLayout>
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[
          { label: "Total Treasury", value: `${Number(treasuryBalance).toFixed(2)} ETH`, icon: DollarSign, trend: "+12%" },
          { label: "Active Schemes", value: schemeCount ? Number(schemeCount).toString() : "0", icon: Activity, trend: "Stable" },
          { label: "Beneficiaries", value: beneficiaryCount ? Number(beneficiaryCount).toString() : "0", icon: UsersIcon, trend: "+5%" },
          { label: "Pending Approvals", value: "0", icon: FileCheck, trend: "Up to date" }, // Hardcoded for simplified UI
        ].map((stat, i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between space-y-0 pb-2">
                <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                <stat.icon className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground mt-1">
                <span className={stat.trend.startsWith("+") ? "text-emerald-500" : "text-amber-500"}>
                  {stat.trend}
                </span> from last month
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Active Welfare Schemes</h2>
          <p className="text-muted-foreground text-sm">Create and manage your programmable fund distributions.</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger render={<Button className="rounded-full" />}>
            <Plus className="mr-2 h-4 w-4" /> Create New Scheme
          </DialogTrigger>
          <DialogContent className="sm:max-w-[525px]">
            <DialogHeader>
              <DialogTitle>Create Welfare Scheme</DialogTitle>
              <DialogDescription>
                Define the rules for this scheme. Funds will be locked in smart contracts.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="name" className="text-right">Name</Label>
                <Input 
                  id="name" 
                  placeholder="e.g. COVID-19 Food Relief" 
                  className="col-span-3"
                  value={newSchemeParams.name}
                  onChange={(e) => setNewSchemeParams({...newSchemeParams, name: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="category" className="text-right">Category</Label>
                <Select 
                  value={newSchemeParams.category}
                  onValueChange={(val) => setNewSchemeParams({...newSchemeParams, category: val})}
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Food</SelectItem>
                    <SelectItem value="1">Healthcare</SelectItem>
                    <SelectItem value="2">Education</SelectItem>
                    <SelectItem value="3">Housing</SelectItem>
                    <SelectItem value="4">Agriculture</SelectItem>
                    <SelectItem value="5">Energy</SelectItem>
                    <SelectItem value="6">General</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="amount" className="text-right">Per Person (ETH)</Label>
                <Input 
                  id="amount" 
                  type="number" 
                  placeholder="0.1" 
                  className="col-span-3"
                  value={newSchemeParams.amount}
                  onChange={(e) => setNewSchemeParams({...newSchemeParams, amount: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="budget" className="text-right">Total Budget (ETH)</Label>
                <Input 
                  id="budget" 
                  type="number" 
                  placeholder="10" 
                  className="col-span-3"
                  value={newSchemeParams.budget}
                  onChange={(e) => setNewSchemeParams({...newSchemeParams, budget: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="expiry" className="text-right">Expiry (Days)</Label>
                <Input 
                  id="expiry" 
                  type="number" 
                  className="col-span-3"
                  value={newSchemeParams.expiryDays}
                  onChange={(e) => setNewSchemeParams({...newSchemeParams, expiryDays: e.target.value})}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" onClick={handleCreateScheme} disabled={isPending || isConfirming}>
                {isPending ? "Confirm in Wallet..." : isConfirming ? "Processing..." : "Initialize Scheme"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center space-x-2">
            <Search className="w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search schemes..." 
              className="max-w-xs border-none bg-transparent focus-visible:ring-0 px-0" 
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Scheme Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Budget</TableHead>
                <TableHead>Per Person</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {schemes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-4 text-muted-foreground">
                    No schemes created yet.
                  </TableCell>
                </TableRow>
              ) : schemes.map((scheme, i) => (
                <TableRow key={i}>
                  <TableCell className="font-medium">{scheme.name}</TableCell>
                  <TableCell>{CATEGORY_MAP[scheme.category]}</TableCell>
                  <TableCell>{formatEther(scheme.totalBudget)} ETH</TableCell>
                  <TableCell>{formatEther(scheme.amountPerBeneficiary)} ETH</TableCell>
                  <TableCell>
                    <Badge variant={scheme.active ? "default" : "secondary"}>
                      {scheme.active ? "Active" : "Closed"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
    </DashboardLayout>
  );
}
