import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/user/getProfile')
            .then(res => setUser(res.data))
            .catch(() => setUser(null))
            .finally(() => setLoading(false));
    }, []);

    const login = async (emailId, password) => {
        const res = await api.post('/user/login', { emailId, password });
        setUser(res.data);
        return res.data;
    };

    const register = async (firstName, emailId, password) => {
        const res = await api.post('/user/register', { firstName, emailId, password });
        setUser(res.data);
        return res.data;
    };

    const logout = async () => {
        try {
            await api.post('/user/logout');
        } finally {
            setUser(null);
        }
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}
