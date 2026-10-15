import { Button } from './ui/button';
import { useGoogleIntegration } from '../hooks/useGoogleIntegration';

export const GoogleConnectButton = () => {
    const { connected, loading, connect, disconnect } = useGoogleIntegration();

    return (
        <Button
            loading={loading}
            variant={connected ? "outline" : "default"}
            onClick={connected ? () => disconnect() : () => connect()}
        >
            {connected ? 'Disconnect Google' : 'Connect Google'}
        </Button>
    );
};