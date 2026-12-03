export type UserProfile = {
  id: string;
  vkId: string;
  groupCode: string | null;
  changeNotifications: boolean;
};

export interface UserRepository {
  getOrCreateUser(vkId: string): Promise<UserProfile>;
  setUserGroup(vkId: string, groupCode: string): Promise<UserProfile>;
  setChangeNotifications(vkId: string, enabled: boolean): Promise<void>;
}

export function createUserService(repository: UserRepository) {
  return {
    getOrCreateUser(vkId: string): Promise<UserProfile> {
      return repository.getOrCreateUser(normalizeVkId(vkId));
    },

    setUserGroup(vkId: string, groupCode: string): Promise<UserProfile> {
      const normalizedCode = groupCode.trim();
      if (!normalizedCode) {
        throw new Error('Group code is required.');
      }
      return repository.setUserGroup(normalizeVkId(vkId), normalizedCode);
    },

    setChangeNotifications(vkId: string, enabled: boolean): Promise<void> {
      if (typeof enabled !== 'boolean') {
        throw new Error('Notification setting must be true or false.');
      }
      return repository.setChangeNotifications(normalizeVkId(vkId), enabled);
    },
  };
}

function normalizeVkId(vkId: string): string {
  const value = vkId.trim();
  if (!/^[1-9]\d{0,19}$/.test(value)) {
    throw new Error('VK user ID must be a positive decimal integer.');
  }
  return value;
}
