import SchemeManagerArtifact from './abi/SchemeManager.json';
import BeneficiaryRegistryArtifact from './abi/BeneficiaryRegistry.json';
import MerchantRegistryArtifact from './abi/MerchantRegistry.json';
import TreasuryArtifact from './abi/Treasury.json';

export const CONTRACT_ADDRESSES = {
  SchemeManager: "0xa513E6E4b8f2a923D98304ec87F64353C4D5C853",
  BeneficiaryRegistry: "0x2279B7A0a67DB372996a5FaB50D91eAA73d2eBe6",
  MerchantRegistry: "0x8A791620dd6260079BF849Dc5567aDC3F2FdC318",
  Treasury: "0x610178dA211FEF7D417bC0e6FeD39F05609AD788",
} as const;

export const ABIS = {
  SchemeManager: SchemeManagerArtifact.abi,
  BeneficiaryRegistry: BeneficiaryRegistryArtifact.abi,
  MerchantRegistry: MerchantRegistryArtifact.abi,
  Treasury: TreasuryArtifact.abi,
} as const;
