'use client';

import React, { useEffect, useState } from 'react';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useRemoteConfig } from '@/lib/remoteConfigContext';
import { ArrowLeft, BookOpen, Share2 } from 'lucide-react';
import Link from 'next/link';
import { HighlightableBlock } from './HighlightableBlock';
import { getSubscriptionStatus } from '@/lib/subscription';

interface Block {
    id: string;
    text: string;
    type: 'paragraph' | 'header' | 'list' | 'image_caption';
    semanticTag?: string;
}

export const ReaderView = ({ docId }: { docId: string }) => {
    const [blocks, setBlocks] = useState<Block[]>([]);
    const [loading, setLoading] = useState(true);
    const { fontFamily, primaryColor } = useRemoteConfig();
    const [isPremium, setIsPremium] = useState(false);
    const [hasAccess, setHasAccess] = useState(true);

    useEffect(() => {
        // Check sub status (mock)
        const checkAccess = async () => {
            // In real app, check doc.premium field
            const mockDocPremium = docId === 'premium-doc';
            if (mockDocPremium) {
                const status = await getSubscriptionStatus('current-user');
                setIsPremium(status === 'premium');
                setHasAccess(status === 'premium');
            }
        };
        checkAccess();
    }, [docId]);

    useEffect(() => {
        if (!docId) return;

        // Subscribe to blocks for this document
        const q = query(
            collection(db, 'blocks'),
            where('docId', '==', docId),
            orderBy('order', 'asc')
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetchedBlocks: Block[] = [];
            snapshot.forEach((doc) => {
                fetchedBlocks.push({ id: doc.id, ...doc.data() } as Block);
            });
            setBlocks(fetchedBlocks);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [docId]);

    if (loading) {
        return (
            <div className="flex justify-center items-center h-screen">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    if (!hasAccess) {
        return (
            <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8 text-center" style={{ fontFamily }}>
                <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mb-6">
                    <div className="w-8 h-8 text-yellow-600">🔒</div>
                </div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">Premium Content</h1>
                <p className="text-gray-500 max-w-md mb-8">
                    This document is part of the DocVerse Premium collection. Upgrade to unlock unlimited access to expert knowledge.
                </p>
                <button className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-8 py-3 rounded-full font-semibold shadow-lg transform transition hover:scale-105">
                    Unlock for $9.99/mo
                </button>
            </div>
        );
    }
    return (
        <div className="min-h-screen bg-white" style={{ fontFamily }}>
            {/* Mobile Header */}
            <header className="sticky top-0 z-10 bg-white/90 backdrop-blur-md border-b border-gray-100 p-4 flex justify-between items-center">
                <Link href="/" className="p-2 hover:bg-gray-100 rounded-full">
                    <ArrowLeft className="w-5 h-5 text-gray-700" />
                </Link>
                <h1 className="text-sm font-semibold text-gray-900 truncate max-w-[200px]">
                    Document Reader
                </h1>
                <div className="flex gap-2">
                    <button className="p-2 hover:bg-gray-100 rounded-full">
                        <Share2 className="w-5 h-5 text-gray-700" />
                    </button>
                    <button className="p-2 hover:bg-gray-100 rounded-full">
                        <BookOpen className="w-5 h-5" style={{ color: primaryColor }} />
                    </button>
                </div>
            </header>

            {/* Content Stream */}
            <article className="max-w-2xl mx-auto p-6 md:p-12 pb-32">
                {blocks.length === 0 ? (
                    <div className="text-center py-20 text-gray-400">
                        <p>No content found. The document might still be processing.</p>
                    </div>
                ) : (
                    blocks.map((block) => (
                        <HighlightableBlock
                            key={block.id}
                            blockId={block.id}
                            docId={docId}
                            text={block.text}
                            type={block.type as any}
                        />
                    ))
                )}
            </article>
        </div>
    );
};
