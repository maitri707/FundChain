import SchemeManagerArtifact from './abi/SchemeManager.json';
import BeneficiaryRegistryArtifact from './abi/BeneficiaryRegistry.json';
import MerchantRegistryArtifact from './abi/MerchantRegistry.json';
import TreasuryArtifact from './abi/Treasury.json';

export const CONTRACT_ADDRESSES = {
  SchemeManager: "0xbb658A505329630F964C049eFDcDaD8f5e0eD385",
  BeneficiaryRegistry: "0x0262818642cD972584D542aDe41e866aeaa80297",
  MerchantRegistry: "0x1b30427507ED5B00bDA29678B998E3355F2F92B5",
  Treasury: "0xAE51Fd4ffC10F9A05aF5979F5cd58a989B4989b3",
} as const;

export const ABIS = {
  SchemeManager: SchemeManagerArtifact.abi,
  BeneficiaryRegistry: BeneficiaryRegistryArtifact.abi,
  MerchantRegistry: MerchantRegistryArtifact.abi,
  Treasury: TreasuryArtifact.abi,
} as const;
