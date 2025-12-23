'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { fetchAndActivate, getValue } from 'firebase/remote-config';
import { remoteConfig } from './firebase';

interface ThemeConfig {
    primaryColor: string;
    fontFamily: string;
    animationSpeed: number;
    lensScale: number;
}

const defaultConfig: ThemeConfig = {
    primaryColor: '#6200EE',
    fontFamily: 'Inter, sans-serif',
    animationSpeed: 300,
    lensScale: 2.5,
};

const RemoteConfigContext = createContext<ThemeConfig>(defaultConfig);

export const RemoteConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [config, setConfig] = useState<ThemeConfig>(defaultConfig);

    useEffect(() => {
        if (!remoteConfig) return;
        const rc = remoteConfig;

        const fetchConfig = async () => {
            try {
                await fetchAndActivate(rc);

                const newConfig = {
                    primaryColor: getValue(rc, 'primary_color').asString() || defaultConfig.primaryColor,
                    fontFamily: getValue(rc, 'font_family_main').asString() || defaultConfig.fontFamily,
                    animationSpeed: getValue(rc, 'animation_speed_ms').asNumber() || defaultConfig.animationSpeed,
                    lensScale: getValue(rc, 'lens_magnification_scale').asNumber() || defaultConfig.lensScale,
                };

                setConfig(newConfig);

                // Inject CSS variables
                document.documentElement.style.setProperty('--app-primary', newConfig.primaryColor);
                document.documentElement.style.setProperty('--app-font', newConfig.fontFamily);
                document.documentElement.style.setProperty('--transition-speed', `${newConfig.animationSpeed}ms`);

            } catch (err) {
                console.error("Failed to fetch remote config", err);
            }
        };

        fetchConfig();
    }, []);

    return (
        <RemoteConfigContext.Provider value={config}>
            {children}
        </RemoteConfigContext.Provider>
    );
};

export const useRemoteConfig = () => useContext(RemoteConfigContext);
