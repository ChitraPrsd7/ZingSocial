export interface Login<T> {
    token: string;
    role: string;
    tenantId: string;
      data: T;
}