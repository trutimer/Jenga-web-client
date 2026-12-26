import { ref } from 'vue';
import { api } from '../services/api';
import { showToast } from '../services/toastService';
import type { AppUser, UserCreateRequest, UserUpdateRequest, StoreBranch, CashierShift, ShiftDetail, Permission, UserPermissionsResponse } from '../models/types';

export function useUserViewModel() {
  const users = ref<AppUser[]>([]);
  const branches = ref<StoreBranch[]>([]);
  const isLoading = ref(false);

  const fetchUsers = async (storeId?: string, branchId?: string) => {
    isLoading.value = true;
    try {
      const params = new URLSearchParams();
      if (storeId) params.append('storeId', storeId);
      if (branchId) params.append('branchId', branchId);
      const queryString = params.toString() ? `?${params.toString()}` : '';
      const response = await api.get<any>(`/api/users${queryString}`);
      // The backend returns a Page<UserViewModel>, so users are in response.content
      users.value = response?.content || [];
    } catch (err: any) {
      console.error('Failed to fetch users:', err);
      showToast('Failed to load users: ' + (err.message || 'Server error'), 'error');
    } finally {
      isLoading.value = false;
    }
  };

  const fetchSupervisors = async (storeId?: string, branchId?: string): Promise<AppUser[]> => {
    try {
      const params = new URLSearchParams();
      if (storeId) params.append('storeId', storeId);
      if (branchId) params.append('branchId', branchId);
      const queryString = params.toString() ? `?${params.toString()}` : '';
      const response = await api.get<any>(`/api/users/supervisors${queryString}`, { suppressToast: true });
      const list = Array.isArray(response) ? response : (response?.content || []);
      return list;
    } catch (err: any) {
      console.error('Failed to fetch eligible supervisors:', err);
      return [];
    }
  };

  const fetchUserById = async (id: string): Promise<AppUser | null> => {
    isLoading.value = true;
    try {
      const user = await api.get<AppUser>(`/api/users/${id}`);
      return user || null;
    } catch (err: any) {
      console.error('Failed to fetch user details:', err);
      showToast('Failed to load user details.', 'error');
      return null;
    } finally {
      isLoading.value = false;
    }
  };

  const fetchUserPermissions = async (userId: string): Promise<string[]> => {
    try {
      const res = await api.get<UserPermissionsResponse>(`/api/users/${userId}/permissions`);
      return res?.permissions || [];
    } catch (err: any) {
      console.error('Failed to fetch user permissions:', err);
      showToast('Failed to load user permissions: ' + (err.message || 'Server error'), 'error');
      return [];
    }
  };

  const fetchPermissionsCatalog = async (): Promise<Permission[]> => {
    try {
      const catalog = await api.get<Permission[]>('/api/users/permissions/catalog');
      return catalog || [];
    } catch (err: any) {
      console.error('Failed to fetch permissions catalog:', err);
      showToast('Failed to load permissions catalog', 'error');
      return [];
    }
  };

  const updateUserPermissions = async (userId: string, permissions: string[]): Promise<boolean> => {
    isLoading.value = true;
    try {
      await api.put(`/api/users/${userId}/permissions`, { permissions });
      showToast('User permissions updated successfully', 'success');
      return true;
    } catch (err: any) {
      console.error('Failed to update user permissions:', err);
      showToast('Failed to update permissions: ' + (err.message || 'Server error'), 'error');
      return false;
    } finally {
      isLoading.value = false;
    }
  };

  const fetchShiftsByCashier = async (cashierId: string): Promise<CashierShift[]> => {
    isLoading.value = true;
    try {
      const response = await api.get<CashierShift[]>(`/api/shifts/cashier/${cashierId}`);
      return response || [];
    } catch (err: any) {
      console.error('Failed to fetch cashier shifts:', err);
      showToast('Failed to load cashier shifts: ' + (err.message || 'Server error'), 'error');
      return [];
    } finally {
      isLoading.value = false;
    }
  };

  const fetchShiftDetails = async (shiftId: string): Promise<ShiftDetail | null> => {
    isLoading.value = true;
    try {
      const response = await api.get<ShiftDetail>(`/api/shifts/${shiftId}`);
      return response || null;
    } catch (err: any) {
      console.error('Failed to fetch shift details:', err);
      showToast('Failed to load shift details: ' + (err.message || 'Server error'), 'error');
      return null;
    } finally {
      isLoading.value = false;
    }
  };

  const fetchBranches = async () => {
    const storeId = localStorage.getItem('storeId');
    if (!storeId || storeId === 'null') return;
    
    try {
      const response = await api.get<StoreBranch[]>(`/api/stores/${storeId}/branches`);
      branches.value = response || [];
    } catch (err: any) {
      console.error('Failed to fetch branches:', err);
      showToast('Failed to load branches', 'error');
    }
  };

  const createUser = async (request: UserCreateRequest): Promise<boolean> => {
    try {
      await api.post('/api/users', request);
      showToast('User created successfully', 'success');
      await fetchUsers();
      return true;
    } catch (err: any) {
      console.error('Failed to create user:', err);
      showToast('Failed to create user: ' + (err.message || 'Server error'), 'error');
      return false;
    }
  };

  const updateUser = async (id: string, request: UserUpdateRequest): Promise<AppUser> => {
    const updated = await api.put<AppUser>(`/api/users/${id}`, request, { suppressToast: true });
    showToast('User profile updated successfully', 'success');
    const idx = users.value.findIndex(u => u.id === id);
    if (idx !== -1 && updated) {
      users.value[idx] = { ...users.value[idx], ...updated };
    }
    return updated;
  };

  const blockUser = async (id: string): Promise<boolean> => {
    try {
      await api.post(`/api/users/${id}/block`, {});
      showToast('User deactivated successfully', 'success');
      await fetchUsers();
      return true;
    } catch (err: any) {
      console.error('Failed to deactivate user:', err);
      showToast('Failed to deactivate user: ' + (err.message || 'Server error'), 'error');
      return false;
    }
  };

  const unblockUser = async (id: string): Promise<boolean> => {
    try {
      await api.post(`/api/users/${id}/unblock`, {});
      showToast('User activated successfully', 'success');
      await fetchUsers();
      return true;
    } catch (err: any) {
      console.error('Failed to activate user:', err);
      showToast('Failed to activate user: ' + (err.message || 'Server error'), 'error');
      return false;
    }
  };

  const deleteUser = async (id: string): Promise<boolean> => {
    try {
      await api.delete(`/api/users/${id}`);
      showToast('User deleted successfully', 'success');
      await fetchUsers();
      return true;
    } catch (err: any) {
      console.error('Failed to delete user:', err);
      showToast('Failed to delete user: ' + (err.message || 'Server error'), 'error');
      return false;
    }
  };

  const setSupervisorPin = async (userId: string, pin: string): Promise<boolean> => {
    isLoading.value = true;
    try {
      await api.put(`/api/users/${userId}/supervisor-pin`, { pin });
      showToast('Supervisor PIN updated successfully', 'success');
      return true;
    } catch (err: any) {
      console.error('Failed to set supervisor PIN:', err);
      showToast('Failed to set supervisor PIN: ' + (err.message || 'Server error'), 'error');
      return false;
    } finally {
      isLoading.value = false;
    }
  };

  return {
    users,
    branches,
    isLoading,
    fetchUsers,
    fetchSupervisors,
    fetchUserById,
    fetchUserPermissions,
    fetchPermissionsCatalog,
    updateUserPermissions,
    fetchShiftsByCashier,
    fetchShiftDetails,
    fetchBranches,
    createUser,
    updateUser,
    blockUser,
    unblockUser,
    deleteUser,
    setSupervisorPin
  };
}
