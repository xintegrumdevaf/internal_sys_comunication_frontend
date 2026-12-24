import type { TagItem } from "@/modules/tags/domain/tag";

export type ContractDto = {
  id: string;
  customerId: string;
  contractNumber: string;
  sector: string | null;
  oltName: string | null;
  pon: string | null;
  serial: string | null;
  routerModel: string | null;
  address?: string | null;
  status: string;
  createdAt: string;
};

const VISIBLE_CONTRACT_STATUSES = new Set(["ACTIVO", "ACTIVE", "CORTADO", "CORTESIA"]);

export function isVisibleContractStatus(status: string | null | undefined): boolean {
  if (!status) return false;
  const normalized = status
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return VISIBLE_CONTRACT_STATUSES.has(normalized);
}

export function filterVisibleContracts(contracts: ContractDto[] | null | undefined): ContractDto[] {
  if (!contracts || contracts.length === 0) return [];
  return contracts.filter((c) => isVisibleContractStatus(c.status));
}

export type CustomerDto = {
  id: string;
  fullName: string | null;
  waPhone: string | null;
  nationalId: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  tags: TagItem[];
  contracts: ContractDto[];
  lastMessageAt?: string | null;
  waProfileName?: string | null;
  conversationId?: string | null;
};

export type ListCustomersParams = {
  search?: string;
  tagId?: string;
  hasTags?: boolean;
  hasWhatsapp?: boolean;
  sortBy?: "recent" | "name_asc" | "name_desc" | "last_message";
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
};

export type ListCustomersResponse = {
  data: CustomerDto[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export type CreateCustomerPayload = {
  fullName: string;
  waPhone?: string | null;
  nationalId?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
  tagIds?: string[];
};

export type UpdateCustomerPayload = {
  fullName?: string | null;
  waPhone?: string | null;
  nationalId?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
  tagIds?: string[];
};

export type SyncIspResponse = {
  data: {
    customer: CustomerDto;
    contractsCount: number;
    syncedSectors: string[];
  };
};
