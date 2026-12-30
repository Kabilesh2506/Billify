import React, { createContext, useState, useEffect, useContext } from 'react';
import api, { getErrorMessage } from '../utils/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Restore session: if a token is stored, validate it via /auth/me.
    const token = localStorage.getItem('billify_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api.get('/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => {
        localStorage.removeItem('billify_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (username, password) => {
    try {
      const res = await api.post('/auth/login', { username, password });
      localStorage.setItem('billify_token', res.data.access_token);
      const me = await api.get('/auth/me');
      setUser(me.data);
      return me.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, 'Invalid login credentials'));
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('billify_token');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
export default AuthContext;
