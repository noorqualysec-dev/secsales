import { useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';

export const useGoogleIntegration = () => {
    const [connected, setConnected] = useState(false);
    const [loading, setLoading] = useState(true);
    const [isConnecting, setIsConnecting] = useState(false);

    const fetchStatus = useCallback(async () => {
        try {
            const response = await api.get('/integrations/google/status');
            setConnected(Boolean(response.data?.connected));
        } catch (error) {
            console.error('Failed to fetch Google status:', error);
            setConnected(false);
        } finally {
            setLoading(false);
        }
    }, []);

    const connect = useCallback(async (openInNewTab: boolean | unknown = true) => {
        const inNewTab = typeof openInNewTab === 'boolean' ? openInNewTab : true;
        try {
            setIsConnecting(true);
            const response = await api.get('/auth/google/start');
            const authUrl = response.data?.authUrl;
            if (authUrl) {
                if (inNewTab && typeof window !== 'undefined') {
                    const win = window.open(authUrl, '_blank');
                    if (!win) {
                        window.location.href = authUrl;
                    }
                } else if (typeof window !== 'undefined') {
                    window.location.href = authUrl;
                }
            }
        } catch (error) {
            console.error('Failed to start Google auth:', error);
        } finally {
            setIsConnecting(false);
        }
    }, []);

    const disconnect = useCallback(async () => {
        try {
            await api.post('/integrations/google/disconnect');
            setConnected(false);
        } catch (error) {
            console.error('Failed to disconnect Google:', error);
        }
    }, []);

    useEffect(() => {
        fetchStatus();

        if (typeof window === 'undefined') return;

        const handleFocus = () => {
            fetchStatus();
        };

        window.addEventListener('focus', handleFocus);
        return () => {
            window.removeEventListener('focus', handleFocus);
        };
    }, [fetchStatus]);

    return { connected, loading, isConnecting, connect, disconnect, refetch: fetchStatus };
};