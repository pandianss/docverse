'use client';

import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useRemoteConfig } from '@/lib/remoteConfigContext';
import Link from 'next/link';
import { MessageSquare, Heart, FileText, Highlighter } from 'lucide-react';

interface FeedItem {
    id: string;
    type: 'upload' | 'highlight';
    actorId: string;
    docId: string;
    docTitle: string;
    contentSnippet?: string;
    createdAt: any;
}

export const FeedView = () => {
    const [items, setItems] = useState<FeedItem[]>([]);
    const { primaryColor } = useRemoteConfig();

    useEffect(() => {
        const q = query(
            collection(db, 'feed'),
            orderBy('createdAt', 'desc'),
            limit(20)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetchedItems: FeedItem[] = [];
            snapshot.forEach((doc) => {
                fetchedItems.push({ id: doc.id, ...doc.data() } as FeedItem);
            });
            setItems(fetchedItems);
        });

        return () => unsubscribe();
    }, []);

    const renderCard = (item: FeedItem) => {
        if (item.type === 'highlight') {
            return (
                <div key={item.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-4 hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-2 mb-2 text-xs text-gray-500">
                        <Highlighter className="w-3 h-3 text-yellow-500" />
                        <span className="font-semibold text-gray-700">User_{item.actorId.slice(0, 4)}</span> highlighted in
                        <Link href={`/read/${item.docId}`} className="text-indigo-600 hover:underline truncate max-w-[150px]">
                            {item.docTitle}
                        </Link>
                    </div>

                    <Link href={`/read/${item.docId}`} className="block">
                        <blockquote className="pl-4 border-l-2 border-yellow-400 italic text-gray-800 my-3 bg-yellow-50/50 p-2 rounded-r-md">
                            "{item.contentSnippet}"
                        </blockquote>
                    </Link>

                    <div className="flex gap-4 mt-3 pt-3 border-t border-gray-50 text-gray-400 text-sm">
                        <button className="flex items-center gap-1 hover:text-red-500 transition-colors">
                            <Heart className="w-4 h-4" /> 0
                        </button>
                        <button className="flex items-center gap-1 hover:text-indigo-500 transition-colors">
                            <MessageSquare className="w-4 h-4" /> 0
                        </button>
                    </div>
                </div>
            );
        }
        return null; // Handle other types later
    };

    return (
        <div className="max-w-md mx-auto">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">Activity Feed</h2>
            <div className="flex flex-col">
                {items.length === 0 ? (
                    <div className="text-center py-10 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                        <p className="text-gray-400 text-sm">No recent activity.</p>
                        <p className="text-xs text-gray-400 mt-1">Try highlighting some text!</p>
                    </div>
                ) : items.map(renderCard)}
            </div>
        </div>
    );
};
