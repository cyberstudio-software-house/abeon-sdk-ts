import { createEcho } from '@abeon/sdk-ts/client';
import { withBase } from './base-path.js';

export interface ReverbProps {
    key: string;
    wsUrl: string;
}

type EchoInstance = ReturnType<typeof createEcho>;

let instance: EchoInstance | null = null;

export function echoFor(reverb: ReverbProps | null | undefined): EchoInstance | undefined {
    if (!reverb?.key || !reverb.wsUrl) {
        return undefined;
    }

    instance ??= createEcho({
        key: reverb.key,
        wsUrl: reverb.wsUrl,
        authEndpoint: withBase('/broadcasting/auth'),
    });

    return instance;
}
