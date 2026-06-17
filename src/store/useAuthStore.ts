import { create } from 'zustand';
import { storage } from '@/utils/storage';
import type { User, UserRole } from '@/services/types';
import { mockUsers } from '@/services/mockData';

const CURRENT_USER_KEY = 'current_user';
const USERS_KEY = 'users';

interface AuthState {
  currentUser: User | null;
  users: User[];
  loading: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  switchUser: (username: string, password: string) => Promise<boolean>;
  init: () => void;
  hasPermission: (allowedRoles: UserRole[]) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  currentUser: null,
  users: [],
  loading: false,

  init: () => {
    const users = storage.get<User[]>(USERS_KEY, null);
    if (!users) {
      storage.set(USERS_KEY, mockUsers);
      set({ users: mockUsers });
    } else {
      set({ users });
    }

    const savedUser = storage.get<User | null>(CURRENT_USER_KEY, null);
    if (savedUser) {
      set({ currentUser: savedUser });
    } else {
      const adminUser = mockUsers.find((u) => u.role === 'admin') || mockUsers[0];
      storage.set(CURRENT_USER_KEY, adminUser);
      set({ currentUser: adminUser });
    }
  },

  login: async (username: string, password: string) => {
    set({ loading: true });
    await new Promise((resolve) => setTimeout(resolve, 500));
    const users = get().users;
    const user = users.find((u) => u.username === username);
    if (user) {
      storage.set(CURRENT_USER_KEY, user);
      set({ currentUser: user });
      set({ loading: false });
      return true;
    }
    set({ loading: false });
    return false;
  },

  logout: () => {
    storage.remove(CURRENT_USER_KEY);
    set({ currentUser: null });
  },

  switchUser: async (username: string, password: string) => {
    return get().login(username, password);
  },

  hasPermission: (allowedRoles: UserRole[]) => {
    const user = get().currentUser;
    if (!user) return false;
    return allowedRoles.includes(user.role);
  },
}));
