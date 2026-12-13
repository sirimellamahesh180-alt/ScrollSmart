export type AdminRole = "manager" | "superAdmin";

export interface AdminIdentity {
  uid: string;
  role: AdminRole;
  active: boolean;
}

export interface FirebaseConfiguration {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export interface PlanPrice {
  id: string;
  name: "Basic" | "Standard" | "Premium";
  amountInPaise: number;
  billingPeriod: string | null;
}

export const initialPlanPrices: readonly PlanPrice[] = [
  { id: "basic", name: "Basic", amountInPaise: 24_900, billingPeriod: null },
  { id: "standard", name: "Standard", amountInPaise: 65_000, billingPeriod: null },
  { id: "premium", name: "Premium", amountInPaise: 132_500, billingPeriod: null },
];
