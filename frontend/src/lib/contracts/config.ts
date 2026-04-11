import SchemeManagerArtifact from './abi/SchemeManager.json';
import BeneficiaryRegistryArtifact from './abi/BeneficiaryRegistry.json';
import MerchantRegistryArtifact from './abi/MerchantRegistry.json';
import TreasuryArtifact from './abi/Treasury.json';

export const CONTRACT_ADDRESSES = {
  SchemeManager: "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9",
  BeneficiaryRegistry: "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9",
  MerchantRegistry: "0x5FC8d32690cc91D4c39d9d3abcBD16989F875707",
  Treasury: "0x0165878A594ca255338adfa4d48449f69242Eb8F",
} as const;

export const ABIS = {
  SchemeManager: SchemeManagerArtifact.abi,
  BeneficiaryRegistry: BeneficiaryRegistryArtifact.abi,
  MerchantRegistry: MerchantRegistryArtifact.abi,
  Treasury: TreasuryArtifact.abi,
} as const;
