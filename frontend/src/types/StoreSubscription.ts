export interface StoreSubscription {
  id: string;
  storeId: string;
  providerCustomerId?: string;
  providerSubscriptionId?: string;
  plan: string;
  status: string;
  currentPeriodEnd?: string;
  cancelAtPeriodEnd: boolean;
  createdAt: string;
  updatedAt: string;
}
