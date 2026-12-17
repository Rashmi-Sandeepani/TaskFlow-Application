import { createContext, useContext, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

const loadStoredUser = () => {
  try {
    const raw = localStorage.getItem('taskflow_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem('taskflow_token'));

  const saveSession = (userData, jwtToken) => {
    localStorage.setItem('taskflow_user', JSON.stringify(userData));
    localStorage.setItem('taskflow_token', jwtToken);
    setUser(userData);
    setToken(jwtToken);
  };

  const register = async (formData) => {
    const { data } = await api.post('/auth/register', formData);
    return data.user;
  };

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    saveSession(data.user, data.token);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('taskflow_user');
    localStorage.removeItem('taskflow_token');
    setUser(null);
    setToken(null);
  };

  const updateUser = (updatedUser) => {
    const merged = { ...user, ...updatedUser };
    localStorage.setItem('taskflow_user', JSON.stringify(merged));
    setUser(merged);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        register,
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
